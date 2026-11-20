import React from 'react';
import { Calendar, Users, Clock, UserCheck, BookOpen } from 'lucide-react';
import { translations } from '../locales/i18n';

export function ClassSelector({
  classes,
  selectedClassId,
  onSelectClass,
  selectedDate,
  onSelectDate,
  selectedPeriod,
  onSelectPeriod,
  enrolledCount,
  currentTeacher,
  lang
}) {
  const t = translations[lang];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 sm:p-5 mb-6 transition-all">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">

        {/* Class Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
            {t.selectClass}
          </label>
          <select
            value={selectedClassId}
            onChange={(e) => onSelectClass(e.target.value)}
            className="w-full bg-stone-50 border border-stone-300 text-slate-800 text-sm font-medium rounded-xl p-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors"
          >
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name} - Section {cls.section} ({cls.enrolled_count || 18} Students)
              </option>
            ))}
          </select>
        </div>

        {/* Date Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-emerald-600" />
            {t.date}
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onSelectDate(e.target.value)}
            className="w-full bg-stone-50 border border-stone-300 text-slate-800 text-sm font-medium rounded-xl p-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors"
          />
        </div>

        {/* Period Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            {t.period}
          </label>
          <select
            value={selectedPeriod}
            onChange={(e) => onSelectPeriod(e.target.value)}
            className="w-full bg-stone-50 border border-stone-300 text-slate-800 text-sm font-medium rounded-xl p-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors"
          >
            <option value="Morning">{t.morning}</option>
            <option value="Afternoon">{t.afternoon}</option>
          </select>
        </div>

        {/* Teacher & Enrolled Info Box */}
        <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-emerald-700 block">
              {t.teacher}
            </span>
            <span className="text-sm font-bold text-emerald-950 truncate block">
              {currentTeacher || 'Smt. Sunita Verma'}
            </span>
          </div>
          <div className="text-right pl-2 border-l border-emerald-200">
            <span className="text-[11px] font-medium text-emerald-700 block">
              {t.totalEnrolled}
            </span>
            <span className="text-base font-extrabold text-emerald-900 flex items-center justify-end gap-1">
              <Users className="w-4 h-4 text-emerald-600" />
              {enrolledCount}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
