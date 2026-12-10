import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export async function GET() {
  ensureSeeded();
  const totalStudents = db.prepare('SELECT COUNT(*) as count FROM students WHERE is_active = 1').get().count;
  const totalClasses = db.prepare('SELECT COUNT(*) as count FROM classes').get().count;

  const latestDateRow = db.prepare('SELECT MAX(date) as max_date FROM attendance_records').get();
  const latestDate = latestDateRow?.max_date || '2026-11-19';

  const latestStats = db.prepare(`
    SELECT
      SUM(total_enrolled) as total_enrolled,
      SUM(present_count) as total_present,
      SUM(absent_count) as total_absent
    FROM attendance_records
    WHERE date = ?
  `).get(latestDate);

  const recentDays = db.prepare(`
    SELECT
      date,
      SUM(total_enrolled) as enrolled,
      SUM(present_count) as present,
      SUM(absent_count) as absent,
      ROUND(AVG(CAST(present_count AS REAL) / NULLIF(total_enrolled, 0) * 100), 1) as percentage
    FROM attendance_records
    GROUP BY date
    ORDER BY date DESC
    LIMIT 7
  `).all().reverse();

  const allAtt = db.prepare(`
    SELECT date, absent_student_ids
    FROM attendance_records
    ORDER BY date DESC
    LIMIT 4
  `).all();

  const absentCounts = {};
  for (const day of allAtt) {
    if (day.absent_student_ids) {
      try {
        const ids = JSON.parse(day.absent_student_ids);
        ids.forEach(id => {
          absentCounts[id] = (absentCounts[id] || 0) + 1;
        });
      } catch {}
    }
  }

  const atRiskStudentIds = Object.keys(absentCounts).filter(id => absentCounts[id] >= 2);
  let atRiskStudents = [];
  if (atRiskStudentIds.length > 0) {
    const placeholders = atRiskStudentIds.map(() => '?').join(',');
    atRiskStudents = db.prepare(`
      SELECT s.id, s.roll_no, s.first_name, s.last_name, s.gender, s.guardian_name, s.guardian_contact, c.name as class_name, c.section
      FROM students s
      JOIN classes c ON s.class_id = c.id
      WHERE s.id IN (${placeholders})
    `).all(...atRiskStudentIds).map(s => ({
      ...s,
      consecutive_absent_days: absentCounts[s.id]
    }));
  }

  const genderStats = db.prepare(`
    SELECT gender, COUNT(*) as count
    FROM students
    WHERE is_active = 1
    GROUP BY gender
  `).all();

  return NextResponse.json({
    latest_date: latestDate,
    total_students: totalStudents,
    total_classes: totalClasses,
    today: {
      enrolled: latestStats?.total_enrolled || totalStudents,
      present: latestStats?.total_present || 0,
      absent: latestStats?.total_absent || 0,
      attendance_rate: latestStats?.total_enrolled ? +((latestStats.total_present / latestStats.total_enrolled) * 100).toFixed(1) : 0
    },
    history: recentDays,
    at_risk_students: atRiskStudents,
    gender_stats: genderStats
  });
}
