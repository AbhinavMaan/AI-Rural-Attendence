'use client';
import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Save,
  CheckCheck,
  RotateCcw
} from 'lucide-react';

export function VerificationGrid({
  students,
  attendanceMap,
  onUpdateStatus,
  onMarkAllPresent,
  onMarkAllAbsent,
  onSaveAttendance,
  isSaving,
  detectionMeta,
  remarks,
  setRemarks
}) {
  const [filter, setFilter] = useState('all'); // 'all' | 'present' | 'absent'

  const total = students.length;
  const presentCount = Object.values(attendanceMap).filter(s => s === 'P').length;
  const absentCount = Object.values(attendanceMap).filter(s => s === 'A').length;
  const rate = total > 0 ? Math.round((presentCount / total) * 100) : 0;

  const filteredStudents = students.filter(student => {
    const status = attendanceMap[student.id] || 'A';
    if (filter === 'present') return status === 'P';
    if (filter === 'absent') return status === 'A';
    return true;
  });

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-5 mb-5">

      {/* Header & Counts */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <h3 className="text-base font-bold text-gray-800">
            Student Attendance List
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Mark each student as Present or Absent for the day
          </p>
        </div>

        <div className="flex items-center space-x-3 text-center">
          <div className="px-3 py-1.5 bg-green-50 rounded border border-green-200">
            <span className="text-[11px] text-green-700 block">Present</span>
            <span className="text-base font-bold text-green-800">{presentCount}</span>
          </div>

          <div className="px-3 py-1.5 bg-red-50 rounded border border-red-200">
            <span className="text-[11px] text-red-700 block">Absent</span>
            <span className="text-base font-bold text-red-800">{absentCount}</span>
          </div>

          <div className="px-3 py-1.5 bg-blue-50 rounded border border-blue-200">
            <span className="text-[11px] text-blue-700 block">Rate</span>
            <span className="text-base font-bold text-blue-800">{rate}%</span>
          </div>
        </div>
      </div>

      {/* Filters & Bulk Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 my-4">
        <div className="flex items-center space-x-1 bg-gray-100 p-1 rounded text-xs font-medium">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded ${
              filter === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
            }`}
          >
            All ({total})
          </button>
          <button
            onClick={() => setFilter('present')}
            className={`px-3 py-1 rounded ${
              filter === 'present' ? 'bg-green-600 text-white' : 'text-green-700'
            }`}
          >
            Present ({presentCount})
          </button>
          <button
            onClick={() => setFilter('absent')}
            className={`px-3 py-1 rounded ${
              filter === 'absent' ? 'bg-red-600 text-white' : 'text-red-700'
            }`}
          >
            Absent ({absentCount})
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={onMarkAllPresent}
            className="px-3 py-1.5 rounded border border-green-300 bg-green-50 text-green-800 text-xs font-medium hover:bg-green-100 flex items-center space-x-1"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark All Present</span>
          </button>
          <button
            onClick={onMarkAllAbsent}
            className="px-3 py-1.5 rounded border border-red-300 bg-red-50 text-red-800 text-xs font-medium hover:bg-red-100 flex items-center space-x-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Mark All Absent</span>
          </button>
        </div>
      </div>

      {/* Student Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 my-4">
        {filteredStudents.map((student) => {
          const status = attendanceMap[student.id] || 'A';
          const isPresent = status === 'P';
          const detection = detectionMeta?.detections?.find(d => d.studentId === student.id);

          return (
            <div
              key={student.id}
              className={`rounded-md p-3 border ${
                isPresent
                  ? 'bg-green-50/50 border-green-200'
                  : 'bg-red-50/40 border-red-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-2.5">
                  <img
                    src={student.photo_url}
                    alt={student.first_name}
                    className="w-10 h-10 rounded-full object-cover border border-gray-200"
                  />
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <span className="font-bold text-xs text-gray-600 bg-gray-200 px-1.5 py-0.5 rounded">
                        #{student.roll_no}
                      </span>
                      <h4 className="font-semibold text-sm text-gray-900">
                        {student.first_name} {student.last_name}
                      </h4>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Guardian: {student.guardian_name}
                    </p>
                  </div>
                </div>

                {detection && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800">
                    {detection.confidence}%
                  </span>
                )}
              </div>

              <div className="mt-3 pt-2 border-t border-gray-200 grid grid-cols-2 gap-2 text-xs font-medium">
                <button
                  onClick={() => onUpdateStatus(student.id, 'P')}
                  className={`py-1.5 rounded flex items-center justify-center space-x-1 ${
                    isPresent
                      ? 'bg-green-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-green-50 border border-gray-300'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Present</span>
                </button>

                <button
                  onClick={() => onUpdateStatus(student.id, 'A')}
                  className={`py-1.5 rounded flex items-center justify-center space-x-1 ${
                    !isPresent
                      ? 'bg-red-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-red-50 border border-gray-300'
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Absent</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Remarks & Save */}
      <div className="mt-5 pt-4 border-t border-gray-200 grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Remarks (Optional)
          </label>
          <input
            type="text"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Add any note for today..."
            className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <button
            onClick={onSaveAttendance}
            disabled={isSaving}
            className="w-full py-2.5 px-4 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Attendance'}</span>
          </button>
        </div>
      </div>

    </div>
  );
}
