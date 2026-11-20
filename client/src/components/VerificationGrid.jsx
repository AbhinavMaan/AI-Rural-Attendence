import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  AlertTriangle,
  Phone,
  Save,
  CheckCheck,
  RotateCcw,
  Sparkles,
  Info
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { translations } from '../locales/i18n';

export function VerificationGrid({
  students,
  attendanceMap,
  onUpdateStatus,
  onMarkAllPresent,
  onClearAll,
  onSaveAttendance,
  isSaving,
  detectionMeta,
  remarks,
  setRemarks,
  chronicAbsentIds = [],
  lang
}) {
  const t = translations[lang];
  const [filter, setFilter] = useState('all'); // 'all' | 'present' | 'absent' | 'at_risk'

  const total = students.length;
  const presentCount = Object.values(attendanceMap).filter(s => s === 'P' || s === 'L').length;
  const absentCount = Object.values(attendanceMap).filter(s => s === 'A').length;
  const excusedCount = Object.values(attendanceMap).filter(s => s === 'E').length;
  const rate = total > 0 ? Math.round((presentCount / total) * 100) : 0;

  const filteredStudents = students.filter(student => {
    const status = attendanceMap[student.id] || 'A';
    if (filter === 'present') return status === 'P' || status === 'L';
    if (filter === 'absent') return status === 'A';
    if (filter === 'at_risk') return chronicAbsentIds.includes(student.id);
    return true;
  });

  const handleSaveWithCelebration = async () => {
    const success = await onSaveAttendance();
    if (success) {
      try {
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.7 }
        });
      } catch {}
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 sm:p-6 mb-6">

      {/* Summary KPI Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-stone-200">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <span>Teacher Verification & Roster</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
              Human-in-the-Loop Review
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Review AI suggestions and adjust any student status with a single tap.
          </p>
        </div>

        {/* Attendance Counter Badges */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          <div className="text-center px-3 py-1.5 bg-emerald-50 rounded-xl border border-emerald-200">
            <span className="text-[11px] font-semibold text-emerald-700 block">{t.present}</span>
            <span className="text-lg font-black text-emerald-800">{presentCount}</span>
          </div>

          <div className="text-center px-3 py-1.5 bg-rose-50 rounded-xl border border-rose-200">
            <span className="text-[11px] font-semibold text-rose-700 block">{t.absent}</span>
            <span className="text-lg font-black text-rose-800">{absentCount}</span>
          </div>

          <div className="text-center px-3 py-1.5 bg-indigo-50 rounded-xl border border-indigo-200">
            <span className="text-[11px] font-semibold text-indigo-700 block">{t.attendanceRate}</span>
            <span className="text-lg font-black text-indigo-800">{rate}%</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 my-4">
        {/* Filter Pills */}
        <div className="flex items-center space-x-1 bg-stone-100 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({total})
          </button>
          <button
            onClick={() => setFilter('present')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filter === 'present' ? 'bg-emerald-600 text-white shadow-xs' : 'text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            {t.present} ({presentCount})
          </button>
          <button
            onClick={() => setFilter('absent')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filter === 'absent' ? 'bg-rose-600 text-white shadow-xs' : 'text-rose-700 hover:bg-rose-50'
            }`}
          >
            {t.absent} ({absentCount})
          </button>
          {chronicAbsentIds.length > 0 && (
            <button
              onClick={() => setFilter('at_risk')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1 ${
                filter === 'at_risk' ? 'bg-amber-600 text-white shadow-xs' : 'text-amber-700 hover:bg-amber-50'
              }`}
            >
              <AlertTriangle className="w-3 h-3" />
              <span>At-Risk ({chronicAbsentIds.length})</span>
            </button>
          )}
        </div>

        {/* Quick Batch Actions */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onMarkAllPresent}
            className="px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition-colors flex items-center space-x-1"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>{t.markAllPresent}</span>
          </button>
          <button
            onClick={onClearAll}
            className="px-3 py-1.5 rounded-xl border border-stone-300 bg-stone-50 text-slate-600 text-xs font-semibold hover:bg-stone-100 transition-colors flex items-center space-x-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.clearAll}</span>
          </button>
        </div>
      </div>

      {/* Student Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 my-4">
        {filteredStudents.map((student) => {
          const status = attendanceMap[student.id] || 'A';
          const isAtRisk = chronicAbsentIds.includes(student.id);
          const detection = detectionMeta?.detections?.find(d => d.studentId === student.id);

          return (
            <div
              key={student.id}
              className={`rounded-xl p-3.5 border transition-all ${
                status === 'P'
                  ? 'bg-emerald-50/50 border-emerald-200'
                  : status === 'A'
                  ? 'bg-rose-50/40 border-rose-200'
                  : status === 'E'
                  ? 'bg-blue-50/40 border-blue-200'
                  : 'bg-amber-50/40 border-amber-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  {/* Avatar / Photo */}
                  <img
                    src={student.photo_url}
                    alt={student.first_name}
                    className="w-11 h-11 rounded-full object-cover shadow-xs border border-white"
                  />
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <span className="font-extrabold text-xs text-slate-500 bg-stone-200 px-1.5 py-0.5 rounded">
                        #{student.roll_no}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 leading-tight">
                        {student.first_name} {student.last_name}
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Parent: {student.guardian_name}
                    </p>
                  </div>
                </div>

                {/* AI Match Badge */}
                {detection && (
                  <span
                    title={`AI Detection Confidence: ${detection.confidence}%`}
                    className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200"
                  >
                    <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                    <span>{detection.confidence}%</span>
                  </span>
                )}
              </div>

              {/* At-Risk / Chronic Absenteeism Warning Banner */}
              {isAtRisk && (
                <div className="mt-2.5 p-2 rounded-lg bg-amber-100/80 border border-amber-300 text-amber-900 text-[11px] flex items-center justify-between">
                  <div className="flex items-center space-x-1.5 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>Consecutive Absence Alert</span>
                  </div>
                  <a
                    href={`tel:${student.guardian_contact}`}
                    className="font-bold text-amber-800 hover:text-amber-950 flex items-center space-x-0.5 bg-amber-200 px-2 py-0.5 rounded"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Call</span>
                  </a>
                </div>
              )}

              {/* Status Radio / Action Buttons */}
              <div className="mt-3 pt-2.5 border-t border-stone-200/60 flex items-center justify-between">
                <div className="grid grid-cols-4 gap-1 w-full text-xs font-bold">
                  <button
                    onClick={() => onUpdateStatus(student.id, 'P')}
                    className={`py-1 rounded-lg transition-all ${
                      status === 'P'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-emerald-50 border border-stone-200'
                    }`}
                  >
                    P (Pres)
                  </button>

                  <button
                    onClick={() => onUpdateStatus(student.id, 'A')}
                    className={`py-1 rounded-lg transition-all ${
                      status === 'A'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-rose-50 border border-stone-200'
                    }`}
                  >
                    A (Abs)
                  </button>

                  <button
                    onClick={() => onUpdateStatus(student.id, 'E')}
                    className={`py-1 rounded-lg transition-all ${
                      status === 'E'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-blue-50 border border-stone-200'
                    }`}
                  >
                    E (Leave)
                  </button>

                  <button
                    onClick={() => onUpdateStatus(student.id, 'L')}
                    className={`py-1 rounded-lg transition-all ${
                      status === 'L'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-amber-50 border border-stone-200'
                    }`}
                  >
                    L (Late)
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Teacher Remarks & Save Section */}
      <div className="mt-6 pt-5 border-t border-stone-200 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
            <FileText className="w-3.5 h-3.5 text-emerald-600" />
            <span>Teacher Remarks / Inspection Notes (Optional)</span>
          </label>
          <input
            type="text"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. Regular morning class, heavy rain causing 2 absences..."
            className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>

        <div>
          <button
            onClick={handleSaveWithCelebration}
            disabled={isSaving}
            className="w-full py-3 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-600 active:scale-98 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2 border border-emerald-600 disabled:opacity-50"
          >
            <Save className={`w-4 h-4 ${isSaving ? 'animate-spin' : ''}`} />
            <span>{isSaving ? t.saving : t.saveAttendance}</span>
          </button>
        </div>
      </div>

    </div>
  );
}
