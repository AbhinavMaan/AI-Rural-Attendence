'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  db,
  ensureLocalDataSeeded,
  saveLocalAttendance,
  saveLocalStudent,
  getPendingSyncCount
} from '../db/attendanceDB';
import { syncEngine } from '../services/syncEngine';

const CLASS_ID = 'class-5a';
const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [classInfo, setClassInfo] = useState({
    id: CLASS_ID,
    name: 'Class 5',
    section: 'A',
    teacher_name: 'Ms. Sunita Verma'
  });
  const [students, setStudents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [attendanceMap, setAttendanceMap] = useState({});
  const [detectionMeta, setDetectionMeta] = useState(null);
  const [remarks, setRemarks] = useState('');

  const [syncState, setSyncState] = useState(() => syncEngine.getState());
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
    <AppContext.Provider
      value={{
        CLASS_ID,
        classInfo,
        students,
        selectedDate,
        setSelectedDate,
        attendanceMap,
        detectionMeta,
        remarks,
        setRemarks,
        syncState,
        pendingCount,
        isSyncModalOpen,
        setIsSyncModalOpen,
        isSaving,
        toast,
        handleDetectionsApplied,
        handleUpdateStudentStatus,
        handleMarkAllPresent,
        handleMarkAllAbsent,
        handleSaveAttendance,
        handleStudentAdded,
        handleStudentUpdated,
        handleTriggerSync,
        toggleSimulatedOffline: () => syncEngine.toggleSimulatedOffline()
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
