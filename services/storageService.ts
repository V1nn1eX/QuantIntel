
// Simple Promise-based IndexedDB wrapper
const DB_NAME = 'QuantumDB';
const DB_VERSION = 2; // Incremented for new store
const STORE_NAME = 'market_cache';
const FOOTPRINT_STORE = 'footprint_history';

export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => reject("IndexedDB error");

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(FOOTPRINT_STORE)) {
        db.createObjectStore(FOOTPRINT_STORE, { keyPath: 'id' }); // id: symbol_timestamp
      }
    };
  });
};

export const saveData = async <T,>(key: string, data: T, storeName: string = STORE_NAME): Promise<void> => {
  try {
    const db = await initDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put({ id: key, data, timestamp: Date.now() });
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject();
    });
  } catch (e) {
    console.warn("Storage failed", e);
  }
};

export const getData = async <T,>(key: string, storeName: string = STORE_NAME): Promise<T | null> => {
  try {
    const db = await initDB();
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.get(key);
    
    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        if (request.result) {
          resolve(request.result.data as T);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => resolve(null);
    });
  } catch (e) {
    return null;
  }
};

export const getFootprintHistory = async (symbol: string): Promise<any[]> => {
    try {
        const db = await initDB();
        const tx = db.transaction(FOOTPRINT_STORE, 'readonly');
        const store = tx.objectStore(FOOTPRINT_STORE);
        const request = store.getAll();
        return new Promise((resolve) => {
            request.onsuccess = () => {
                const results = request.result
                    .filter(r => r.id.startsWith(symbol))
                    .map(r => r.data);
                resolve(results);
            };
        });
    } catch { return []; }
};
