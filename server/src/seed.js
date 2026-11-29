import { db, initDB } from './db.js';

initDB();

function generateEmbedding(seedStr) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash << 5) - hash + seedStr.charCodeAt(i);
    hash |= 0;
  }
  const vec = [];
  let sumSq = 0;
  for (let i = 0; i < 128; i++) {
    const val = Math.sin(hash + i * 1.618) * 0.5 + Math.cos((hash ^ (i * 31)) * 0.414) * 0.5;
    vec.push(val);
    sumSq += val * val;
  }
  const norm = Math.sqrt(sumSq) || 1;
  return vec.map(v => +(v / norm).toFixed(4));
}

function generateAvatar(name, bg = '2563EB') {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="%23${bg}"/><text x="60" y="72" font-size="44" font-family="Arial, sans-serif" font-weight="bold" fill="white" text-anchor="middle">${initials}</text></svg>`;
}

export function runSeed() {
  console.log('Seeding database...');

  db.exec(`
    DELETE FROM sync_audit_log;
    DELETE FROM attendance_records;
    DELETE FROM students;
    DELETE FROM classes;
    DELETE FROM schools;
  `);

  const schoolId = 'school-01';
  db.prepare(`
    INSERT INTO schools (id, name, code, district, state, principal_name, contact_phone)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    schoolId,
    'Model High School',
    'SCH-001',
    'Shivpuri',
    'Madhya Pradesh',
    'Rameshwar Sharma',
    '+91 94251 88301'
  );

  // Single class only: Class 5-A
  db.prepare(`
    INSERT INTO classes (id, school_id, name, section, academic_year, teacher_name)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('class-5a', schoolId, 'Class 5', 'A', '2026-2027', 'Ms. Sunita Verma');

  const students5A = [
    { roll_no: 1, first: 'Aarav', last: 'Patel', gender: 'M', dob: '2016-04-12', parent: 'Mahesh Patel', phone: '+91 98261 11001', bg: '3B82F6' },
    { roll_no: 2, first: 'Priya', last: 'Sharma', gender: 'F', dob: '2016-07-25', parent: 'Rajesh Sharma', phone: '+91 98261 11002', bg: 'EC4899' },
    { roll_no: 3, first: 'Rohan', last: 'Verma', gender: 'M', dob: '2015-11-03', parent: 'Sanjay Verma', phone: '+91 98261 11003', bg: '10B981' },
    { roll_no: 4, first: 'Ananya', last: 'Mishra', gender: 'F', dob: '2016-02-18', parent: 'Alok Mishra', phone: '+91 98261 11004', bg: '8B5CF6' },
    { roll_no: 5, first: 'Vikram', last: 'Singh', gender: 'M', dob: '2015-09-30', parent: 'Karan Singh', phone: '+91 98261 11005', bg: 'F59E0B' },
    { roll_no: 6, first: 'Sneha', last: 'Yadav', gender: 'F', dob: '2016-05-14', parent: 'Dharmendra Yadav', phone: '+91 98261 11006', bg: '06B6D4' },
    { roll_no: 7, first: 'Deepak', last: 'Kushwaha', gender: 'M', dob: '2016-01-09', parent: 'Gopal Kushwaha', phone: '+91 98261 11007', bg: '6366F1' },
    { roll_no: 8, first: 'Pooja', last: 'Jatav', gender: 'F', dob: '2016-08-22', parent: 'Ramswaroop Jatav', phone: '+91 98261 11008', bg: 'F43F5E' }
  ];

  const insertStudent = db.prepare(`
    INSERT INTO students (id, class_id, roll_no, first_name, last_name, gender, date_of_birth, guardian_name, guardian_contact, address, photo_url, face_descriptor)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  students5A.forEach(s => {
    const sId = `std-5a-${String(s.roll_no).padStart(2, '0')}`;
    const name = `${s.first} ${s.last}`;
    const avatar = generateAvatar(name, s.bg);
    const embedding = JSON.stringify(generateEmbedding(`${sId}-${name}`));
    insertStudent.run(
      sId,
      'class-5a',
      s.roll_no,
      s.first,
      s.last,
      s.gender,
      s.dob,
      s.parent,
      s.phone,
      `Ward ${((s.roll_no % 4) + 1)}`,
      avatar,
      embedding
    );
  });

  const insertAttendance = db.prepare(`
    INSERT INTO attendance_records (
      id, school_id, class_id, date, teacher_id, total_enrolled, present_count, absent_count,
      present_student_ids, absent_student_ids, detection_summary, method, remarks, synced_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const dates = [
    '2026-11-13',
    '2026-11-14',
    '2026-11-16',
    '2026-11-17',
    '2026-11-18',
    '2026-11-19'
  ];

  dates.forEach((d, idx) => {
    const absentRolls = idx % 2 === 0 ? [5] : [7, 8];
    const presentIds = [];
    const absentIds = [];

    students5A.forEach(s => {
      const sId = `std-5a-${String(s.roll_no).padStart(2, '0')}`;
      if (absentRolls.includes(s.roll_no)) {
        absentIds.push(sId);
      } else {
        presentIds.push(sId);
      }
    });

    const attId = `att-5a-${d}`;
    const summary = JSON.stringify({
      faces_detected: presentIds.length,
      matched_count: presentIds.length,
      avg_confidence: 0.89 + (idx * 0.01),
      auto_verified: true
    });

    insertAttendance.run(
      attId,
      schoolId,
      'class-5a',
      d,
      'teacher-01',
      students5A.length,
      presentIds.length,
      absentIds.length,
      JSON.stringify(presentIds),
      JSON.stringify(absentIds),
      summary,
      'ai_assisted',
      'Regular class attendance',
      new Date(d + 'T11:00:00Z').toISOString()
    );
  });

  console.log('Seeded 1 Class (Class 5-A), 8 Students, 6 Attendance records.');
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  runSeed();
}
