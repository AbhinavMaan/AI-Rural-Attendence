'use client';
import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  Users,
  AlertTriangle,
  Phone
} from 'lucide-react';
import { db } from '../db/attendanceDB';

export function AnalyticsDashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('/api/analytics/dashboard');
      if (res.ok) {
        const data = await res.json();
        setDashboardData(data);
        setLoading(false);
        return;
      }
    } catch {
      // Fallback to local IndexedDB when offline
    }

    try {
      const allStudents = await db.students.where('class_id').equals('class-5a').toArray();
      const allRecords = await db.attendance_records.where('class_id').equals('class-5a').sortBy('date');
      const latest = allRecords[allRecords.length - 1];

      const history = allRecords.slice(-7).map(r => ({
        date: r.date,
        present: r.present_count,
        absent: r.absent_count,
        enrolled: r.total_enrolled,
        percentage: r.total_enrolled ? Math.round((r.present_count / r.total_enrolled) * 100) : 0
      }));

      setDashboardData({
        total_students: allStudents.length,
        today: latest
          ? {
              enrolled: latest.total_enrolled,
              present: latest.present_count,
              absent: latest.absent_count,
              attendance_rate: latest.total_enrolled
                ? +((latest.present_count / latest.total_enrolled) * 100).toFixed(1)
                : 0
            }
          : { enrolled: allStudents.length, present: 0, absent: 0, attendance_rate: 0 },
        history,
        at_risk_students: []
      });
    } catch (err) {
      console.error('Failed to load local analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    const allStudents = await db.students.where('class_id').equals('class-5a').sortBy('roll_no');
    const allRecords = await db.attendance_records.where('class_id').equals('class-5a').sortBy('date');
    const latest = allRecords[allRecords.length - 1];
    const presentSet = new Set(latest?.present_student_ids || []);

    const headers = ['Roll No', 'Name', 'Class', 'Guardian', 'Contact', 'Latest Status'];
    const rows = allStudents.map(s => [
      s.roll_no,
      `"${s.first_name} ${s.last_name}"`,
      'Class 5-A',
      `"${s.guardian_name || ''}"`,
      `"${s.guardian_contact || ''}"`,
      latest ? (presentSet.has(s.id) ? 'Present' : 'Absent') : 'N/A'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Class_5A_Attendance_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-10 text-center border border-gray-200">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-sm text-gray-600">Loading reports...</p>
      </div>
    );
  }

  const totalStudents = dashboardData?.total_students ?? 0;
  const todayStats = dashboardData?.today || { enrolled: totalStudents, present: 0, absent: 0, attendance_rate: 0 };
  const history = dashboardData?.history || [];
  const atRisk = dashboardData?.at_risk_students || [];
  const avgPct = history.length
    ? (history.reduce((sum, d) => sum + (d.percentage || 0), 0) / history.length).toFixed(1)
    : 0;

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-gray-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            <span>Attendance Reports (Class 5-A)</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Summary of recent daily attendance records
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded border border-gray-300 flex items-center space-x-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded flex items-center space-x-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
          <span className="text-xs font-medium text-gray-500 block">Total Students</span>
          <div className="text-2xl font-bold text-gray-900 mt-1 flex items-center justify-between">
            <span>{totalStudents}</span>
            <Users className="w-5 h-5 text-blue-600" />
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Class 5 - Section A</span>
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
          <span className="text-xs font-medium text-green-700 block">Latest Attendance Rate</span>
          <div className="text-2xl font-bold text-green-700 mt-1">
            {todayStats.attendance_rate}%
          </div>
          <span className="text-[11px] text-gray-500 mt-1 block">
            {todayStats.present} Present / {todayStats.enrolled} Enrolled
          </span>
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
          <span className="text-xs font-medium text-red-600 block">Absent (Latest Day)</span>
          <div className="text-2xl font-bold text-red-700 mt-1">
            {todayStats.absent}
          </div>
          <span className="text-[11px] text-gray-500 mt-1 block">Students marked absent</span>
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
          <span className="text-xs font-medium text-amber-700 block">Frequent Absentees</span>
          <div className="text-2xl font-bold text-amber-700 mt-1">
            {atRisk.length}
          </div>
          <span className="text-[11px] text-gray-500 mt-1 block">Absent 2+ recent days</span>
        </div>
      </div>

      {/* Chart & Absentee List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
          <h3 className="font-bold text-gray-800 text-sm mb-1">
            Recent Attendance Trend (%)
          </h3>
          <p className="text-xs text-gray-500 mb-4">
            Last {history.length} recorded days
          </p>

          {history.length === 0 ? (
            <p className="text-xs text-gray-400 py-12 text-center">No attendance records yet.</p>
          ) : (
            <div className="h-44 flex items-end justify-between gap-2 pt-4 px-2 border-b border-gray-200">
              {history.map((day, idx) => {
                const pct = day.percentage || 0;
                const heightPct = Math.max(15, pct);
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end">
                    <span className="text-[10px] font-semibold text-gray-600 mb-1">
                      {Math.round(pct)}%
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[36px] rounded-t ${
                        pct >= 80 ? 'bg-blue-600' : 'bg-amber-500'
                      }`}
                    />
                    <span className="text-[11px] text-gray-500 mt-1.5">
                      {day.date.slice(-5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-gray-500 mt-3">
            <span>Class 5-A</span>
            <span className="font-semibold text-blue-700">Average: {avgPct}%</span>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Frequent Absentees</span>
            </h3>
            <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
              {atRisk.length} Students
            </span>
          </div>
          <p className="text-xs text-gray-500 mb-3">
            Students who missed 2 or more recent classes
          </p>

          {atRisk.length === 0 ? (
            <p className="text-xs text-gray-400 py-8 text-center">No frequent absentees flagged.</p>
          ) : (
            <div className="space-y-2.5">
              {atRisk.map((student) => (
                <div
                  key={student.id}
                  className="p-2.5 rounded bg-amber-50 border border-amber-200 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded">
                        #{student.roll_no}
                      </span>
                      <span className="font-semibold text-sm text-gray-900">
                        {student.first_name} {student.last_name}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      {student.consecutive_absent_days} days absent • Guardian: {student.guardian_name}
                    </p>
                  </div>

                  <a
                    href={`tel:${student.guardian_contact}`}
                    className="px-2.5 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center space-x-1 shrink-0"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Call</span>
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
