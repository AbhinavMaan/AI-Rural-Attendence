import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'central_attendance.db');
export const db = new DatabaseSync(dbPath);

// Initialize database schema
export function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schools (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT UNIQUE,
      district TEXT,
      state TEXT,
      principal_name TEXT,
      contact_phone TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      school_id TEXT NOT NULL,
      name TEXT NOT NULL,
      section TEXT NOT NULL,
      academic_year TEXT,
      teacher_name TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (school_id) REFERENCES schools(id)
    );

    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      class_id TEXT NOT NULL,
      roll_no INTEGER NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      gender TEXT,
      date_of_birth TEXT,
      guardian_name TEXT,
      guardian_contact TEXT,
      address TEXT,
      photo_url TEXT,
      face_descriptor TEXT,
      is_active INTEGER DEFAULT 1,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (class_id) REFERENCES classes(id)
    );

    CREATE TABLE IF NOT EXISTS attendance_records (
      id TEXT PRIMARY KEY,
      school_id TEXT NOT NULL,
      class_id TEXT NOT NULL,
      date TEXT NOT NULL,
      period TEXT DEFAULT 'Morning',
      teacher_id TEXT,
      total_enrolled INTEGER DEFAULT 0,
      present_count INTEGER DEFAULT 0,
      absent_count INTEGER DEFAULT 0,
      present_student_ids TEXT, -- JSON array
      absent_student_ids TEXT,  -- JSON array
      late_student_ids TEXT,    -- JSON array
      capture_photo_url TEXT,
      detection_summary TEXT,   -- JSON
      method TEXT DEFAULT 'ai_assisted',
      remarks TEXT,
      synced_at TEXT DEFAULT CURRENT_TIMESTAMP,
      client_created_at TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS mid_day_meals (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      school_id TEXT NOT NULL,
      present_students INTEGER DEFAULT 0,
      primary_students INTEGER DEFAULT 0,
      upper_primary_students INTEGER DEFAULT 0,
      rice_kg REAL DEFAULT 0,
      dal_kg REAL DEFAULT 0,
      oil_liters REAL DEFAULT 0,
      veggies_kg REAL DEFAULT 0,
      cooking_cost_inr REAL DEFAULT 0,
      prepared_by TEXT,
      status TEXT DEFAULT 'prepared',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sync_audit_log (
      id TEXT PRIMARY KEY,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
      client_id TEXT,
      action TEXT,
      records_pushed INTEGER,
      status TEXT,
      details TEXT
    );
  `);
  console.log('Central database initialized at', dbPath);
}
