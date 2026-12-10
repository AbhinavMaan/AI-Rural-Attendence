'use client';
import React from 'react';
import { Wifi, WifiOff, RefreshCw, BookOpen } from 'lucide-react';

export function Navbar({
  syncState,
  pendingCount,
  onToggleSimulatedOffline,
  onOpenSyncModal
}) {
  return (
    <header className="bg-blue-700 text-white shadow sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">

          <div className="flex items-center space-x-2.5">
            <BookOpen className="w-6 h-6 text-blue-200" />
            <div>
              <h1 className="font-bold text-base sm:text-lg leading-tight">
                Class Attendance System
              </h1>
              <p className="text-[11px] text-blue-200">
                Class 5 - Section A (Offline PWA)
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onToggleSimulatedOffline}
              title={syncState.isSimulatedOffline ? 'Go Online' : 'Simulate Offline'}
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded text-xs font-medium border ${
                syncState.isSimulatedOffline
                  ? 'bg-amber-500 text-white border-amber-400'
                  : syncState.isOnline
                  ? 'bg-blue-800 text-blue-100 border-blue-600 hover:bg-blue-900'
                  : 'bg-red-700 text-white border-red-500'
              }`}
            >
              {syncState.isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-green-300" />
                  <span className="hidden sm:inline">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-yellow-200" />
                  <span className="hidden sm:inline">
                    {syncState.isSimulatedOffline ? 'Offline (Test)' : 'Offline'}
                  </span>
                </>
              )}
            </button>

            <button
              onClick={onOpenSyncModal}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded text-xs font-medium border ${
                pendingCount > 0
                  ? 'bg-amber-400 text-gray-900 border-amber-300 hover:bg-amber-300'
                  : 'bg-blue-600 text-white border-blue-500 hover:bg-blue-500'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncState.isSyncing ? 'animate-spin' : ''}`} />
              <span>
                {syncState.isSyncing
                  ? 'Syncing...'
                  : pendingCount > 0
                  ? `Sync (${pendingCount})`
                  : 'Synced'}
              </span>
            </button>
          </div>

        </div>
      </div>
    </header>
  );
}
