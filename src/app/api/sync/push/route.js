import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export async function POST(request) {
  ensureSeeded();
  const { client_id, records = [], students = [] } = await request.json();

  let inserted = 0;
  let updated = 0;
  let studentsUpdated = 0;

  const insertAttStmt = db.prepare(`
    INSERT INTO attendance_records (
      id, school_id, class_id, date, teacher_id,
      total_enrolled, present_count, absent_count,
      present_student_ids, absent_student_ids,
      capture_photo_url, detection_summary, method, remarks,
      synced_at, client_created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      present_count = excluded.present_count,
      absent_count = excluded.absent_count,
      present_student_ids = excluded.present_student_ids,
      absent_student_ids = excluded.absent_student_ids,
      capture_photo_url = COALESCE(excluded.capture_photo_url, capture_photo_url),
      detection_summary = excluded.detection_summary,
      method = excluded.method,
      remarks = excluded.remarks,
      synced_at = CURRENT_TIMESTAMP,
      updated_at = CURRENT_TIMESTAMP
  `);

  const upsertStudentStmt = db.prepare(`
    INSERT INTO students (
      id, class_id, roll_no, first_name, last_name,
      gender, date_of_birth, guardian_name, guardian_contact,
      address, photo_url, face_descriptor, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      roll_no = excluded.roll_no,
      first_name = excluded.first_name,
      last_name = excluded.last_name,
      gender = excluded.gender,
      guardian_name = excluded.guardian_name,
      guardian_contact = excluded.guardian_contact,
      address = excluded.address,
      photo_url = COALESCE(excluded.photo_url, photo_url),
      face_descriptor = COALESCE(excluded.face_descriptor, face_descriptor),
      updated_at = CURRENT_TIMESTAMP
  `);

  try {
    for (const r of records) {
      const existing = db.prepare('SELECT id FROM attendance_records WHERE id = ?').get(r.id);
      if (existing) updated++;
      else inserted++;

      insertAttStmt.run(
        r.id,
        r.school_id || 'school-01',
        r.class_id,
        r.date,
        r.teacher_id || 'teacher-mobile',
        r.total_enrolled || 0,
        r.present_count || (r.present_student_ids?.length || 0),
        r.absent_count || (r.absent_student_ids?.length || 0),
        typeof r.present_student_ids === 'string' ? r.present_student_ids : JSON.stringify(r.present_student_ids || []),
        typeof r.absent_student_ids === 'string' ? r.absent_student_ids : JSON.stringify(r.absent_student_ids || []),
        r.capture_photo_url || null,
        r.detection_summary ? (typeof r.detection_summary === 'string' ? r.detection_summary : JSON.stringify(r.detection_summary)) : null,
        r.method || 'ai_assisted',
        r.remarks || '',
        r.client_created_at || new Date().toISOString()
      );
    }

    for (const s of students) {
      const descStr = s.face_descriptor
        ? (typeof s.face_descriptor === 'string' ? s.face_descriptor : JSON.stringify(s.face_descriptor))
        : null;
      upsertStudentStmt.run(
        s.id, s.class_id, s.roll_no ?? 0, s.first_name, s.last_name,
        s.gender ?? 'M', s.date_of_birth ?? null, s.guardian_name ?? null, s.guardian_contact ?? null,
        s.address ?? null, s.photo_url ?? null, descStr
      );
      studentsUpdated++;
    }

    db.prepare(`
      INSERT INTO sync_audit_log (id, client_id, action, records_pushed, status, details)
      VALUES (?, ?, 'BATCH_PUSH', ?, 'SUCCESS', ?)
    `).run(
      `audit-${Date.now()}`,
      client_id || 'anonymous-client',
      records.length + students.length,
      `Attendance: ${inserted} inserted, ${updated} updated. Students: ${studentsUpdated} updated.`
    );

    return NextResponse.json({
      success: true,
      inserted,
      updated,
      studentsUpdated,
      total_processed: records.length + students.length,
      server_timestamp: new Date().toISOString()
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
