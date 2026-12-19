const DB_NAME = 'momento-2';
const DB_VERSION = 1;
const EVENTS_STORE = 'events';
const SETTINGS_STORE = 'settings';

let dbPromise;

function openDatabase() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB недоступен в этом браузере.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(EVENTS_STORE)) {
        const events = db.createObjectStore(EVENTS_STORE, { keyPath: 'id' });
        events.createIndex('date', 'date', { unique: false });
        events.createIndex('type', 'type', { unique: false });
      }
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Не удалось открыть базу Momento.'));
    };
    request.onblocked = () => reject(new Error('Обновление базы заблокировано другой вкладкой.'));
  });

  return dbPromise;
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllEvents() {
  const db = await openDatabase();
  const tx = db.transaction(EVENTS_STORE, 'readonly');
  return requestResult(tx.objectStore(EVENTS_STORE).getAll());
}

export async function putEvent(event) {
  const db = await openDatabase();
  const tx = db.transaction(EVENTS_STORE, 'readwrite');
  tx.objectStore(EVENTS_STORE).put(event);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(event);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Сохранение события отменено.'));
  });
}

export async function deleteEventById(id) {
  const db = await openDatabase();
  const tx = db.transaction(EVENTS_STORE, 'readwrite');
  tx.objectStore(EVENTS_STORE).delete(id);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Удаление события отменено.'));
  });
}

export async function getSetting(key, fallback) {
  const db = await openDatabase();
  const value = await requestResult(db.transaction(SETTINGS_STORE, 'readonly').objectStore(SETTINGS_STORE).get(key));
  return value ? value.value : fallback;
}

export async function putSetting(key, value) {
  const db = await openDatabase();
  const tx = db.transaction(SETTINGS_STORE, 'readwrite');
  tx.objectStore(SETTINGS_STORE).put({ key, value });
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(value);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Настройка не сохранена.'));
  });
}

export async function replaceAllEvents(events) {
  const db = await openDatabase();
  const tx = db.transaction(EVENTS_STORE, 'readwrite');
  const store = tx.objectStore(EVENTS_STORE);
  store.clear();
  events.forEach(event => store.put(event));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(events.length);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Восстановление резервной копии отменено.'));
  });
}
