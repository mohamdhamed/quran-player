import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  slugToTitle,
  normalizeCatalogEntry,
  fetchReciterCatalog
} from '../services/reciterCatalogService';
import {
  RECITERS,
  registerDynamicReciter,
  clearDynamicReciters,
  getReciter,
  getTimingReadId,
  getAudioUrl,
  getQuickAccessReciters,
  hasReciter
} from '../services/reciterRegistry';

describe('reciterCatalogService & dynamic reciters', () => {
  beforeEach(() => {
    const store = new Map();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
        clear: () => store.clear()
      }
    });
    clearDynamicReciters();
    vi.restoreAllMocks();
  });

  it('يحوّل رابط المجلد لاسم إنجليزي مقروء', () => {
    expect(slugToTitle('https://cdn.mp3quran.net/audio/maher-muaiqly/r1/')).toBe('Maher Muaiqly');
    expect(slugToTitle('https://cdn.mp3quran.net/audio/nasser-qatami/r1/')).toBe('Nasser Qatami');
    expect(slugToTitle('')).toBe('');
  });

  it('يوحّد القارئ المختار بنفس معرّفه لمنع التكرار', () => {
    const entry = normalizeCatalogEntry({
      id: 123,
      name: 'مشاري العفاسي',
      rewaya: 'حفص عن عاصم',
      folder_url: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/',
      soar_count: 114
    });

    expect(entry.id).toBe('mishary');
    expect(entry.isCurated).toBe(true);
    expect(entry.timingReadId).toBe(123);
  });

  it('يبني قارئ ديناميكي جديد ويسجّله للاستخدام والتشغيل', () => {
    const entry = normalizeCatalogEntry({
      id: 102,
      name: 'ماهر المعيقلي',
      rewaya: 'حفص عن عاصم',
      folder_url: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/',
      soar_count: 114
    });

    expect(entry.id).toBe('mp3q-102');
    expect(entry.nameEn).toBe('Maher Muaiqly');
    expect(entry.isCurated).toBe(false);

    registerDynamicReciter(entry);

    expect(hasReciter('mp3q-102')).toBe(true);
    expect(getReciter('mp3q-102').name).toBe('ماهر المعيقلي');
    expect(getTimingReadId('mp3q-102')).toBe(102);
    expect(getAudioUrl('mp3q-102', 1)).toBe('https://cdn.mp3quran.net/audio/maher-muaiqly/r1/001.mp3');

    const quick = getQuickAccessReciters(['mp3q-102'], 'mp3q-102');
    expect(quick[0].id).toBe('mp3q-102');
    expect(quick).toHaveLength(Object.keys(RECITERS).length + 1);
  });

  it('يرفض العناصر ذات الروابط غير الآمنة أو البيانات الناقصة', () => {
    expect(normalizeCatalogEntry({ id: 1, name: 'x', folder_url: 'http://insecure/a/' })).toBeNull();
    expect(normalizeCatalogEntry({ id: 'bad', name: 'x', folder_url: 'https://cdn/a/' })).toBeNull();
    expect(normalizeCatalogEntry(null)).toBeNull();
  });

  it('يجلب الفهرس ويستخدم الكاش المحلي في الاستدعاء الثاني', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 102,
          name: 'ماهر المعيقلي',
          rewaya: 'حفص عن عاصم',
          folder_url: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/',
          soar_count: 114
        },
        {
          id: 123,
          name: 'مشاري العفاسي',
          rewaya: 'حفص عن عاصم',
          folder_url: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/',
          soar_count: 114
        }
      ]
    });
    vi.stubGlobal('fetch', mockFetch);

    const first = await fetchReciterCatalog();
    expect(first.items).toHaveLength(2);
    expect(first.items[0].id).toBe('mishary'); // المختارون أولاً
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const second = await fetchReciterCatalog();
    expect(second.items).toHaveLength(2);
    expect(mockFetch).toHaveBeenCalledTimes(1); // من الكاش بدون طلب جديد
  });
});
