import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Users,
  Utensils,
  BarChart3,
  Database,
  CheckCircle2,
  AlertCircle,
  WifiOff,
  Sparkles,
  School,
  ArrowRight
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { ClassSelector } from './components/ClassSelector';
import { AttendanceCapture } from './components/AttendanceCapture';
import { VerificationGrid } from './components/VerificationGrid';
import { MidDayMealWidget } from './components/MidDayMealWidget';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { StudentRoster } from './components/StudentRoster';
import { SyncManagerModal } from './components/SyncManagerModal';
import { db, ensureLocalDataSeeded, saveLocalAttendance, getPendingSyncCount } from './db/attendanceDB';
import { syncEngine } from './services/syncEngine';
import { translations } from './locales/i18n';

export default function App() {
  const [lang, setLang] = useState('en');
  const t = translations[lang];

  // Navigation tab: 'attendance' | 'roster' | 'mdm' | 'analytics'
  const [activeTab, setActiveTab] = useState('attendance');

  // School Master Data
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('class-5a');
  const [students, setStudents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedPeriod, setSelectedPeriod] = useState('Morning');

  // Attendance Status Map: { studentId: 'P' | 'A' | 'E' | 'L' }
  const [attendanceMap, setAttendanceMap] = useState({});
  const [detectionMeta, setDetectionMeta] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [chronicAbsentIds, setChronicAbsentIds] = useState(['std-5a-05', 'std-5a-13']);

  // Sync & Storage State
  const [syncState, setSyncState] = useState(syncEngine.getState());
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Initial Load & Offline Database Sync
  useEffect(() => {
    // 1. Subscribe to sync engine events
    const unsub = syncEngine.subscribe((state) => {
      setSyncState(state);
      refreshPendingCount();
    });

    // 2. Initialize database
    bootstrapApp();

    return () => unsub();
  }, []);

  // When selected class changes, load its students and existing attendance
  useEffect(() => {
    loadClassStudents(selectedClassId);
  }, [selectedClassId]);

  // When date or class changes, look up if attendance was already recorded
  useEffect(() => {
    loadExistingAttendance(selectedClassId, selectedDate);
  }, [selectedClassId, selectedDate]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  const refreshPendingCount = async () => {
    try {
      const count = await getPendingSyncCount();
      setPendingCount(count);
    } catch {}
  };

  const bootstrapApp = async () => {
    try {
      // Fetch initial data from server if reachable to prime IndexedDB
      let initialData = null;
      try {
        const [clsRes, stdRes, attRes] = await Promise.all([
          fetch('/api/classes'),
          fetch('/api/students'),
          fetch('/api/attendance?limit=20')
        ]);
        if (clsRes.ok && stdRes.ok) {
          const classesData = await clsRes.json();
          const studentsData = await stdRes.json();
          const attendanceData = attRes.ok ? await attRes.json() : [];
          initialData = { classes: classesData, students: studentsData, attendance: attendanceData };
        }
      } catch (err) {
        console.warn('Network unreachable on startup, using existing IndexedDB data:', err);
      }

      await ensureLocalDataSeeded(initialData);

      // Load classes from local IndexedDB
      const localClasses = await db.classes.toArray();
      if (localClasses.length > 0) {
        setClasses(localClasses);
        setSelectedClassId(localClasses[0].id);
      }

      await refreshPendingCount();
    } catch (err) {
      console.error('App bootstrap error:', err);
    }
  };

  const loadClassStudents = async (classId) => {
    try {
      const localStudents = await db.students.where('class_id').equals(classId).sortBy('roll_no');
      setStudents(localStudents);

      // Default attendance map to all absent initially until AI scan or teacher marks
      const initialMap = {};
      localStudents.forEach(s => {
        initialMap[s.id] = 'A';
      });
      setAttendanceMap(initialMap);
    } catch (err) {
      console.error('Error loading class students:', err);
    }
  };

  const loadExistingAttendance = async (classId, date) => {
    try {
      const record = await db.attendance_records
        .where({ class_id: classId, date: date })
        .first();

      if (record) {
        const newMap = {};
        students.forEach(s => {
          if (record.present_student_ids?.includes(s.id)) newMap[s.id] = 'P';
          else if (record.late_student_ids?.includes(s.id)) newMap[s.id] = 'L';
          else newMap[s.id] = 'A';
        });
        setAttendanceMap(newMap);
        setRemarks(record.remarks || '');
        if (record.detection_summary) {
          setDetectionMeta(record.detection_summary);
        }
      }
    } catch (err) {
      console.warn('Error reading existing attendance:', err);
    }
  };

  // Callback when AI detects present students on photo
  const handleDetectionsApplied = (presentStudentIds, scanResults) => {
    setDetectionMeta(scanResults);
    setAttendanceMap(prev => {
      const next = { ...prev };
      students.forEach(s => {
        if (presentStudentIds.includes(s.id)) {
          next[s.id] = 'P';
        } else {
          // If not in present list, leave as absent
          next[s.id] = 'A';
        }
      });
      return next;
    });

    showToast(`AI identified ${presentStudentIds.length} students! Roster updated for verification.`, 'info');
  };

  // Toggle single student status
  const handleUpdateStudentStatus = (studentId, status) => {
    setAttendanceMap(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  // Mark all enrolled present
  const handleMarkAllPresent = () => {
    const updated = {};
    students.forEach(s => {
      updated[s.id] = 'P';
    });
    setAttendanceMap(updated);
  };

  // Clear all
  const handleClearAll = () => {
    const updated = {};
    students.forEach(s => {
      updated[s.id] = 'A';
    });
    setAttendanceMap(updated);
  };

  // Save Attendance to local IndexedDB and trigger sync
  const handleSaveAttendance = async () => {
    setIsSaving(true);
    try {
      const presentIds = [];
      const absentIds = [];
      const lateIds = [];

      Object.entries(attendanceMap).forEach(([id, status]) => {
        if (status === 'P') presentIds.push(id);
        else if (status === 'L') lateIds.push(id);
        else absentIds.push(id);
      });

      const totalEnrolled = students.length;
      const presentCount = presentIds.length + lateIds.length;
      const absentCount = absentIds.length;

      const recordId = `att-${selectedClassId}-${selectedDate}`;
      const record = {
        id: recordId,
        school_id: 'school-rampur-01',
        class_id: selectedClassId,
        date: selectedDate,
        period: selectedPeriod,
        teacher_id: 'teacher-sunita',
        total_enrolled: totalEnrolled,
        present_count: presentCount,
        absent_count: absentCount,
        present_student_ids: presentIds,
        absent_student_ids: absentIds,
        late_student_ids: lateIds,
        detection_summary: detectionMeta,
        method: detectionMeta ? 'ai_assisted' : 'manual',
        remarks: remarks || 'Saved via Rural School Attendance PWA',
        client_created_at: new Date().toISOString()
      };

      // 1. Save locally to IndexedDB
      await saveLocalAttendance(record);
      await refreshPendingCount();

      // 2. If online and not simulated offline, trigger background sync
      if (syncState.isOnline && !syncState.isSimulatedOffline) {
        showToast(t.savedLocally + ' Syncing to central database...', 'success');
        syncEngine.triggerSync().then((res) => {
          if (res.success) {
            refreshPendingCount();
            showToast(t.syncedWithServer, 'success');
          }
        });
      } else {
        showToast(t.savedLocally + ' (1 record pending sync)', 'warning');
      }

      return true;
    } catch (err) {
      console.error('Failed to save attendance:', err);
      showToast('Error saving attendance: ' + err.message, 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Trigger manual sync from UI
  const handleTriggerSync = async () => {
    const res = await syncEngine.triggerSync();
    await refreshPendingCount();
    return res;
  };

  // Toggle offline simulation
  const handleToggleSimulatedOffline = () => {
    syncEngine.toggleSimulatedOffline();
  };

  const selectedClass = classes.find(c => c.id === selectedClassId) || {
    name: 'Class 5',
    section: 'A',
    teacher_name: 'Smt. Sunita Verma'
  };

  const presentCountForMDM = Object.values(attendanceMap).filter(s => s === 'P' || s === 'L').length;

  return (
    <div className="min-h-screen bg-rural-warm flex flex-col selection:bg-emerald-500 selection:text-white">

      {/* Top Navbar */}
      <Navbar
        lang={lang}
        setLang={setLang}
        syncState={syncState}
        pendingCount={pendingCount}
        onTriggerSync={handleTriggerSync}
        onToggleSimulatedOffline={handleToggleSimulatedOffline}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
      />

      {/* Offline Alert Ribbon (When Disconnected or Simulated Offline) */}
      {!syncState.isOnline && (
        <div className="bg-amber-500 text-amber-950 px-4 py-2 text-xs font-bold flex items-center justify-between shadow-xs sticky top-16 z-30">
          <div className="flex items-center space-x-2">
            <WifiOff className="w-4 h-4 text-amber-900" />
            <span>
              {syncState.isSimulatedOffline ? 'Testing Simulated Offline Mode' : 'No Internet Connection Detected'}:
              All photos, face matching, and attendance are operating 100% locally on your device.
            </span>
          </div>
          <button
            onClick={() => setIsSyncModalOpen(true)}
            className="underline hover:text-black font-extrabold ml-4 shrink-0"
          >
            View Sync Queue ({pendingCount})
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce">
          <div className={`p-4 rounded-2xl shadow-xl flex items-center space-x-3 text-sm font-bold border ${
            toast.type === 'success'
              ? 'bg-emerald-800 text-white border-emerald-600'
              : toast.type === 'warning'
              ? 'bg-amber-600 text-white border-amber-500'
              : toast.type === 'info'
              ? 'bg-sky-800 text-white border-sky-600'
              : 'bg-rose-800 text-white border-rose-600'
          }`}>
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-300" />}
            {toast.type === 'warning' && <AlertCircle className="w-5 h-5 text-amber-200" />}
            {toast.type === 'info' && <Sparkles className="w-5 h-5 text-sky-200" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {/* Tab Navigation */}
        <div className="flex items-center space-x-2 border-b border-stone-200 mb-6 overflow-x-auto pb-1 text-sm font-bold">
          <button
            onClick={() => setActiveTab('attendance')}
            className={`pb-3 px-3 transition-colors flex items-center space-x-2 border-b-2 whitespace-nowrap ${
              activeTab === 'attendance'
                ? 'border-emerald-600 text-emerald-800 font-black'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{t.tabAttendance}</span>
          </button>

          <button
            onClick={() => setActiveTab('mdm')}
            className={`pb-3 px-3 transition-colors flex items-center space-x-2 border-b-2 whitespace-nowrap ${
              activeTab === 'mdm'
                ? 'border-emerald-600 text-emerald-800 font-black'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Utensils className="w-4 h-4" />
            <span>{t.tabMdm}</span>
            <span className="text-xs bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-extrabold">
              {presentCountForMDM}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('roster')}
            className={`pb-3 px-3 transition-colors flex items-center space-x-2 border-b-2 whitespace-nowrap ${
              activeTab === 'roster'
                ? 'border-emerald-600 text-emerald-800 font-black'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{t.tabRoster}</span>
            <span className="text-xs bg-stone-200 text-slate-700 px-2 py-0.5 rounded-full">
              {students.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`pb-3 px-3 transition-colors flex items-center space-x-2 border-b-2 whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'border-emerald-600 text-emerald-800 font-black'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>{t.tabAnalytics}</span>
          </button>

          <button
            onClick={() => setIsSyncModalOpen(true)}
            className={`pb-3 px-3 transition-colors flex items-center space-x-2 border-b-2 whitespace-nowrap ${
              pendingCount > 0 ? 'text-amber-700 font-bold' : 'text-slate-500 hover:text-slate-800 border-transparent'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>{t.tabSync} ({pendingCount})</span>
          </button>
        </div>

        {/* TAB 1: ATTENDANCE CAPTURE & VERIFICATION */}
        {activeTab === 'attendance' && (
          <div>
            {/* Class & Date Selector Header */}
            <ClassSelector
              classes={classes}
              selectedClassId={selectedClassId}
              onSelectClass={setSelectedClassId}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              selectedPeriod={selectedPeriod}
              onSelectPeriod={setSelectedPeriod}
              enrolledCount={students.length}
              currentTeacher={selectedClass.teacher_name}
              lang={lang}
            />

            {/* AI Classroom Photo Capture Canvas */}
            <AttendanceCapture
              enrolledStudents={students}
              onDetectionsApplied={handleDetectionsApplied}
              lang={lang}
            />

            {/* Teacher Verification Grid & Roster Actions */}
            <VerificationGrid
              students={students}
              attendanceMap={attendanceMap}
              onUpdateStatus={handleUpdateStudentStatus}
              onMarkAllPresent={handleMarkAllPresent}
              onClearAll={handleClearAll}
              onSaveAttendance={handleSaveAttendance}
              isSaving={isSaving}
              detectionMeta={detectionMeta}
              remarks={remarks}
              setRemarks={setRemarks}
              chronicAbsentIds={chronicAbsentIds}
              lang={lang}
            />

            {/* Quick MDM Peek Bar */}
            <MidDayMealWidget
              presentCount={presentCountForMDM}
              classSection={`${selectedClass.name} ${selectedClass.section}`}
              date={selectedDate}
              isUpperPrimary={selectedClass.name.includes('6')}
              lang={lang}
            />
          </div>
        )}

        {/* TAB 2: MID-DAY MEAL CALCULATOR */}
        {activeTab === 'mdm' && (
          <div>
            <ClassSelector
              classes={classes}
              selectedClassId={selectedClassId}
              onSelectClass={setSelectedClassId}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              selectedPeriod={selectedPeriod}
              onSelectPeriod={setSelectedPeriod}
              enrolledCount={students.length}
              currentTeacher={selectedClass.teacher_name}
              lang={lang}
            />

            <MidDayMealWidget
              presentCount={presentCountForMDM}
              classSection={`${selectedClass.name} ${selectedClass.section}`}
              date={selectedDate}
              isUpperPrimary={selectedClass.name.includes('6')}
              lang={lang}
            />
          </div>
        )}

        {/* TAB 3: STUDENT ROSTER & ENROLLMENT */}
        {activeTab === 'roster' && (
          <div>
            <ClassSelector
              classes={classes}
              selectedClassId={selectedClassId}
              onSelectClass={setSelectedClassId}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              selectedPeriod={selectedPeriod}
              onSelectPeriod={setSelectedPeriod}
              enrolledCount={students.length}
              currentTeacher={selectedClass.teacher_name}
              lang={lang}
            />

            <StudentRoster
              students={students}
              selectedClassId={selectedClassId}
              onStudentAdded={(newStudent) => {
                setStudents(prev => [...prev, newStudent]);
                showToast(`Enrolled ${newStudent.first_name} ${newStudent.last_name} successfully!`, 'success');
              }}
              lang={lang}
            />
          </div>
        )}

        {/* TAB 4: ANALYTICS & REPORTS */}
        {activeTab === 'analytics' && (
          <AnalyticsDashboard lang={lang} />
        )}

      </main>

      {/* Sync Manager Modal */}
      <SyncManagerModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        syncState={syncState}
        onTriggerSync={handleTriggerSync}
        onToggleSimulatedOffline={handleToggleSimulatedOffline}
        lang={lang}
      />

      {/* Footer */}
      <footer className="bg-stone-100 border-t border-stone-200 py-4 px-6 text-center text-xs text-slate-500">
        <p>
          शासकीय एकीकृत माध्यमिक शाला, रामपुर (शिवपुरी, म.प्र.) • School UDISE: 23140508901
        </p>
        <p className="mt-1 text-[11px] text-slate-400">
          ShalaHaziri AI • Offline-First Progressive Web Application for Rural Education Systems
        </p>
      </footer>

    </div>
  );
}
