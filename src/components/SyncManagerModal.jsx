'use client';
import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  Wifi,
  WifiOff,
  Database,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';
import { db } from '../db/attendanceDB';

export function SyncManagerModal({
  isOpen,
  onClose,
  syncState,
  onTriggerSync,
  onToggleSimulatedOffline
}) {
  const [queueItems, setQueueItems] = useState([]);
  const [syncFeedback, setSyncFeedback] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadQueue();
    }
  }, [isOpen, syncState]);

  const loadQueue = async () => {
    const items = await db.sync_queue.toArray();
    setQueueItems(items);
  };

  const handleManualSync = async () => {
    setSyncFeedback(null);
    const result = await onTriggerSync();
    if (result) {
      if (result.success) {
        setSyncFeedback({
          type: 'success',
          text: `Synced ${result.pushed} item(s) to server.`
        });
      } else {
        setSyncFeedback({
          type: 'error',
          text: result.message || result.error || 'Sync failed.'
        });
      }
      await loadQueue();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-xl w-full p-5 shadow-xl border border-gray-200 max-h-[85vh] flex flex-col">

        <div className="flex items-center justify-between pb-3 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <Database className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-gray-800 text-base">
              Offline Sync Queue
            </h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="my-3 p-3 rounded bg-gray-50 border border-gray-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            {syncState.isOnline ? (
              <Wifi className="w-4 h-4 text-green-600" />
            ) : (
              <WifiOff className="w-4 h-4 text-red-600" />
            )}
            <div className="text-xs">
              <span className="font-semibold text-gray-800 block">
                {syncState.isSimulatedOffline ? 'Offline (Test Mode)' : syncState.isOnline ? 'Online' : 'Offline'}
              </span>
              <span className="text-gray-500">
                {syncState.lastSyncTime
                  ? `Last sync: ${new Date(syncState.lastSyncTime).toLocaleTimeString()}`
                  : 'Not synced yet'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onToggleSimulatedOffline}
              className="px-2.5 py-1.5 rounded text-xs font-medium border border-gray-300 bg-white hover:bg-gray-100 text-gray-700"
            >
              {syncState.isSimulatedOffline ? 'Go Online' : 'Test Offline'}
            </button>

            <button
              onClick={handleManualSync}
              disabled={syncState.isSyncing || syncState.isSimulatedOffline}
              className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 flex items-center space-x-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncState.isSyncing ? 'animate-spin' : ''}`} />
              <span>{syncState.isSyncing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
          </div>
        </div>

        {syncFeedback && (
          <div className={`p-2.5 rounded text-xs font-medium mb-3 flex items-center space-x-2 ${
            syncFeedback.type === 'success'
              ? 'bg-green-100 text-green-900 border border-green-300'
              : 'bg-red-100 text-red-900 border border-red-300'
          }`}>
            {syncFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{syncFeedback.text}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          <h4 className="text-xs font-semibold text-gray-600 mb-2">
            Pending Items ({queueItems.length})
          </h4>

          {queueItems.length === 0 ? (
            <div className="bg-gray-50 rounded p-6 text-center border border-dashed border-gray-300">
              <CheckCircle2 className="w-7 h-7 text-green-600 mx-auto mb-1.5" />
              <p className="font-semibold text-sm text-gray-700">All Data Synced</p>
              <p className="text-xs text-gray-500 mt-0.5">No pending offline records.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {queueItems.map((item) => {
                const payload = item.payload;
                return (
                  <div
                    key={item.id}
                    className="p-2.5 rounded border border-gray-200 bg-gray-50 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-gray-800 block">
                        {item.type === 'UPSERT_STUDENT'
                          ? `Student: ${payload.first_name} ${payload.last_name} (#${payload.roll_no})`
                          : `Attendance: ${payload.date} (${payload.present_count} Present, ${payload.absent_count} Absent)`}
                      </span>
                      <span className="text-[11px] text-gray-500">
                        Queued at {new Date(item.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                      Pending
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-3 mt-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
          <span>Storage: Browser IndexedDB</span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
