import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  Wifi,
  WifiOff,
  Database,
  CheckCircle2,
  AlertCircle,
  X,
  Server,
  ArrowUpRight,
  ArrowDownLeft,
  Clock
} from 'lucide-react';
import { db } from '../db/attendanceDB';
import { translations } from '../locales/i18n';

export function SyncManagerModal({
  isOpen,
  onClose,
  syncState,
  onTriggerSync,
  onToggleSimulatedOffline,
  lang
}) {
  const t = translations[lang];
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
          text: `Sync completed! Pushed ${result.pushed} records (${result.inserted} inserted, ${result.updated} updated) to central server.`
        });
      } else {
        setSyncFeedback({
          type: 'error',
          text: result.message || result.error || 'Sync could not be completed.'
        });
      }
      await loadQueue();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-stone-200 max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-stone-200">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Database className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Offline Storage & Central Database Sync Manager
              </h3>
              <p className="text-xs text-slate-500">
                IndexedDB local persistence with transactional sync queue
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status & Simulation Bar */}
        <div className="my-4 p-4 rounded-xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-xl ${
              syncState.isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}>
              {syncState.isOnline ? <Wifi className="w-5 h-5 text-emerald-600" /> : <WifiOff className="w-5 h-5 text-rose-600" />}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm text-slate-800">
                  {syncState.isSimulatedOffline ? 'Simulated Offline Mode' : syncState.isOnline ? 'Network Online' : 'Network Disconnected'}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  syncState.isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                }`}>
                  {syncState.isOnline ? 'Central DB Reachable' : 'Local Storage Mode'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {syncState.lastSyncTime
                  ? `Last synchronized: ${new Date(syncState.lastSyncTime).toLocaleTimeString()}`
                  : 'Pending first sync'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onToggleSimulatedOffline}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                syncState.isSimulatedOffline
                  ? 'bg-amber-500 text-white border-amber-600'
                  : 'bg-white text-slate-700 border-stone-300 hover:bg-stone-100'
              }`}
            >
              {syncState.isSimulatedOffline ? 'Restore Network' : 'Test Offline Mode'}
            </button>

            <button
              onClick={handleManualSync}
              disabled={syncState.isSyncing || syncState.isSimulatedOffline}
              className="px-4 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center space-x-1.5 shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncState.isSyncing ? 'animate-spin' : ''}`} />
              <span>{syncState.isSyncing ? 'Syncing...' : 'Sync Central DB Now'}</span>
            </button>
          </div>
        </div>

        {/* Sync Feedback Toast */}
        {syncFeedback && (
          <div className={`p-3 rounded-xl text-xs font-semibold mb-4 flex items-center space-x-2 ${
            syncFeedback.type === 'success'
              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
              : 'bg-rose-100 text-rose-900 border border-rose-300'
          }`}>
            {syncFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{syncFeedback.text}</span>
          </div>
        )}

        {/* Queue Items List */}
        <div className="flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Pending Sync Queue ({queueItems.length} records)
            </h4>
            <span className="text-[11px] text-slate-400">
              Auto-syncs immediately upon reconnect
            </span>
          </div>

          {queueItems.length === 0 ? (
            <div className="bg-stone-50 rounded-xl p-8 text-center border border-dashed border-stone-300">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="font-bold text-sm text-slate-700">All Records Synchronized</p>
              <p className="text-xs text-slate-500 mt-1">
                Your device's local database is in perfect sync with the central server.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {queueItems.map((item) => {
                const payload = item.payload;
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-stone-200 bg-stone-50/70 hover:bg-stone-100/60 transition-colors flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
                        <ArrowUpRight className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-800">
                            {item.type}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            ID: {item.record_id}
                          </span>
                        </div>
                        <p className="text-slate-500 text-[11px] mt-0.5">
                          {payload.class_id} • Date: {payload.date} • Present: {payload.present_count} | Absent: {payload.absent_count}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900">
                        Pending
                      </span>
                      <span className="block text-[10px] text-slate-400 mt-1">
                        {new Date(item.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-stone-200 flex items-center justify-between text-xs text-slate-500">
          <span>Database Engine: Browser IndexedDB (Dexie)</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-slate-700 font-semibold rounded-xl"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
