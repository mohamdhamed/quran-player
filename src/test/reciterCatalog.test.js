import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  slugToTitle,
  normalizeCatalogEntry,
  fetchReciterCatalog,
  groupCatalogByReciter,
  shortVariantLabel
} from '../services/reciterCatalogService';
import {
  RECITERS,
  registerDynamicReciter,
  clearDynamicReciters,
  getReciter,
  getTimingReadId,
  getAudioUrl,
  getQuickAccessReciters,
  hasReciter,
  hasSurahInReciter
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

  it('يبني قارئ ديناميكي جديد ويسجّله للاستخدام والتشغيل ويتحقق من السور الجزئية', () => {
    const entry = normalizeCatalogEntry({
      id: 102,
      name: 'ماهر المعيقلي',
      rewaya: 'حفص عن عاصم',
      folder_url: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/',
      soar_count: 2
    });

    expect(entry.id).toBe('mp3q-102');
    expect(entry.nameEn).toBe('Maher Muaiqly');
    expect(entry.isCurated).toBe(false);

    registerDynamicReciter({ ...entry, surahList: [1, 18] });

    expect(hasReciter('mp3q-102')).toBe(true);
    expect(getReciter('mp3q-102').name).toBe('ماهر المعيقلي');
    expect(getTimingReadId('mp3q-102')).toBe(102);
    expect(getAudioUrl('mp3q-102', 1)).toBe('https://cdn.mp3quran.net/audio/maher-muaiqly/r1/001.mp3');
    expect(hasSurahInReciter('mp3q-102', 18)).toBe(true);
    expect(hasSurahInReciter('mp3q-102', 2)).toBe(false);

    const quick = getQuickAccessReciters(['mp3q-102'], 'mp3q-102');
    expect(quick[0].id).toBe('mp3q-102');
    expect(quick).toHaveLength(Object.keys(RECITERS).length + 1);
  });

  it('يرفض العناصر ذات الروابط غير الآمنة أو البيانات الناقصة', () => {
    expect(normalizeCatalogEntry({ id: 1, name: 'x', folder_url: 'http://insecure/a/' })).toBeNull();
    expect(normalizeCatalogEntry({ id: 'bad', name: 'x', folder_url: 'https://cdn/a/' })).toBeNull();
    expect(normalizeCatalogEntry(null)).toBeNull();
  });

  it('يدمج وصف المصحف ويزيل التكرارات المطابقة ويستخدم الكاش المحلي', async () => {
    const mockFetch = vi.fn(async (url) => {
      if (String(url).includes('ayat_timing/reads')) {
        return {
          ok: true,
          json: async () => [
            {
              id: 39,
              name: 'صابر عبدالحكم',
              rewaya: 'حفص عن عاصم',
              folder_url: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r1/',
              soar_count: 114
            },
            {
              id: 322,
              name: 'صابر عبدالحكم',
              rewaya: 'حفص عن عاصم',
              folder_url: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r2/',
              soar_count: 114
            },
            {
              id: 325,
              name: 'صابر عبدالحكم',
              rewaya: 'حفص عن عاصم',
              folder_url: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r5/',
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
        };
      }
      return {
        ok: true,
        json: async () => ({
          reciters: [
            {
              name: 'صابر عبدالحكم',
              moshaf: [
                { id: 39, name: 'حفص عن عاصم - مرتل', surah_list: '1,2,3' },
                { id: 322, name: 'حفص عن عاصم - مرتل', surah_list: '1,2,3' },
                { id: 325, name: 'حفص عن عاصم - المصحف المجود', surah_list: '1,2,3' }
              ]
            }
          ]
        })
      };
    });
    vi.stubGlobal('fetch', mockFetch);

    const first = await fetchReciterCatalog();
    // 322 مطابق تماماً لـ 39 فيتم إزالته، يتبقى مشاري + صابر (مرتل) + صابر (مجود)
    expect(first.items).toHaveLength(3);
    expect(first.items[0].id).toBe('mishary'); // المختارون أولاً
    expect(mockFetch).toHaveBeenCalledTimes(2); // reads + reciters metadata

    const groups = groupCatalogByReciter(first.items);
    expect(groups).toHaveLength(2);
    const saberGroup = groups.find((g) => g.name === 'صابر عبدالحكم');
    expect(saberGroup.variants).toHaveLength(2);
    expect(shortVariantLabel(saberGroup.variants[1])).toContain('مجود');

    const second = await fetchReciterCatalog();
    expect(second.items).toHaveLength(3);
    expect(mockFetch).toHaveBeenCalledTimes(2); // من الكاش بدون أي طلبات جديدة
  });
});
