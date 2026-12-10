import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export async function GET(request) {
  ensureSeeded();
  const { searchParams } = new URL(request.url);
  const class_id = searchParams.get('class_id');
  const date = searchParams.get('date');
  const limit = searchParams.get('limit');

  let query = 'SELECT * FROM attendance_records WHERE 1=1';
  const params = [];

  if (class_id) {
    query += ' AND class_id = ?';
    params.push(class_id);
  }
  if (date) {
    query += ' AND date = ?';
    params.push(date);
  }

  query += ' ORDER BY date DESC, updated_at DESC';
  if (limit) {
    query += ' LIMIT ?';
    params.push(parseInt(limit, 10));
  }

  const records = db.prepare(query).all(...params);
  const formatted = records.map(r => ({
    ...r,
    present_student_ids: r.present_student_ids ? JSON.parse(r.present_student_ids) : [],
    absent_student_ids: r.absent_student_ids ? JSON.parse(r.absent_student_ids) : [],
    detection_summary: r.detection_summary ? JSON.parse(r.detection_summary) : null
  }));

  return NextResponse.json(formatted);
}

export async function POST(request) {
  ensureSeeded();
  const record = await request.json();
  const recId = record.id || `att-${record.class_id}-${record.date}`;

  try {
    db.prepare(`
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
    `).run(
      recId,
      record.school_id || 'school-01',
      record.class_id,
      record.date,
      record.teacher_id || 'teacher-01',
      record.total_enrolled || 0,
      record.present_count || (record.present_student_ids?.length || 0),
      record.absent_count || (record.absent_student_ids?.length || 0),
      JSON.stringify(record.present_student_ids || []),
      JSON.stringify(record.absent_student_ids || []),
      record.capture_photo_url || null,
      record.detection_summary ? JSON.stringify(record.detection_summary) : null,
      record.method || 'ai_assisted',
      record.remarks || '',
      record.client_created_at || new Date().toISOString()
    );

    return NextResponse.json({ success: true, id: recId, synced_at: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
