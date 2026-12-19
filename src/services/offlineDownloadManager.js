/**
 * Offline Download Manager
 *
 * ينسّق تحميل السورة (صوت + نص + توقيتات) في IndexedDB مع:
 * - تتبع نسبة التقدم بالـ streaming (ReadableStream)
 * - إلغاء التحميل الجاري عبر AbortController
 * - احترام إعداد "التحميل على بيانات الجوال"
 * - إدارة Blob Object URLs بدون memory leaks
 */

import { getAudioUrl as buildRemoteAudioUrl } from './reciterRegistry';
import {
  makeOfflineKey,
  isOfflineStorageSupported,
  saveAudio,
  getAudioBlob,
  deleteAudio,
  saveSurahText,
  saveTimings
} from './offlineStorage';

const activeControllers = new Map();
let activeObjectUrl = null;

/**
 * هل الجهاز متصل ببيانات الجوال حالياً؟
 */
export function isOnCellularConnection() {
  if (typeof navigator === 'undefined') return false;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  return conn?.type === 'cellular';
}

/**
 * إرجاع رابط Blob محلي للسورة لو محفوظة أوفلاين (وإلا null).
 * بيلغي أي Object URL قديم عشان مايحصلش تسريب ذاكرة.
 */
export async function getOfflineAudioUrl(reciterId, surahNumber) {
  const blob = await getAudioBlob(reciterId, surahNumber);
  if (!blob) return null;

  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }

  activeObjectUrl = URL.createObjectURL(blob);
  return activeObjectUrl;
}

export function revokeActiveObjectUrl() {
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

/**
 * تحميل سورة كاملة للاستماع بدون إنترنت
 * @param {string} reciterId
 * @param {number} surahNumber
 * @param {Object} [options]
 * @param {Function} [options.onProgress] - يستقبل نسبة 0..100
 * @param {boolean} [options.allowCellular=true]
 * @param {Function} [options.fetchText] - دالة جلب نص السورة
 * @param {Function} [options.fetchTimings] - دالة جلب التوقيتات
 * @returns {Promise<Object>} بيانات السورة المحفوظة
 */
export async function downloadSurah(
  reciterId,
  surahNumber,
  { onProgress, allowCellular = true, fetchText, fetchTimings } = {}
) {
  if (!isOfflineStorageSupported()) {
    throw new Error('المتصفح لا يدعم التخزين المحلي (IndexedDB)');
  }

  if (!allowCellular && isOnCellularConnection()) {
    throw new Error('التحميل على بيانات الجوال مقفول في الإعدادات');
  }

  const key = makeOfflineKey(reciterId, surahNumber);

  // لو فيه تحميل قديم لنفس السورة، الغيه الأول
  cancelDownload(reciterId, surahNumber);

  const controller = new AbortController();
  activeControllers.set(key, controller);

  try {
    const url = buildRemoteAudioUrl(reciterId, surahNumber);
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`فشل تحميل السورة (HTTP ${response.status})`);
    }

    let blob;
    const contentLength = Number(response.headers.get('content-length')) || 0;

    if (response.body && typeof response.body.getReader === 'function') {
      const reader = response.body.getReader();
      const chunks = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.byteLength;

        if (onProgress && contentLength > 0) {
          onProgress(Math.min(99, Math.round((received / contentLength) * 100)));
        }
      }

      blob = new Blob(chunks, { type: 'audio/mpeg' });
    } else {
      blob = await response.blob();
    }

    const meta = await saveAudio(reciterId, surahNumber, blob);

    // حفظ النص والتوقيتات عشان المصحف المتزامن يشتغل أوفلاين كمان (best-effort)
    const extras = [];
    if (typeof fetchText === 'function') {
      extras.push(
        fetchText(surahNumber)
          .then((text) => text && saveSurahText(surahNumber, text))
          .catch(() => {})
      );
    }
    if (typeof fetchTimings === 'function') {
      extras.push(
        fetchTimings(surahNumber, reciterId)
          .then((timings) => timings && saveTimings(reciterId, surahNumber, timings))
          .catch(() => {})
      );
    }
    await Promise.all(extras);

    if (onProgress) onProgress(100);
    return meta;
  } finally {
    if (activeControllers.get(key) === controller) {
      activeControllers.delete(key);
    }
  }
}

export function cancelDownload(reciterId, surahNumber) {
  const key = makeOfflineKey(reciterId, surahNumber);
  const controller = activeControllers.get(key);
  if (controller) {
    controller.abort();
    activeControllers.delete(key);
  }
}

export async function removeDownloadedSurah(reciterId, surahNumber) {
  cancelDownload(reciterId, surahNumber);
  await deleteAudio(reciterId, surahNumber);
}
