import React from 'react';
import { Wifi, WifiOff, RefreshCw, Globe, Download, School, Database, ShieldCheck } from 'lucide-react';
import { translations } from '../locales/i18n';

export function Navbar({
  lang,
  setLang,
  syncState,
  pendingCount,
  onTriggerSync,
  onToggleSimulatedOffline,
  onOpenSyncModal
}) {
  const t = translations[lang];

  return (
    <header className="bg-emerald-800 text-white shadow-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* School Emblem & Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner">
              <School className="w-6 h-6 text-emerald-200" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-bold text-lg leading-tight tracking-wide text-white">
                  {t.appTitle}
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-700 text-emerald-100 border border-emerald-600">
                  PWA Offline v1.0
                </span>
              </div>
              <p className="text-xs text-emerald-200 truncate max-w-[200px] sm:max-w-xs md:max-w-none">
                {t.schoolName} • {t.district}
              </p>
            </div>
          </div>

          {/* Controls: Online/Offline Badge, Sync Button, Lang Toggle */}
          <div className="flex items-center space-x-2 sm:space-x-3">

            {/* Offline Simulation Toggle Button */}
            <button
              onClick={onToggleSimulatedOffline}
              title={syncState.isSimulatedOffline ? 'Switch to Real Online' : 'Simulate Offline Mode'}
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                syncState.isSimulatedOffline
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400 hover:bg-amber-500/30'
                  : syncState.isOnline
                  ? 'bg-emerald-900/60 text-emerald-200 border-emerald-600 hover:bg-emerald-900'
                  : 'bg-rose-900/60 text-rose-200 border-rose-600'
              }`}
            >
              {syncState.isSimulatedOffline ? (
                <>
                  <WifiOff className="w-4 h-4 text-amber-300 animate-pulse" />
                  <span className="hidden md:inline">{t.simulatedOffline}</span>
                  <span className="md:hidden">Offline (Sim)</span>
                </>
              ) : syncState.isOnline ? (
                <>
                  <Wifi className="w-4 h-4 text-emerald-400" />
                  <span className="hidden md:inline">{t.online}</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4 text-rose-400" />
                  <span className="hidden md:inline">{t.offline}</span>
                </>
              )}
            </button>

            {/* Sync Status Button */}
            <button
              onClick={onOpenSyncModal}
              className={`relative flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                pendingCount > 0
                  ? 'bg-amber-500 text-amber-950 border-amber-300 shadow hover:bg-amber-400'
                  : 'bg-emerald-700 text-emerald-100 border-emerald-600 hover:bg-emerald-600'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncState.isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">
                {syncState.isSyncing
                  ? t.syncing
                  : pendingCount > 0
                  ? `${pendingCount} ${t.syncPending}`
                  : t.synced}
              </span>
              <span className="sm:hidden">
                {pendingCount > 0 ? pendingCount : 'Sync'}
              </span>
              {pendingCount > 0 && (
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-600"></span>
                </span>
              )}
            </button>

            {/* Language Switcher */}
            <button
              onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
              className="flex items-center space-x-1 bg-white/10 hover:bg-white/20 text-white px-2.5 py-1.5 rounded-lg text-xs font-medium border border-white/20 transition-colors"
              title="Switch Language / भाषा बदलें"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-200" />
              <span className="font-semibold">{lang === 'en' ? 'हिन्दी' : 'English'}</span>
            </button>

          </div>
        </div>
      </div>
    </header>
  );
}
