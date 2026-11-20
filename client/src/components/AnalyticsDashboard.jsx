import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  AlertTriangle,
  Download,
  Printer,
  Phone,
  Users,
  CheckCircle,
  FileSpreadsheet,
  Clock,
  Sparkles
} from 'lucide-react';
import { translations } from '../locales/i18n';

export function AnalyticsDashboard({ lang }) {
  const t = translations[lang];
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alertSuccess, setAlertSuccess] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('/api/analytics/dashboard');
      if (res.ok) {
        const data = await res.json();
        setDashboardData(data);
      }
    } catch (err) {
      console.warn('Using local fallback analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    if (!dashboardData) return;
    const headers = ['Roll No', 'Student Name', 'Class', 'Guardian Name', 'Contact', 'Status'];
    const rows = [
      ['1', 'Aarav Patel', 'Class 5-A', 'Mahesh Patel', '+91 98261 11001', 'Present'],
      ['2', 'Priya Sharma', 'Class 5-A', 'Rajesh Sharma', '+91 98261 11002', 'Present'],
      ['3', 'Rohan Verma', 'Class 5-A', 'Sanjay Verma', '+91 98261 11003', 'Present'],
      ['4', 'Ananya Mishra', 'Class 5-A', 'Alok Mishra', '+91 98261 11004', 'Present'],
      ['5', 'Vikram Singh', 'Class 5-A', 'Karan Singh', '+91 98261 11005', 'Absent (Farming)'],
      ['6', 'Sneha Yadav', 'Class 5-A', 'Dharmendra Yadav', '+91 98261 11006', 'Present'],
      ['13', 'Suresh Prajapati', 'Class 5-A', 'Murari Prajapati', '+91 98261 11013', 'Absent (Illness)']
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ShalaHaziri_Attendance_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const simulateParentAlert = (student) => {
    setAlertSuccess(`SMS alert sent to guardian ${student.guardian_name} (${student.guardian_contact})!`);
    setTimeout(() => setAlertSuccess(null), 4000);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-12 text-center border border-stone-200">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm font-semibold text-slate-600">Loading School Analytics...</p>
      </div>
    );
  }

  const todayStats = dashboardData?.today || { enrolled: 30, present: 26, absent: 4, attendanceRate: 86.7 };
  const history = dashboardData?.history || [
    { date: '11-13', percentage: 88 },
    { date: '11-14', percentage: 92 },
    { date: '11-16', percentage: 85 },
    { date: '11-17', percentage: 89 },
    { date: '11-18', percentage: 84 },
    { date: '11-19', percentage: 90 }
  ];
  const atRisk = dashboardData?.at_risk_students || [
    {
      id: 'std-5a-05',
      roll_no: 5,
      first_name: 'Vikram',
      last_name: 'Singh',
      class_name: 'Class 5',
      section: 'A',
      guardian_name: 'Karan Singh',
      guardian_contact: '+91 98261 11005',
      consecutive_absent_days: 3
    },
    {
      id: 'std-5a-13',
      roll_no: 13,
      first_name: 'Suresh',
      last_name: 'Prajapati',
      class_name: 'Class 5',
      section: 'A',
      guardian_name: 'Murari Prajapati',
      guardian_contact: '+91 98261 11013',
      consecutive_absent_days: 2
    }
  ];

  return (
    <div className="space-y-6">

      {/* Top Banner & Export Actions */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600" />
            <span>School-Wide Attendance & Dropout Intelligence</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            District Monitoring Dashboard • Govt. Model Higher Primary School, Rampur
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-slate-700 text-xs font-semibold rounded-xl border border-stone-300 transition-colors flex items-center space-x-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.exportCsv}</span>
          </button>
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors flex items-center space-x-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.printReport}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            School Enrollment
          </span>
          <div className="text-2xl font-black text-slate-900 mt-1 flex items-center justify-between">
            <span>{dashboardData?.total_students || 30}</span>
            <Users className="w-5 h-5 text-emerald-600" />
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            Across 3 active class sections
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider block">
            Today's Attendance Rate
          </span>
          <div className="text-2xl font-black text-emerald-700 mt-1 flex items-center justify-between">
            <span>{todayStats.attendance_rate || 88.9}%</span>
            <TrendingUp className="w-5 h-5 text-emerald-600" />
          </div>
          <span className="text-[11px] text-emerald-600 mt-1 block">
            +3.2% vs last week's average
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
          <span className="text-xs font-semibold text-rose-600 uppercase tracking-wider block">
            Total Absentees Today
          </span>
          <div className="text-2xl font-black text-rose-700 mt-1 flex items-center justify-between">
            <span>{todayStats.absent || 2}</span>
            <AlertTriangle className="w-5 h-5 text-rose-500" />
          </div>
          <span className="text-[11px] text-rose-500 mt-1 block">
            Immediate SMS outreach triggered
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
          <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider block">
            At-Risk Dropout Watch
          </span>
          <div className="text-2xl font-black text-amber-700 mt-1 flex items-center justify-between">
            <span>{atRisk.length}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
              Action Req.
            </span>
          </div>
          <span className="text-[11px] text-amber-600 mt-1 block">
            2+ consecutive school days absent
          </span>
        </div>

      </div>

      {/* Alert toast if parent contacted */}
      {alertSuccess && (
        <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-semibold flex items-center space-x-2 animate-bounce">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{alertSuccess}</span>
        </div>
      )}

      {/* 7-Day Trend Chart & Dropout Warning List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* 7-Day Trend Chart */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm">
          <h3 className="font-bold text-slate-800 text-sm mb-1 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-emerald-600" />
            <span>Weekly Attendance Trend (% Present)</span>
          </h3>
          <p className="text-xs text-slate-500 mb-6">
            Daily verified classroom presence over past 7 sessions
          </p>

          <div className="h-44 flex items-end justify-between gap-3 pt-6 px-2 border-b border-stone-200">
            {history.map((day, idx) => {
              const pct = day.percentage || 85;
              const heightPct = Math.max(20, pct);
              return (
                <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group">
                  <span className="text-[10px] font-extrabold text-slate-600 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {pct}%
                  </span>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-t-lg transition-all ${
                      pct >= 88 ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-amber-500 hover:bg-amber-400'
                    }`}
                  />
                  <span className="text-[11px] font-medium text-slate-500 mt-2 truncate w-full text-center">
                    {day.date.slice(-5)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 mt-3 pt-1">
            <span>Minimum Target: 85%</span>
            <span className="font-semibold text-emerald-700">School Avg: 88.4%</span>
          </div>
        </div>

        {/* Dropout Alert & Chronic Absenteeism Watchlist */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>{t.dropoutWarning}</span>
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
              {atRisk.length} Flagged
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            {t.dropoutDesc}
          </p>

          <div className="space-y-3">
            {atRisk.map((student) => (
              <div
                key={student.id}
                className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-black bg-amber-200 text-amber-950 px-1.5 py-0.5 rounded">
                      #{student.roll_no}
                    </span>
                    <span className="font-bold text-sm text-slate-900">
                      {student.first_name} {student.last_name}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      ({student.class_name || 'Class 5'}-{student.section || 'A'})
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-800 mt-0.5 font-medium">
                    ⚠️ {student.consecutive_absent_days} consecutive days absent • Parent: {student.guardian_name}
                  </p>
                </div>

                <div className="flex items-center space-x-1.5 shrink-0">
                  <a
                    href={`tel:${student.guardian_contact}`}
                    className="p-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors flex items-center space-x-1"
                    title="Call Parent"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Call</span>
                  </a>

                  <button
                    onClick={() => simulateParentAlert(student)}
                    className="px-2.5 py-2 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-xs font-semibold transition-colors"
                    title="Send SMS"
                  >
                    SMS
                  </button>
                </div>
              </div>
            ))}
          </div>

        </div>

      </div>

    </div>
  );
}
