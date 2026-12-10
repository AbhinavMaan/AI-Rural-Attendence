'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  Users,
  BarChart3,
  Database,
  CheckCircle2,
  AlertCircle,
  WifiOff
} from 'lucide-react';
import { Navbar } from './Navbar';
import { SyncManagerModal } from './SyncManagerModal';
import { useAppContext } from '../context/AppContext';

export function AppShell({ children }) {
  const pathname = usePathname();
  const {
    students,
    syncState,
    pendingCount,
    isSyncModalOpen,
    setIsSyncModalOpen,
    toast,
    handleTriggerSync,
    toggleSimulatedOffline
  } = useAppContext();

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then(reg => console.log('SW registered:', reg.scope))
        .catch(err => console.log('SW error:', err));
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <Navbar
        syncState={syncState}
        pendingCount={pendingCount}
        onToggleSimulatedOffline={toggleSimulatedOffline}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
      />

      {!syncState.isOnline && (
        <div className="bg-amber-400 text-gray-900 px-4 py-1.5 text-xs font-semibold flex items-center justify-between sticky top-14 z-30">
          <div className="flex items-center space-x-2">
            <WifiOff className="w-4 h-4" />
            <span>
              Offline Mode: Data is saved locally on this device and will sync automatically when connected.
            </span>
          </div>
          {pendingCount > 0 && (
            <button onClick={() => setIsSyncModalOpen(true)} className="underline">
              Pending: {pendingCount}
            </button>
          )}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-4 right-4 z-50">
          <div className={`px-4 py-2.5 rounded-md shadow-lg text-xs font-semibold flex items-center space-x-2 border ${
            toast.type === 'success'
              ? 'bg-green-700 text-white border-green-600'
              : toast.type === 'warning'
              ? 'bg-amber-500 text-gray-900 border-amber-400'
              : toast.type === 'error'
              ? 'bg-red-700 text-white border-red-600'
              : 'bg-blue-700 text-white border-blue-600'
          }`}>
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5">
        <nav className="flex items-center space-x-2 border-b border-gray-300 mb-5 overflow-x-auto text-sm font-medium">
          <Link
            href="/"
            className={`pb-2.5 px-3 flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              pathname === '/'
                ? 'border-blue-600 text-blue-700 font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Take Attendance</span>
          </Link>

          <Link
            href="/students"
            className={`pb-2.5 px-3 flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              pathname === '/students'
                ? 'border-blue-600 text-blue-700 font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Students ({students.length})</span>
          </Link>

          <Link
            href="/reports"
            className={`pb-2.5 px-3 flex items-center space-x-1.5 border-b-2 whitespace-nowrap ${
              pathname === '/reports'
                ? 'border-blue-600 text-blue-700 font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Reports</span>
          </Link>

          <button
            onClick={() => setIsSyncModalOpen(true)}
            className={`pb-2.5 px-3 flex items-center space-x-1.5 border-b-2 border-transparent whitespace-nowrap ${
              pendingCount > 0 ? 'text-amber-700 font-semibold' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Sync Queue ({pendingCount})</span>
          </button>
        </nav>

        {children}
      </main>

      <SyncManagerModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        syncState={syncState}
        onTriggerSync={handleTriggerSync}
        onToggleSimulatedOffline={toggleSimulatedOffline}
      />

      <footer className="bg-white border-t border-gray-200 py-3 px-4 text-center text-xs text-gray-500">
        Class Attendance System • Class 5-A • Next.js Offline-First PWA
      </footer>
    </div>
  );
}
