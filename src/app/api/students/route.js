import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export async function GET(request) {
  ensureSeeded();
  const { searchParams } = new URL(request.url);
  const class_id = searchParams.get('class_id');

  let query = 'SELECT * FROM students WHERE is_active = 1';
  const params = [];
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

  return NextResponse.json(formatted);
}

export async function POST(request) {
  ensureSeeded();
  const body = await request.json();
  const {
    id, class_id, roll_no, first_name, last_name,
    gender, date_of_birth, guardian_name, guardian_contact,
    address, photo_url, face_descriptor
  } = body;

  const studentId = id || `std-${class_id}-${Date.now()}`;
  const descriptorStr = face_descriptor
    ? (typeof face_descriptor === 'string' ? face_descriptor : JSON.stringify(face_descriptor))
    : null;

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

    return NextResponse.json({ success: true, id: studentId }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
