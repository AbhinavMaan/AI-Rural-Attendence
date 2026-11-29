import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Users,
  BarChart3,
  Database,
  CheckCircle2,
  AlertCircle,
  WifiOff
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { ClassSelector } from './components/ClassSelector';
import { AttendanceCapture } from './components/AttendanceCapture';
import { VerificationGrid } from './components/VerificationGrid';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { StudentRoster } from './components/StudentRoster';
import { SyncManagerModal } from './components/SyncManagerModal';
import { db, ensureLocalDataSeeded, saveLocalAttendance, saveLocalStudent, getPendingSyncCount } from './db/attendanceDB';
import { syncEngine } from './services/syncEngine';

const CLASS_ID = 'class-5a';

export default function App() {
  const [activeTab, setActiveTab] = useState('attendance');

  const [classInfo, setClassInfo] = useState({
    id: CLASS_ID,
    name: 'Class 5',
    section: 'A',
    teacher_name: 'Ms. Sunita Verma'
  });
  const [students, setStudents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));

  const [attendanceMap, setAttendanceMap] = useState({});
  const [detectionMeta, setDetectionMeta] = useState(null);
  const [remarks, setRemarks] = useState('');

  const [syncState, setSyncState] = useState(syncEngine.getState());
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const unsub = syncEngine.subscribe((state) => {
      setSyncState(state);
      refreshPendingCount();
    });

    bootstrapApp();
    return () => unsub();
  }, []);

  // Reload attendance whenever date or student list changes
  useEffect(() => {
    if (students.length > 0) {
      loadExistingAttendance(CLASS_ID, selectedDate, students);
    }
  }, [selectedDate, students]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const refreshPendingCount = async () => {
    try {
      const count = await getPendingSyncCount();
      setPendingCount(count);
    } catch {}
  };

  const bootstrapApp = async () => {
    try {
      let initialData = null;
      try {
        const [clsRes, stdRes, attRes] = await Promise.all([
          fetch('/api/classes'),
          fetch(`/api/students?class_id=${CLASS_ID}`),
          fetch(`/api/attendance?class_id=${CLASS_ID}&limit=20`)
        ]);
        if (clsRes.ok && stdRes.ok) {
          const classesData = await clsRes.json();
          const studentsData = await stdRes.json();
          const attendanceData = attRes.ok ? await attRes.json() : [];
          initialData = { classes: classesData, students: studentsData, attendance: attendanceData };
        }
      } catch (err) {
        console.warn('Offline startup, using local IndexedDB:', err);
      }

      await ensureLocalDataSeeded(initialData);

      const localClass = await db.classes.get(CLASS_ID);
      if (localClass) {
        setClassInfo(localClass);
      }

      const localStudents = await db.students.where('class_id').equals(CLASS_ID).sortBy('roll_no');
      setStudents(localStudents);
      await refreshPendingCount();
    } catch (err) {
      console.error('Startup error:', err);
    }
  };

  const loadExistingAttendance = async (classId, date, studentList) => {
    try {
      const record = await db.attendance_records
        .where({ class_id: classId, date: date })
        .first();

      const newMap = {};
      if (record) {
        studentList.forEach(s => {
          newMap[s.id] = record.present_student_ids?.includes(s.id) ? 'P' : 'A';
        });
        setAttendanceMap(newMap);
        setRemarks(record.remarks || '');
        setDetectionMeta(record.detection_summary || null);
      } else {
        // Reset cleanly when switching to a date with no saved record
        studentList.forEach(s => {
          newMap[s.id] = 'A';
        });
        setAttendanceMap(newMap);
        setRemarks('');
        setDetectionMeta(null);
      }
    } catch (err) {
      console.warn('Error loading attendance:', err);
    }
  };

  const handleDetectionsApplied = (presentStudentIds, scanResults) => {
    setDetectionMeta(scanResults);
    setAttendanceMap(() => {
      const next = {};
      students.forEach(s => {
        next[s.id] = presentStudentIds.includes(s.id) ? 'P' : 'A';
      });
      return next;
    });
    showToast(`Detected ${presentStudentIds.length} student(s) present.`, 'info');
  };

  const handleUpdateStudentStatus = (studentId, status) => {
    setAttendanceMap(prev => ({ ...prev, [studentId]: status }));
  };

  const handleMarkAllPresent = () => {
    const updated = {};
    students.forEach(s => { updated[s.id] = 'P'; });
    setAttendanceMap(updated);
  };

  const handleMarkAllAbsent = () => {
    const updated = {};
    students.forEach(s => { updated[s.id] = 'A'; });
    setAttendanceMap(updated);
  };

  const handleSaveAttendance = async () => {
    setIsSaving(true);
    try {
      const presentIds = [];
      const absentIds = [];

      students.forEach(s => {
        if (attendanceMap[s.id] === 'P') presentIds.push(s.id);
        else absentIds.push(s.id);
      });

      const record = {
        id: `att-${CLASS_ID}-${selectedDate}`,
        school_id: 'school-01',
        class_id: CLASS_ID,
        date: selectedDate,
        teacher_id: 'teacher-01',
        total_enrolled: students.length,
        present_count: presentIds.length,
        absent_count: absentIds.length,
        present_student_ids: presentIds,
        absent_student_ids: absentIds,
        detection_summary: detectionMeta,
        method: detectionMeta ? 'ai_assisted' : 'manual',
        remarks: remarks || 'Daily attendance',
        client_created_at: new Date().toISOString()
      };

      await saveLocalAttendance(record);
      await refreshPendingCount();

      if (syncState.isOnline && !syncState.isSimulatedOffline) {
        showToast('Saved locally. Syncing with server...', 'success');
        syncEngine.triggerSync().then((res) => {
          if (res.success) {
            refreshPendingCount();
            showToast('Attendance synced with server.', 'success');
          }
        });
      } else {
        showToast('Saved offline. Will sync when online.', 'warning');
      }
      return true;
    } catch (err) {
      console.error('Save attendance error:', err);
      showToast('Failed to save attendance: ' + err.message, 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleStudentAdded = async (newStudent) => {
    await saveLocalStudent(newStudent);
    setStudents(prev => [...prev, newStudent].sort((a, b) => a.roll_no - b.roll_no));
    setAttendanceMap(prev => ({ ...prev, [newStudent.id]: 'A' }));
    await refreshPendingCount();
    showToast(`Added ${newStudent.first_name} ${newStudent.last_name}.`, 'success');

    if (syncState.isOnline && !syncState.isSimulatedOffline) {
      syncEngine.triggerSync().then(refreshPendingCount);
    }
  };

  const handleStudentUpdated = async (updatedStudent) => {
    await saveLocalStudent(updatedStudent);
    setStudents(prev =>
      prev.map(s => (s.id === updatedStudent.id ? updatedStudent : s)).sort((a, b) => a.roll_no - b.roll_no)
    );
    await refreshPendingCount();
    showToast(`Updated ${updatedStudent.first_name} ${updatedStudent.last_name}.`, 'success');

    if (syncState.isOnline && !syncState.isSimulatedOffline) {
      syncEngine.triggerSync().then(refreshPendingCount);
    }
  };

  const handleTriggerSync = async () => {
    const res = await syncEngine.triggerSync();
    await refreshPendingCount();
    return res;
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">

      <Navbar
        syncState={syncState}
        pendingCount={pendingCount}
        onToggleSimulatedOffline={() => syncEngine.toggleSimulatedOffline()}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
      />

      {!syncState.isOnline && (
        <div className="bg-amber-400 text-gray-900 px-4 py-1.5 text-xs font-semibold flex items-center justify-between sticky top-14 z-30">
          <div className="flex items-center space-x-2">
            <WifiOff className="w-4 h-4" />
            <span>
              Offline Mode: Data is saved locally on this device and will sync automatically when connected.
            </span>
          </div>
          {pendingCount > 0 && (
            <button onClick={() => setIsSyncModalOpen(true)} className="underline">
              Pending: {pendingCount}
            </button>
          )}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-4 right-4 z-50">
          <div className={`px-4 py-2.5 rounded-md shadow-lg text-xs font-semibold flex items-center space-x-2 border ${
            toast.type === 'success'
              ? 'bg-green-700 text-white border-green-600'
              : toast.type === 'warning'
              ? 'bg-amber-500 text-gray-900 border-amber-400'
              : toast.type === 'error'
              ? 'bg-red-700 text-white border-red-600'
              : 'bg-blue-700 text-white border-blue-600'
          }`}>
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5">

        {/* Navigation Tabs */}
        <div className="flex items-center space-x-2 border-b border-gray-300 mb-5 overflow-x-auto text-sm font-medium">
          <button
            onClick={() => setActiveTab('attendance')}
            className={`pb-2.5 px-3 flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              activeTab === 'attendance'
                ? 'border-blue-600 text-blue-700 font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Take Attendance</span>
          </button>

          <button
            onClick={() => setActiveTab('roster')}
            className={`pb-2.5 px-3 flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              activeTab === 'roster'
                ? 'border-blue-600 text-blue-700 font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Students ({students.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`pb-2.5 px-3 flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'border-blue-600 text-blue-700 font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Reports</span>
          </button>

          <button
            onClick={() => setIsSyncModalOpen(true)}
            className={`pb-2.5 px-3 flex items-center space-x-1.5 border-b-2 border-transparent whitespace-nowrap ${
              pendingCount > 0 ? 'text-amber-700 font-semibold' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Sync Queue ({pendingCount})</span>
          </button>
        </div>

        {activeTab === 'attendance' && (
          <div>
            <ClassSelector
              classInfo={classInfo}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              enrolledCount={students.length}
            />

            <AttendanceCapture
              enrolledStudents={students}
              onDetectionsApplied={handleDetectionsApplied}
            />

            <VerificationGrid
              students={students}
              attendanceMap={attendanceMap}
              onUpdateStatus={handleUpdateStudentStatus}
              onMarkAllPresent={handleMarkAllPresent}
              onMarkAllAbsent={handleMarkAllAbsent}
              onSaveAttendance={handleSaveAttendance}
              isSaving={isSaving}
              detectionMeta={detectionMeta}
              remarks={remarks}
              setRemarks={setRemarks}
            />
          </div>
        )}

        {activeTab === 'roster' && (
          <div>
            <ClassSelector
              classInfo={classInfo}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              enrolledCount={students.length}
            />

            <StudentRoster
              students={students}
              selectedClassId={CLASS_ID}
              onStudentAdded={handleStudentAdded}
              onStudentUpdated={handleStudentUpdated}
            />
          </div>
        )}

        {activeTab === 'analytics' && <AnalyticsDashboard />}

      </main>

      <SyncManagerModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        syncState={syncState}
        onTriggerSync={handleTriggerSync}
        onToggleSimulatedOffline={() => syncEngine.toggleSimulatedOffline()}
      />

      <footer className="bg-white border-t border-gray-200 py-3 px-4 text-center text-xs text-gray-500">
        Class Attendance System • Class 5-A • Offline-First PWA
      </footer>

    </div>
  );
}
