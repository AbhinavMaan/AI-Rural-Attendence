import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { db, initDB } from './db.js';
import { runSeed } from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

initDB();

// Ensure seeded data exists
const schoolCount = db.prepare('SELECT COUNT(*) as cnt FROM schools').get();
if (!schoolCount || schoolCount.cnt === 0) {
  runSeed();
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'Student Attendance Server',
    server_time: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Schools
app.get('/api/schools', (req, res) => {
  const schools = db.prepare('SELECT * FROM schools').all();
  res.json(schools);
});

// Classes with enrolled counts
app.get('/api/classes', (req, res) => {
  const classes = db.prepare(`
    SELECT c.*, COUNT(s.id) as enrolled_count
    FROM classes c
    LEFT JOIN students s ON s.class_id = c.id AND s.is_active = 1
    GROUP BY c.id
    ORDER BY c.name, c.section
  `).all();
  res.json(classes);
});

// Students (optionally filtered by class_id)
app.get('/api/students', (req, res) => {
  const { class_id } = req.query;
  let query = 'SELECT * FROM students WHERE is_active = 1';
  let params = [];
  if (class_id) {
    query += ' AND class_id = ?';
    params.push(class_id);
  }
  query += ' ORDER BY roll_no ASC';
  const students = db.prepare(query).all(...params);

  const formatted = students.map(s => {
    let desc = null;
    try {
      desc = s.face_descriptor ? JSON.parse(s.face_descriptor) : null;
    } catch {
      desc = null;
    }
    return { ...s, face_descriptor: desc };
  });

  res.json(formatted);
});

// Enroll / Add new student
app.post('/api/students', (req, res) => {
  const {
    id, class_id, roll_no, first_name, last_name,
    gender, date_of_birth, guardian_name, guardian_contact,
    address, photo_url, face_descriptor
  } = req.body;

  const studentId = id || `std-${class_id}-${Date.now()}`;
  const descriptorStr = face_descriptor ? (typeof face_descriptor === 'string' ? face_descriptor : JSON.stringify(face_descriptor)) : null;

  try {
    db.prepare(`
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
        date_of_birth = COALESCE(excluded.date_of_birth, date_of_birth),
        guardian_name = excluded.guardian_name,
        guardian_contact = excluded.guardian_contact,
        address = excluded.address,
        photo_url = COALESCE(excluded.photo_url, photo_url),
        face_descriptor = COALESCE(excluded.face_descriptor, face_descriptor),
        updated_at = CURRENT_TIMESTAMP
    `).run(
      studentId, class_id, roll_no ?? 0, first_name, last_name,
      gender ?? 'M', date_of_birth ?? null, guardian_name ?? null, guardian_contact ?? null,
      address ?? null, photo_url ?? null, descriptorStr ?? null
    );

    res.status(201).json({ success: true, id: studentId });
  } catch (err) {
    console.error('Error adding/updating student:', err);
    res.status(500).json({ error: err.message });
  }
});

// Edit / Update existing student
app.put('/api/students/:id', (req, res) => {
  const { id } = req.params;
  const {
    roll_no, first_name, last_name, gender, date_of_birth,
    guardian_name, guardian_contact, address, photo_url, face_descriptor
  } = req.body;

  const descriptorStr = face_descriptor ? (typeof face_descriptor === 'string' ? face_descriptor : JSON.stringify(face_descriptor)) : null;

  try {
    const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Student not found' });
    }

    db.prepare(`
      UPDATE students SET
        roll_no = COALESCE(?, roll_no),
        first_name = COALESCE(?, first_name),
        last_name = COALESCE(?, last_name),
        gender = COALESCE(?, gender),
        date_of_birth = COALESCE(?, date_of_birth),
        guardian_name = COALESCE(?, guardian_name),
        guardian_contact = COALESCE(?, guardian_contact),
        address = COALESCE(?, address),
        photo_url = COALESCE(?, photo_url),
        face_descriptor = COALESCE(?, face_descriptor),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      roll_no ?? null, first_name ?? null, last_name ?? null, gender ?? null, date_of_birth ?? null,
      guardian_name ?? null, guardian_contact ?? null, address ?? null, photo_url ?? null, descriptorStr ?? null,
      id
    );

    const updated = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    res.json({ success: true, student: updated });
  } catch (err) {
    console.error('Error updating student details:', err);
    res.status(500).json({ error: err.message });
  }
});

// Attendance Records List (Daily)
app.get('/api/attendance', (req, res) => {
  const { class_id, date, limit } = req.query;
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

  res.json(formatted);
});

// Single Daily Attendance Record Save / Upsert
app.post('/api/attendance', (req, res) => {
  const record = req.body;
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

    res.json({ success: true, id: recId, synced_at: new Date().toISOString() });
  } catch (err) {
    console.error('Save daily attendance error:', err);
    res.status(500).json({ error: err.message });
  }
});

// SYNC PUSH: Batch sync from offline client (records + student updates)
app.post('/api/sync/push', (req, res) => {
  const { client_id, records = [], students = [] } = req.body;
  console.log(`[Sync Push] Client ${client_id}: ${records.length} attendance records, ${students.length} student updates.`);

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
    // Process attendance records
    for (const r of records) {
      const existing = db.prepare('SELECT id FROM attendance_records WHERE id = ?').get(r.id);
      if (existing) {
        updated++;
      } else {
        inserted++;
      }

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

    // Process updated students
    for (const s of students) {
      const descStr = s.face_descriptor ? (typeof s.face_descriptor === 'string' ? s.face_descriptor : JSON.stringify(s.face_descriptor)) : null;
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

    res.json({
      success: true,
      inserted,
      updated,
      studentsUpdated,
      total_processed: records.length + students.length,
      server_timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('Batch sync push failed:', err);
    res.status(500).json({ error: err.message });
  }
});

// SYNC PULL: Get latest updates from central DB
app.get('/api/sync/pull', (req, res) => {
  const { since } = req.query;
  const sinceTime = since || '1970-01-01T00:00:00.000Z';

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

  res.json({
    timestamp: new Date().toISOString(),
    classes,
    students: formattedStudents,
    attendance: formattedAttendance
  });
});

// Analytics Dashboard summary (No MDM)
app.get('/api/analytics/dashboard', (req, res) => {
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

  // Chronic Absenteeism Flag: Students who missed last 2+ recorded sessions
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

  res.json({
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
});

// Serve static client build if it exists
const clientDistPath = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      }
    }
  }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
  console.log(`Serving static PWA client from ${clientDistPath}`);
}

// Listen
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Rural Attendance Central Server running on http://127.0.0.1:${PORT}`);
});
