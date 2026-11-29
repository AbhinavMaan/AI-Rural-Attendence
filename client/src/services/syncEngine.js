import { db, markRecordAsSynced } from '../db/attendanceDB';

class SyncEngine {
  constructor() {
    this.isOnline = navigator.onLine;
    this.isSimulatedOffline = false;
    this.isSyncing = false;
    this.lastSyncTime = null;
    this.listeners = new Set();

    // Listen to real browser network changes
    window.addEventListener('online', () => this.handleNetworkChange(true));
    window.addEventListener('offline', () => this.handleNetworkChange(false));

    // Periodic heartbeat & sync attempt
    setInterval(() => {
      this.checkServerConnectivity();
    }, 20000);
  }

  subscribe(callback) {
    this.listeners.add(callback);
    callback(this.getState());
    return () => this.listeners.delete(callback);
  }

  notify() {
    const state = this.getState();
    this.listeners.forEach(fn => fn(state));
  }

  getState() {
    const effectiveOnline = this.isSimulatedOffline ? false : this.isOnline;
    return {
      isOnline: effectiveOnline,
      isSimulatedOffline: this.isSimulatedOffline,
      isSyncing: this.isSyncing,
      lastSyncTime: this.lastSyncTime
    };
  }

  toggleSimulatedOffline(forceOffline) {
    this.isSimulatedOffline = forceOffline !== undefined ? forceOffline : !this.isSimulatedOffline;
    console.log(`[SyncEngine] Simulated offline mode set to: ${this.isSimulatedOffline}`);
    this.notify();
    if (!this.isSimulatedOffline && this.isOnline) {
      this.triggerSync();
    }
  }

  async handleNetworkChange(online) {
    this.isOnline = online;
    console.log(`[SyncEngine] Network connectivity changed. Raw online: ${online}`);
    this.notify();
    if (online && !this.isSimulatedOffline) {
      await this.triggerSync();
    }
  }

  async checkServerConnectivity() {
    if (this.isSimulatedOffline) return false;
    try {
      const res = await fetch('/api/health', { method: 'GET', cache: 'no-store' });
      const online = res.ok;
      if (this.isOnline !== online) {
        this.isOnline = online;
        this.notify();
      }
      return online;
    } catch {
      if (this.isOnline) {
        this.isOnline = false;
        this.notify();
      }
      return false;
    }
  }

  // Master Sync Execution
  async triggerSync() {
    if (this.isSimulatedOffline || this.isSyncing) {
      return { success: false, message: 'Offline or sync already in progress' };
    }

    const online = await this.checkServerConnectivity();
    if (!online) {
      return { success: false, message: 'Server unreachable. Changes remain in offline queue.' };
    }

    this.isSyncing = true;
    this.notify();

    try {
      // 1. PUSH: Get all pending items in sync_queue
      const pendingQueue = await db.sync_queue.where('status').equals('pending').toArray();
      const attendanceToPush = pendingQueue
        .filter(item => item.type === 'UPSERT_ATTENDANCE')
        .map(item => item.payload);

      const studentsToPush = pendingQueue
        .filter(item => item.type === 'UPSERT_STUDENT' || item.type === 'ENROLL_STUDENT')
        .map(item => item.payload);

      let pushResult = { inserted: 0, updated: 0, studentsUpdated: 0 };

      if (attendanceToPush.length > 0 || studentsToPush.length > 0) {
        console.log(`[SyncEngine] Pushing ${attendanceToPush.length} attendance records, ${studentsToPush.length} student updates...`);
        const res = await fetch('/api/sync/push', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client_id: 'pwa-rural-teacher-device',
            records: attendanceToPush,
            students: studentsToPush
          })
        });

        if (!res.ok) {
          throw new Error(`Sync push failed with status ${res.status}`);
        }

        pushResult = await res.json();

        // Mark local attendance records as synced
        for (const record of attendanceToPush) {
          await markRecordAsSynced(record.id, pushResult.server_timestamp);
        }

        // Clean student queue items
        for (const student of studentsToPush) {
          const qItems = await db.sync_queue.where({ record_id: student.id }).toArray();
          for (const item of qItems) {
            await db.sync_queue.delete(item.id);
          }
        }
      }

      // 2. PULL: Fetch latest updates from central server
      const lastPull = this.lastSyncTime || '1970-01-01T00:00:00.000Z';
      const pullRes = await fetch(`/api/sync/pull?since=${encodeURIComponent(lastPull)}`);
      if (pullRes.ok) {
        const delta = await pullRes.json();
        if (delta.students?.length) {
          await db.students.bulkPut(delta.students);
        }
        if (delta.classes?.length) {
          await db.classes.bulkPut(delta.classes);
        }
      }

      this.lastSyncTime = new Date().toISOString();
      console.log('[SyncEngine] Sync completed successfully:', pushResult);

      return {
        success: true,
        pushed: attendanceToPush.length + studentsToPush.length,
        inserted: pushResult.inserted || 0,
        updated: pushResult.updated || 0,
        studentsUpdated: pushResult.studentsUpdated || 0,
        timestamp: this.lastSyncTime
      };
    } catch (err) {
      console.error('[SyncEngine] Sync error:', err);
      return { success: false, error: err.message };
    } finally {
      this.isSyncing = false;
      this.notify();
    }
  }
}

export const syncEngine = new SyncEngine();
