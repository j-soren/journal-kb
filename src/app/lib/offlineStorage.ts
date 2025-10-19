import type { Entry, Tag } from '@/app/types';

const DB_NAME = 'JournalKB';
const DB_VERSION = 1;
const STORES = {
  ENTRIES: 'entries',
  TAGS: 'tags',
  OFFLINE_QUEUE: 'offlineQueue'
};

export interface OfflineAction {
  id: string;
  type: 'create' | 'update' | 'delete';
  store: string;
  data: any;
  timestamp: number;
}

class OfflineStorageManager {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        reject(new Error('IndexedDB not supported'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create entries store
        if (!db.objectStoreNames.contains(STORES.ENTRIES)) {
          const entriesStore = db.createObjectStore(STORES.ENTRIES, { keyPath: 'id' });
          entriesStore.createIndex('created_at', 'created_at');
          entriesStore.createIndex('updated_at', 'updated_at');
        }

        // Create tags store
        if (!db.objectStoreNames.contains(STORES.TAGS)) {
          const tagsStore = db.createObjectStore(STORES.TAGS, { keyPath: 'id' });
          tagsStore.createIndex('name', 'name');
        }

        // Create offline queue store
        if (!db.objectStoreNames.contains(STORES.OFFLINE_QUEUE)) {
          const queueStore = db.createObjectStore(STORES.OFFLINE_QUEUE, { keyPath: 'id' });
          queueStore.createIndex('timestamp', 'timestamp');
        }
      };
    });
  }

  private ensureDB(): IDBDatabase {
    if (!this.db) {
      throw new Error('Database not initialized');
    }
    return this.db;
  }

  // Entries operations
  async storeEntry(entry: Entry): Promise<void> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.ENTRIES], 'readwrite');
    const store = transaction.objectStore(STORES.ENTRIES);
    
    return new Promise((resolve, reject) => {
      const request = store.put(entry);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getEntry(id: string): Promise<Entry | null> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.ENTRIES], 'readonly');
    const store = transaction.objectStore(STORES.ENTRIES);
    
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async getAllEntries(): Promise<Entry[]> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.ENTRIES], 'readonly');
    const store = transaction.objectStore(STORES.ENTRIES);
    
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async deleteEntry(id: string): Promise<void> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.ENTRIES], 'readwrite');
    const store = transaction.objectStore(STORES.ENTRIES);
    
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Tags operations
  async storeTag(tag: Tag): Promise<void> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.TAGS], 'readwrite');
    const store = transaction.objectStore(STORES.TAGS);
    
    return new Promise((resolve, reject) => {
      const request = store.put(tag);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getAllTags(): Promise<Tag[]> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.TAGS], 'readonly');
    const store = transaction.objectStore(STORES.TAGS);
    
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  // Offline queue operations
  async queueAction(action: Omit<OfflineAction, 'id' | 'timestamp'>): Promise<void> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.OFFLINE_QUEUE], 'readwrite');
    const store = transaction.objectStore(STORES.OFFLINE_QUEUE);
    
    const offlineAction: OfflineAction = {
      ...action,
      id: crypto.randomUUID(),
      timestamp: Date.now()
    };
    
    return new Promise((resolve, reject) => {
      const request = store.put(offlineAction);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getQueuedActions(): Promise<OfflineAction[]> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.OFFLINE_QUEUE], 'readonly');
    const store = transaction.objectStore(STORES.OFFLINE_QUEUE);
    
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async removeQueuedAction(id: string): Promise<void> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.OFFLINE_QUEUE], 'readwrite');
    const store = transaction.objectStore(STORES.OFFLINE_QUEUE);
    
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clearAllData(): Promise<void> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.ENTRIES, STORES.TAGS, STORES.OFFLINE_QUEUE], 'readwrite');
    
    return new Promise((resolve, reject) => {
      let completed = 0;
      const total = 3;
      
      const checkComplete = () => {
        completed++;
        if (completed === total) {
          resolve();
        }
      };
      
      const entriesStore = transaction.objectStore(STORES.ENTRIES);
      const tagsStore = transaction.objectStore(STORES.TAGS);
      const queueStore = transaction.objectStore(STORES.OFFLINE_QUEUE);
      
      entriesStore.clear().onsuccess = checkComplete;
      tagsStore.clear().onsuccess = checkComplete;
      queueStore.clear().onsuccess = checkComplete;
      
      transaction.onerror = () => reject(transaction.error);
    });
  }

  // Sync operations
  async syncWithServer(
    entries: Entry[],
    tags: Tag[]
  ): Promise<{ entriesStored: number; tagsStored: number }> {
    const db = this.ensureDB();
    const transaction = db.transaction([STORES.ENTRIES, STORES.TAGS], 'readwrite');
    
    const entriesStore = transaction.objectStore(STORES.ENTRIES);
    const tagsStore = transaction.objectStore(STORES.TAGS);
    
    // Store entries
    for (const entry of entries) {
      entriesStore.put(entry);
    }
    
    // Store tags
    for (const tag of tags) {
      tagsStore.put(tag);
    }
    
    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => {
        resolve({
          entriesStored: entries.length,
          tagsStored: tags.length
        });
      };
      transaction.onerror = () => reject(transaction.error);
    });
  }
}

// Singleton instance
let offlineStorageInstance: OfflineStorageManager | null = null;

export async function getOfflineStorage(): Promise<OfflineStorageManager> {
  if (!offlineStorageInstance) {
    offlineStorageInstance = new OfflineStorageManager();
    await offlineStorageInstance.init();
  }
  return offlineStorageInstance;
}

// Utility functions
export async function isOnline(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && 'onLine' in navigator) {
    return navigator.onLine;
  }
  
  // Fallback: try to fetch a small resource
  try {
    const response = await fetch('/favicon.ico', { 
      method: 'HEAD',
      cache: 'no-cache'
    });
    return response.ok;
  } catch {
    return false;
  }
}

export function setupOnlineOfflineListeners(
  onOnline: () => void,
  onOffline: () => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleOnline = () => {
    console.log('App came online');
    onOnline();
  };

  const handleOffline = () => {
    console.log('App went offline');
    onOffline();
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}

export async function registerBackgroundSync(tag: string): Promise<void> {
  if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
    try {
      const registration = await navigator.serviceWorker.ready;
      await registration.sync.register(tag);
      console.log('Background sync registered:', tag);
    } catch (error) {
      console.error('Background sync registration failed:', error);
    }
  }
}