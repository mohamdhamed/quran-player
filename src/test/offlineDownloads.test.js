/**
 * Offline Downloads Tests
 *
 * اختبارات وحدة لتحميل السور أوفلاين (تتبع التقدم، بيانات الجوال، إدارة blob URLs، والـ store)
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { formatBytes, makeOfflineKey } from '../services/offlineStorage';

// محاكاة طبقة IndexedDB عشان التست يشتغل في jsdom من غير تعقيد
const memoryAudio = new Map();
const memoryTexts = new Map();
const memoryTimings = new Map();

vi.mock('../services/offlineStorage', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    isOfflineStorageSupported: vi.fn(() => true),
    saveAudio: vi.fn(async (reciterId, surahNumber, blob) => {
      const key = actual.makeOfflineKey(reciterId, surahNumber);
      const record = {
        key,
        reciterId,
        surahNumber: Number(surahNumber),
        blob,
        size: blob?.size || 0,
        downloadedAt: Date.now()
      };
      memoryAudio.set(key, record);
      return {
        key: record.key,
        reciterId: record.reciterId,
        surahNumber: record.surahNumber,
        size: record.size,
        downloadedAt: record.downloadedAt
      };
    }),
    getAudioBlob: vi.fn(async (reciterId, surahNumber) => {
      const key = actual.makeOfflineKey(reciterId, surahNumber);
      return memoryAudio.get(key)?.blob || null;
    }),
    deleteAudio: vi.fn(async (reciterId, surahNumber) => {
      const key = actual.makeOfflineKey(reciterId, surahNumber);
      memoryAudio.delete(key);
      memoryTimings.delete(key);
    }),
    listDownloadedAudio: vi.fn(async () =>
      Array.from(memoryAudio.values()).map(({ blob: _b, ...meta }) => meta)
    ),
    saveSurahText: vi.fn(async (surahNumber, data) => {
      memoryTexts.set(Number(surahNumber), data);
    }),
    getSurahText: vi.fn(async (surahNumber) => memoryTexts.get(Number(surahNumber)) || null),
    saveTimings: vi.fn(async (reciterId, surahNumber, data) => {
      memoryTimings.set(actual.makeOfflineKey(reciterId, surahNumber), data);
    }),
    getTimings: vi.fn(async (reciterId, surahNumber) =>
      memoryTimings.get(actual.makeOfflineKey(reciterId, surahNumber)) || null
    ),
    clearAllOfflineData: vi.fn(async () => {
      memoryAudio.clear();
      memoryTexts.clear();
      memoryTimings.clear();
    })
  };
});

import {
  downloadSurah,
  getOfflineAudioUrl,
  revokeActiveObjectUrl
} from '../services/offlineDownloadManager';
import { useOfflineStore } from '../store/offlineStore';
import { usePlayerStore } from '../store/playerStore';

describe('offlineStorage helpers', () => {
  it('ينسّق المساحة بشكل صحيح', () => {
    expect(formatBytes(0)).toBe('0 MB');
    expect(formatBytes(512 * 1024)).toBe('512 KB');
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });

  it('يبني مفتاح موحّد للقارئ والسورة', () => {
    expect(makeOfflineKey('mishary', 1)).toBe('mishary:1');
    expect(makeOfflineKey('husary', '114')).toBe('husary:114');
  });
});

describe('offlineDownloadManager', () => {
  const originalFetch = globalThis.fetch;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    memoryAudio.clear();
    memoryTexts.clear();
    memoryTimings.clear();
    vi.clearAllMocks();

    let urlSeq = 0;
    URL.createObjectURL = vi.fn(() => `blob:http://localhost/${++urlSeq}`);
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    revokeActiveObjectUrl();
    globalThis.fetch = originalFetch;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    Object.defineProperty(navigator, 'connection', {
      value: undefined,
      configurable: true
    });
  });

  it('يحمّل السورة مع تتبع التقدم ويحفظ النص والتوقيتات', async () => {
    const chunk1 = new Uint8Array([1, 2, 3, 4]);
    const chunk2 = new Uint8Array([5, 6, 7, 8]);
    let step = 0;

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-length': '8' }),
      body: {
        getReader: () => ({
          read: async () => {
            if (step === 0) {
              step++;
              return { done: false, value: chunk1 };
            }
            if (step === 1) {
              step++;
              return { done: false, value: chunk2 };
            }
            return { done: true, value: undefined };
          }
        })
      }
    });

    const progressEvents = [];
    const meta = await downloadSurah('mishary', 1, {
      onProgress: (p) => progressEvents.push(p),
      fetchText: async () => ({ number: 1, ayahs: [{ numberInSurah: 1, text: 'بسم الله' }] }),
      fetchTimings: async () => [{ ayah: 1, startTime: 0, endTime: 4 }]
    });

    expect(meta.key).toBe('mishary:1');
    expect(meta.size).toBe(8);
    expect(progressEvents).toContain(50);
    expect(progressEvents.at(-1)).toBe(100);
    expect(memoryTexts.get(1)?.ayahs).toHaveLength(1);
    expect(memoryTimings.get('mishary:1')).toHaveLength(1);
  });

  it('يرفض التحميل على بيانات الجوال لو allowCellular === false', async () => {
    Object.defineProperty(navigator, 'connection', {
      value: { type: 'cellular' },
      configurable: true
    });

    await expect(
      downloadSurah('mishary', 1, { allowCellular: false })
    ).rejects.toThrow('التحميل على بيانات الجوال مقفول في الإعدادات');
  });

  it('يلغي الـ Object URL القديم عند إنشاء رابط جديد لتجنب تسريب الذاكرة', async () => {
    memoryAudio.set('mishary:1', {
      key: 'mishary:1',
      reciterId: 'mishary',
      surahNumber: 1,
      blob: new Blob(['a'], { type: 'audio/mpeg' }),
      size: 1
    });
    memoryAudio.set('mishary:2', {
      key: 'mishary:2',
      reciterId: 'mishary',
      surahNumber: 2,
      blob: new Blob(['b'], { type: 'audio/mpeg' }),
      size: 1
    });

    const url1 = await getOfflineAudioUrl('mishary', 1);
    const url2 = await getOfflineAudioUrl('mishary', 2);

    expect(url1).toMatch(/^blob:/);
    expect(url2).toMatch(/^blob:/);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(url1);
  });
});

describe('useOfflineStore', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    memoryAudio.clear();
    memoryTexts.clear();
    memoryTimings.clear();
    useOfflineStore.setState({ downloaded: {}, activeDownloads: {}, hydrated: false });
    usePlayerStore.setState({ downloadOnCellular: true });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers(),
      blob: async () => new Blob(['audio-data'], { type: 'audio/mpeg' })
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('يضيف السورة إلى downloaded بعد اكتمال التحميل ويحذفها عبر removeDownload', async () => {
    await useOfflineStore.getState().downloadSurah('mishary', 112);

    expect(useOfflineStore.getState().isDownloaded('mishary', 112)).toBe(true);
    expect(useOfflineStore.getState().activeDownloads['mishary:112']).toBeUndefined();

    await useOfflineStore.getState().removeDownload('mishary', 112);
    expect(useOfflineStore.getState().isDownloaded('mishary', 112)).toBe(false);
  });

  it('يمسح كل التحميلات عبر clearAllDownloads', async () => {
    await useOfflineStore.getState().downloadSurah('mishary', 113);
    await useOfflineStore.getState().downloadSurah('mishary', 114);

    expect(Object.keys(useOfflineStore.getState().downloaded)).toHaveLength(2);

    await useOfflineStore.getState().clearAllDownloads();
    expect(Object.keys(useOfflineStore.getState().downloaded)).toHaveLength(0);
  });
});
