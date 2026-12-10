'use client';
import React from 'react';
import { Calendar, Users, BookOpen } from 'lucide-react';

export function ClassSelector({
  classInfo,
  selectedDate,
  onSelectDate,
  enrolledCount
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">

        <div>
          <span className="block text-xs font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
            Class
          </span>
          <div className="bg-gray-50 border border-gray-200 text-gray-800 text-sm font-semibold rounded-md px-3 py-2">
            {classInfo.name} - Section {classInfo.section}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-blue-600" />
            Date
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onSelectDate(e.target.value)}
            className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-md p-2.5 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-blue-700 block">Class Teacher</span>
            <span className="text-sm font-semibold text-gray-900">
              {classInfo.teacher_name}
            </span>
          </div>
          <div className="text-right pl-3 border-l border-blue-200">
            <span className="text-[11px] text-blue-700 block">Students</span>
            <span className="text-base font-bold text-blue-900 flex items-center justify-end gap-1">
              <Users className="w-4 h-4 text-blue-600" />
              {enrolledCount}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
