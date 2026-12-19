/**
 * Offline Storage Service (IndexedDB)
 *
 * تخزين محلي صريح للاستماع بدون إنترنت (بديل آمن لـ CacheFirst في الـ SW):
 * - audio:   ملفات الصوت كـ Blob بمفتاح `${reciterId}:${surahNumber}`
 * - texts:   نص السورة بمفتاح `surahNumber`
 * - timings: توقيتات الآيات بمفتاح `${reciterId}:${surahNumber}`
 *
 * تخزين الصوت كـ Blob في IndexedDB وتشغيله عبر URL.createObjectURL بيتفادى
 * تماماً مشاكل Range requests اللي كانت بتكسر التلاوة في Service Worker.
 */

const DB_NAME = 'quran-player-offline';
const DB_VERSION = 1;
const STORE_AUDIO = 'audio';
const STORE_TEXTS = 'texts';
const STORE_TIMINGS = 'timings';

let dbPromise = null;

export function makeOfflineKey(reciterId, surahNumber) {
  return `${reciterId}:${Number(surahNumber)}`;
}

export function isOfflineStorageSupported() {
  return typeof indexedDB !== 'undefined';
}

function openDB() {
  if (!isOfflineStorageSupported()) {
    return Promise.resolve(null);
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        db.createObjectStore(STORE_AUDIO, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_TEXTS)) {
        db.createObjectStore(STORE_TEXTS, { keyPath: 'surahNumber' });
      }
      if (!db.objectStoreNames.contains(STORE_TIMINGS)) {
        db.createObjectStore(STORE_TIMINGS, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });

  return dbPromise;
}

function runTx(storeName, mode, operation) {
  return openDB().then((db) => {
    if (!db) return null;

    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = operation(store);

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  });
}

export async function saveAudio(reciterId, surahNumber, blob) {
  const key = makeOfflineKey(reciterId, surahNumber);
  const record = {
    key,
    reciterId,
    surahNumber: Number(surahNumber),
    blob,
    size: blob?.size || 0,
    downloadedAt: Date.now()
  };
  await runTx(STORE_AUDIO, 'readwrite', (store) => store.put(record));
  return {
    key: record.key,
    reciterId: record.reciterId,
    surahNumber: record.surahNumber,
    size: record.size,
    downloadedAt: record.downloadedAt
  };
}

export async function getAudioBlob(reciterId, surahNumber) {
  try {
    const key = makeOfflineKey(reciterId, surahNumber);
    const record = await runTx(STORE_AUDIO, 'readonly', (store) => store.get(key));
    return record?.blob || null;
  } catch {
    return null;
  }
}

export async function hasAudio(reciterId, surahNumber) {
  const blob = await getAudioBlob(reciterId, surahNumber);
  return Boolean(blob);
}

export async function deleteAudio(reciterId, surahNumber) {
  const key = makeOfflineKey(reciterId, surahNumber);
  await runTx(STORE_AUDIO, 'readwrite', (store) => store.delete(key));
  try {
    await runTx(STORE_TIMINGS, 'readwrite', (store) => store.delete(key));
  } catch {
    // تجاهل لو التوقيتات مش مخزنة
  }
}

/**
 * قائمة السور المحفوظة (بدون الـ Blob نفسه عشان الذاكرة)
 */
export async function listDownloadedAudio() {
  try {
    const records = await runTx(STORE_AUDIO, 'readonly', (store) => store.getAll());
    if (!Array.isArray(records)) return [];
    return records.map(({ key, reciterId, surahNumber, size, downloadedAt }) => ({
      key,
      reciterId,
      surahNumber,
      size: size || 0,
      downloadedAt: downloadedAt || 0
    }));
  } catch {
    return [];
  }
}

export async function saveSurahText(surahNumber, data) {
  if (!data) return;
  try {
    await runTx(STORE_TEXTS, 'readwrite', (store) =>
      store.put({ surahNumber: Number(surahNumber), data, savedAt: Date.now() })
    );
  } catch {
    // حفظ النص إضافي - ما يوقفش تحميل الصوت
  }
}

export async function getSurahText(surahNumber) {
  try {
    const record = await runTx(STORE_TEXTS, 'readonly', (store) =>
      store.get(Number(surahNumber))
    );
    return record?.data || null;
  } catch {
    return null;
  }
}

export async function saveTimings(reciterId, surahNumber, data) {
  if (!Array.isArray(data) || data.length === 0) return;
  try {
    const key = makeOfflineKey(reciterId, surahNumber);
    await runTx(STORE_TIMINGS, 'readwrite', (store) =>
      store.put({
        key,
        reciterId,
        surahNumber: Number(surahNumber),
        data,
        savedAt: Date.now()
      })
    );
  } catch {
    // حفظ التوقيتات إضافي - ما يوقفش تحميل الصوت
  }
}

export async function getTimings(reciterId, surahNumber) {
  try {
    const key = makeOfflineKey(reciterId, surahNumber);
    const record = await runTx(STORE_TIMINGS, 'readonly', (store) => store.get(key));
    return record?.data || null;
  } catch {
    return null;
  }
}

export async function clearAllOfflineData() {
  const db = await openDB();
  if (!db) return;

  await Promise.all(
    [STORE_AUDIO, STORE_TEXTS, STORE_TIMINGS].map((storeName) =>
      runTx(storeName, 'readwrite', (store) => store.clear())
    )
  );
}

/**
 * حجم التحميلات الفعلي + مساحة المتصفح المتاحة
 */
export async function getStorageEstimate() {
  const list = await listDownloadedAudio();
  const downloadedBytes = list.reduce((sum, item) => sum + (item.size || 0), 0);

  let usageBytes = null;
  let quotaBytes = null;

  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      usageBytes = estimate.usage ?? null;
      quotaBytes = estimate.quota ?? null;
    } catch {
      // بعض المتصفحات ترفض estimate في الوضع الخاص
    }
  }

  return {
    downloadedBytes,
    downloadedCount: list.length,
    usageBytes,
    quotaBytes
  };
}

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1) {
    const kb = bytes / 1024;
    return `${Math.round(kb)} KB`;
  }
  return `${mb.toFixed(1)} MB`;
}

/** للاستخدام في الاختبارات فقط لإعادة تعيين الاتصال */
export function _resetDbForTesting() {
  if (dbPromise) {
    dbPromise.then((db) => db?.close?.()).catch(() => {});
  }
  dbPromise = null;
}
