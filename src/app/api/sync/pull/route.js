import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export async function GET(request) {
  ensureSeeded();
  const { searchParams } = new URL(request.url);
  const sinceTime = searchParams.get('since') || '1970-01-01T00:00:00.000Z';

  const classes = db.prepare('SELECT * FROM classes WHERE created_at >= ? OR 1=1').all(sinceTime);
  const students = db.prepare('SELECT * FROM students WHERE updated_at >= ?').all(sinceTime);
  const attendance = db.prepare('SELECT * FROM attendance_records WHERE updated_at >= ?').all(sinceTime);

  const formattedStudents = students.map(s => {
    let desc = null;
    try {
      desc = s.face_descriptor ? JSON.parse(s.face_descriptor) : null;
    } catch {
      desc = null;
    }
    return { ...s, face_descriptor: desc };
  });

  const formattedAttendance = attendance.map(r => ({
    ...r,
    present_student_ids: r.present_student_ids ? JSON.parse(r.present_student_ids) : [],
    absent_student_ids: r.absent_student_ids ? JSON.parse(r.absent_student_ids) : [],
    detection_summary: r.detection_summary ? JSON.parse(r.detection_summary) : null
  }));

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    classes,
    students: formattedStudents,
    attendance: formattedAttendance
  });
}
