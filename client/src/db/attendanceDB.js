import Dexie from 'dexie';

export class AttendanceDatabase extends Dexie {
  constructor() {
    super('ShalaHaziriDB');
    this.version(1).stores({
      classes: 'id, name, section',
      students: 'id, class_id, roll_no, [class_id+roll_no], is_active',
      attendance_records: 'id, class_id, date, [class_id+date], synced, updated_at',
      sync_queue: '++id, type, record_id, status, timestamp',
      app_settings: 'key'
    });
  }
}

export const db = new AttendanceDatabase();

// Seed initial offline cache from static / default data if empty
export async function ensureLocalDataSeeded(initialData) {
  const classCount = await db.classes.count();
  if (classCount === 0 && initialData) {
    if (initialData.classes?.length) {
      await db.classes.bulkPut(initialData.classes);
    }
    if (initialData.students?.length) {
      await db.students.bulkPut(initialData.students);
    }
    if (initialData.attendance?.length) {
      await db.attendance_records.bulkPut(
        initialData.attendance.map(a => ({ ...a, synced: 1 }))
      );
    }
    console.log('[IndexedDB] Local database initialized with school master data.');
  }
}

// Get pending sync items count
export async function getPendingSyncCount() {
  return await db.sync_queue.where('status').equals('pending').count();
}

// Save or update an attendance record locally
export async function saveLocalAttendance(record) {
  const now = new Date().toISOString();
  const recordToSave = {
    ...record,
    synced: 0,
    updated_at: now,
    client_created_at: record.client_created_at || now
  };

  // 1. Put into local attendance table
  await db.attendance_records.put(recordToSave);

  // 2. Queue for background sync
  // Check if already in queue for this record_id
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

// Mark record as synced after successful push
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
