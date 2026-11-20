import { db, initDB } from './db.js';

initDB();

// Helper to generate a normalized 128-dimensional embedding vector seeded by id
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

// Generate realistic SVG avatar for student
function generateAvatar(name, gender, bg = '4F46E5') {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="%23${bg}"/><text x="60" y="72" font-size="44" font-family="Arial, sans-serif" font-weight="bold" fill="white" text-anchor="middle">${initials}</text></svg>`;
}

export function runSeed() {
  console.log('Seeding rural school database...');

  // Clear existing
  db.exec(`
    DELETE FROM sync_audit_log;
    DELETE FROM mid_day_meals;
    DELETE FROM attendance_records;
    DELETE FROM students;
    DELETE FROM classes;
    DELETE FROM schools;
  `);

  const schoolId = 'school-rampur-01';
  db.prepare(`
    INSERT INTO schools (id, name, code, district, state, principal_name, contact_phone)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    schoolId,
    'Govt. Model Higher Primary School, Rampur',
    'UDISE-23140508901',
    'Shivpuri',
    'Madhya Pradesh',
    'Shri Rameshwar Sharma',
    '+91 94251 88301'
  );

  const classes = [
    { id: 'class-5a', school_id: schoolId, name: 'Class 5', section: 'A', academic_year: '2026-2027', teacher_name: 'Smt. Sunita Verma' },
    { id: 'class-6a', school_id: schoolId, name: 'Class 6', section: 'A', academic_year: '2026-2027', teacher_name: 'Shri Anil Dwivedi' },
    { id: 'class-4a', school_id: schoolId, name: 'Class 4', section: 'A', academic_year: '2026-2027', teacher_name: 'Smt. Meena Yadav' }
  ];

  const insertClass = db.prepare(`
    INSERT INTO classes (id, school_id, name, section, academic_year, teacher_name)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  classes.forEach(c => insertClass.run(c.id, c.school_id, c.name, c.section, c.academic_year, c.teacher_name));

  // Students for Class 5-A (Primary)
  const students5A = [
    { roll_no: 1, first: 'Aarav', last: 'Patel', gender: 'M', dob: '2016-04-12', parent: 'Mahesh Patel', phone: '+91 98261 11001', bg: '3B82F6' },
    { roll_no: 2, first: 'Priya', last: 'Sharma', gender: 'F', dob: '2016-07-25', parent: 'Rajesh Sharma', phone: '+91 98261 11002', bg: 'EC4899' },
    { roll_no: 3, first: 'Rohan', last: 'Verma', gender: 'M', dob: '2015-11-03', parent: 'Sanjay Verma', phone: '+91 98261 11003', bg: '10B981' },
    { roll_no: 4, first: 'Ananya', last: 'Mishra', gender: 'F', dob: '2016-02-18', parent: 'Alok Mishra', phone: '+91 98261 11004', bg: '8B5CF6' },
    { roll_no: 5, first: 'Vikram', last: 'Singh', gender: 'M', dob: '2015-09-30', parent: 'Karan Singh', phone: '+91 98261 11005', bg: 'F59E0B' },
    { roll_no: 6, first: 'Sneha', last: 'Yadav', gender: 'F', dob: '2016-05-14', parent: 'Dharmendra Yadav', phone: '+91 98261 11006', bg: '06B6D4' },
    { roll_no: 7, first: 'Deepak', last: 'Kushwaha', gender: 'M', dob: '2016-01-09', parent: 'Gopal Kushwaha', phone: '+91 98261 11007', bg: '6366F1' },
    { roll_no: 8, first: 'Pooja', last: 'Jatav', gender: 'F', dob: '2016-08-22', parent: 'Ramswaroop Jatav', phone: '+91 98261 11008', bg: 'F43F5E' },
    { roll_no: 9, first: 'Amit', last: 'Lodhi', gender: 'M', dob: '2015-12-19', parent: 'Hira Lal Lodhi', phone: '+91 98261 11009', bg: '14B8A6' },
    { roll_no: 10, first: 'Neha', last: 'Gupta', gender: 'F', dob: '2016-03-31', parent: 'Santosh Gupta', phone: '+91 98261 11010', bg: 'D946EF' },
    { roll_no: 11, first: 'Rahul', last: 'Chauhan', gender: 'M', dob: '2016-06-11', parent: 'Vijay Chauhan', phone: '+91 98261 11011', bg: '3B82F6' },
    { roll_no: 12, first: 'Kavita', last: 'Rawat', gender: 'F', dob: '2015-10-05', parent: 'Bhagwan Singh Rawat', phone: '+91 98261 11012', bg: 'EC4899' },
    { roll_no: 13, first: 'Suresh', last: 'Prajapati', gender: 'M', dob: '2016-04-02', parent: 'Murari Prajapati', phone: '+91 98261 11013', bg: 'F97316' },
    { roll_no: 14, first: 'Sunita', last: 'Bhil', gender: 'F', dob: '2016-09-17', parent: 'Moti Bhil', phone: '+91 98261 11014', bg: '84CC16' },
    { roll_no: 15, first: 'Manav', last: 'Dixit', gender: 'M', dob: '2015-08-20', parent: 'Dinesh Dixit', phone: '+91 98261 11015', bg: '0EA5E9' },
    { roll_no: 16, first: 'Divya', last: 'Kori', gender: 'F', dob: '2016-03-08', parent: 'Pappu Kori', phone: '+91 98261 11016', bg: 'A855F7' },
    { roll_no: 17, first: 'Manoj', last: 'Banjara', gender: 'M', dob: '2015-07-14', parent: 'Guman Banjara', phone: '+91 98261 11017', bg: 'EAB308' },
    { roll_no: 18, first: 'Ritu', last: 'Sahariya', gender: 'F', dob: '2016-10-29', parent: 'Kamal Sahariya', phone: '+91 98261 11018', bg: '10B981' }
  ];

  const insertStudent = db.prepare(`
    INSERT INTO students (id, class_id, roll_no, first_name, last_name, gender, date_of_birth, guardian_name, guardian_contact, address, photo_url, face_descriptor)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  students5A.forEach(s => {
    const sId = `std-5a-${String(s.roll_no).padStart(2, '0')}`;
    const name = `${s.first} ${s.last}`;
    const avatar = generateAvatar(name, s.gender, s.bg);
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
      `Village Rampur, Ward ${((s.roll_no % 4) + 1)}`,
      avatar,
      embedding
    );
  });

  // Students for Class 6-A (Upper Primary)
  const students6A = [
    { roll_no: 1, first: 'Aditya', last: 'Tomar', gender: 'M', dob: '2014-05-10', parent: 'Ratan Tomar', phone: '+91 98261 22001', bg: '3B82F6' },
    { roll_no: 2, first: 'Bhavna', last: 'Meena', gender: 'F', dob: '2014-08-14', parent: 'Girish Meena', phone: '+91 98261 22002', bg: 'EC4899' },
    { roll_no: 3, first: 'Chirag', last: 'Parihar', gender: 'M', dob: '2014-01-22', parent: 'Praveen Parihar', phone: '+91 98261 22003', bg: '10B981' },
    { roll_no: 4, first: 'Dipika', last: 'Sahu', gender: 'F', dob: '2014-11-09', parent: 'Niranjan Sahu', phone: '+91 98261 22004', bg: '8B5CF6' },
    { roll_no: 5, first: 'Eshwar', last: 'Gond', gender: 'M', dob: '2013-12-03', parent: 'Budhram Gond', phone: '+91 98261 22005', bg: 'F59E0B' },
    { roll_no: 6, first: 'Geeta', last: 'Kevat', gender: 'F', dob: '2014-06-19', parent: 'Ramdas Kevat', phone: '+91 98261 22006', bg: '06B6D4' },
    { roll_no: 7, first: 'Harish', last: 'Choudhary', gender: 'M', dob: '2014-03-15', parent: 'Babulal Choudhary', phone: '+91 98261 22007', bg: '6366F1' },
    { roll_no: 8, first: 'Indu', last: 'Pandey', gender: 'F', dob: '2014-09-28', parent: 'Govind Pandey', phone: '+91 98261 22008', bg: 'F43F5E' },
    { roll_no: 9, first: 'Jitendra', last: 'Kushwah', gender: 'M', dob: '2014-04-05', parent: 'Devendra Kushwah', phone: '+91 98261 22009', bg: '14B8A6' },
    { roll_no: 10, first: 'Kajal', last: 'Ahirwar', gender: 'F', dob: '2014-07-12', parent: 'Mohan Ahirwar', phone: '+91 98261 22010', bg: 'D946EF' },
    { roll_no: 11, first: 'Lokesh', last: 'Bhil', gender: 'M', dob: '2013-10-24', parent: 'Mangal Bhil', phone: '+91 98261 22011', bg: '3B82F6' },
    { roll_no: 12, first: 'Monika', last: 'Baghel', gender: 'F', dob: '2014-02-17', parent: 'Suraj Baghel', phone: '+91 98261 22012', bg: 'EC4899' }
  ];

  students6A.forEach(s => {
    const sId = `std-6a-${String(s.roll_no).padStart(2, '0')}`;
    const name = `${s.first} ${s.last}`;
    const avatar = generateAvatar(name, s.gender, s.bg);
    const embedding = JSON.stringify(generateEmbedding(`${sId}-${name}`));
    insertStudent.run(
      sId,
      'class-6a',
      s.roll_no,
      s.first,
      s.last,
      s.gender,
      s.dob,
      s.parent,
      s.phone,
      `Village Rampur, Tola ${(s.roll_no % 3) + 1}`,
      avatar,
      embedding
    );
  });

  // Past 7 Days Attendance Records for Class 5-A
  const insertAttendance = db.prepare(`
    INSERT INTO attendance_records (
      id, school_id, class_id, date, period, teacher_id, total_enrolled, present_count, absent_count,
      present_student_ids, absent_student_ids, late_student_ids, detection_summary, method, remarks, synced_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
    // Generate realistic attendance (14-17 present)
    const absentRolls = idx % 2 === 0 ? [5, 13] : [8, 17, 18];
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
      'Morning',
      'teacher-sunita',
      students5A.length,
      presentIds.length,
      absentIds.length,
      JSON.stringify(presentIds),
      JSON.stringify(absentIds),
      JSON.stringify([]),
      summary,
      'ai_assisted',
      idx === 5 ? 'All regular students present except 2 on farming leave.' : 'Routine morning attendance captured via classroom photo.',
      new Date(d + 'T11:00:00Z').toISOString()
    );
  });

  // Seed Mid-Day Meal records
  const insertMDM = db.prepare(`
    INSERT INTO mid_day_meals (
      id, date, school_id, present_students, primary_students, upper_primary_students,
      rice_kg, dal_kg, oil_liters, veggies_kg, cooking_cost_inr, prepared_by, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  dates.forEach(d => {
    const present = 28; // combined 5A + 6A
    const primary = 16;
    const upper = 12;
    // Primary: 100g grain, 20g dal, 5g oil, 50g veggies, INR 5.45 cost
    // Upper: 150g grain, 30g dal, 7.5g oil, 75g veggies, INR 8.17 cost
    const rice = +(primary * 0.100 + upper * 0.150).toFixed(2);
    const dal = +(primary * 0.020 + upper * 0.030).toFixed(2);
    const oil = +(primary * 0.005 + upper * 0.0075).toFixed(2);
    const veg = +(primary * 0.050 + upper * 0.075).toFixed(2);
    const cost = +(primary * 5.45 + upper * 8.17).toFixed(2);

    insertMDM.run(
      `mdm-${d}`,
      d,
      schoolId,
      present,
      primary,
      upper,
      rice,
      dal,
      oil,
      veg,
      cost,
      'Roshni Bai (Cook-cum-Helper)',
      'served'
    );
  });

  console.log('Database seeding complete: 1 School, 3 Classes, 30 Students, 6 Days Attendance, 6 MDM records.');
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  runSeed();
}
