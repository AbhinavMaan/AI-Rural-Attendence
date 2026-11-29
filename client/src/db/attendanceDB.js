import Dexie from 'dexie';

export class AttendanceDatabase extends Dexie {
  constructor() {
    super('SmartAttendanceDB');
    this.version(2).stores({
      classes: 'id, name, section',
      students: 'id, class_id, roll_no, [class_id+roll_no], is_active, updated_at',
      attendance_records: 'id, class_id, date, [class_id+date], synced, updated_at',
      sync_queue: '++id, type, record_id, status, timestamp',
      app_settings: 'key'
    });
  }
}

export const db = new AttendanceDatabase();

// Initialize local IndexedDB from server data
export async function ensureLocalDataSeeded(initialData) {
  if (!initialData) return;

  // Keep only the single class from server
  if (initialData.classes?.length) {
    await db.classes.clear();
    await db.classes.bulkPut(initialData.classes);
  }

  const studentCount = await db.students.count();
  const hasOtherClasses = await db.students.where('class_id').notEqual('class-5a').count();
  const hasOldSeedStudent = await db.students.get('std-5a-09');

  // If empty or contains old seeded/multi-class data, reset to clean single-class data
  if ((studentCount === 0 || hasOtherClasses > 0 || hasOldSeedStudent) && initialData.students?.length) {
    await db.students.clear();
    await db.students.bulkPut(initialData.students);
  }

  const attCount = await db.attendance_records.count();
  if (attCount === 0 && initialData.attendance?.length) {
    await db.attendance_records.bulkPut(
      initialData.attendance.map(a => ({ ...a, synced: 1 }))
    );
  }
}

export async function getPendingSyncCount() {
  return await db.sync_queue.where('status').equals('pending').count();
}

export async function saveLocalAttendance(record) {
  const now = new Date().toISOString();
  const recordToSave = {
    ...record,
    synced: 0,
    updated_at: now,
    client_created_at: record.client_created_at || now
  };

  await db.attendance_records.put(recordToSave);

  const existingQueueItem = await db.sync_queue
    .where({ record_id: recordToSave.id, status: 'pending' })
    .first();

  if (existingQueueItem) {
    await db.sync_queue.update(existingQueueItem.id, {
      payload: recordToSave,
      timestamp: now,
      retry_count: 0
    });
  } else {
    await db.sync_queue.add({
      type: 'UPSERT_ATTENDANCE',
      record_id: recordToSave.id,
      payload: recordToSave,
      status: 'pending',
      retry_count: 0,
      timestamp: now
    });
  }

  return recordToSave;
}

export async function saveLocalStudent(student) {
  const now = new Date().toISOString();
  const studentToSave = {
    ...student,
    updated_at: now
  };

  await db.students.put(studentToSave);

  const existingQueue = await db.sync_queue
    .where({ record_id: studentToSave.id, status: 'pending' })
    .first();

  if (existingQueue) {
    await db.sync_queue.update(existingQueue.id, {
      payload: studentToSave,
      timestamp: now
    });
  } else {
    await db.sync_queue.add({
      type: 'UPSERT_STUDENT',
      record_id: studentToSave.id,
      payload: studentToSave,
      status: 'pending',
      retry_count: 0,
      timestamp: now
    });
  }

  return studentToSave;
}

export async function markRecordAsSynced(recordId, serverTimestamp) {
  await db.attendance_records.update(recordId, {
    synced: 1,
    synced_at: serverTimestamp || new Date().toISOString()
  });

  const queueItems = await db.sync_queue.where({ record_id: recordId }).toArray();
  for (const item of queueItems) {
    await db.sync_queue.delete(item.id);
  }
}
