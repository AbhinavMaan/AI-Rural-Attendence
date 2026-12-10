'use client';

import React from 'react';
import { ClassSelector } from '../components/ClassSelector';
import { AttendanceCapture } from '../components/AttendanceCapture';
import { VerificationGrid } from '../components/VerificationGrid';
import { useAppContext } from '../context/AppContext';

export default function TakeAttendancePage() {
  const {
    classInfo,
    students,
    selectedDate,
    setSelectedDate,
    attendanceMap,
    detectionMeta,
    remarks,
    setRemarks,
    isSaving,
    handleDetectionsApplied,
    handleUpdateStudentStatus,
    handleMarkAllPresent,
    handleMarkAllAbsent,
    handleSaveAttendance
  } = useAppContext();

  return (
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
  );
}
