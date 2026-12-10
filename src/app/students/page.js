'use client';

import React from 'react';
import { ClassSelector } from '../../components/ClassSelector';
import { StudentRoster } from '../../components/StudentRoster';
import { useAppContext } from '../../context/AppContext';

export default function StudentsPage() {
  const {
    CLASS_ID,
    classInfo,
    students,
    selectedDate,
    setSelectedDate,
    handleStudentAdded,
    handleStudentUpdated
  } = useAppContext();

  return (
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
  );
}
