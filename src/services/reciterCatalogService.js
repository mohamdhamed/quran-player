/**
 * Reciter Catalog Service
 * يجلب فهرس كل التلاوات المدعومة بتوقيتات الآيات من mp3quran.net،
 * ويدمجها مع v3/reciters لإظهار اسم المصحف الدقيق (مرتل / مجود / معلم)
 * وقائمة السور المتاحة فعلياً، ويزيل التكرارات المطابقة.
 */

import { RECITERS, findCuratedIdByReadId } from './reciterRegistry';

const TIMING_READS_URL = 'https://www.mp3quran.net/api/v3/ayat_timing/reads';
const RECITERS_META_URL = 'https://www.mp3quran.net/api/v3/reciters?language=ar';
const CACHE_KEY = 'quran-player-reciter-catalog-v2';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g;

function normalizeArabicKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * تحويل اسم المجلد في الرابط لاسم إنجليزي مقروء
 * مثال: "https://cdn.mp3quran.net/audio/maher-muaiqly/r1/" -> "Maher Muaiqly"
 */
export function slugToTitle(folderUrl) {
  if (!folderUrl || typeof folderUrl !== 'string') return '';
  const match = folderUrl.match(/\/audio\/([^/]+)/i);
  if (!match) return '';
  return match[1]
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * تحليل قائمة أرقام السور القادمة من API (مثل "1,2,3,18")
 */
function parseSurahList(rawList) {
  if (Array.isArray(rawList)) {
    return rawList.map(Number).filter((n) => n >= 1 && n <= 114);
  }
  if (typeof rawList === 'string' && rawList.trim()) {
    return rawList
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => n >= 1 && n <= 114);
  }
  return null;
}

/**
 * تبسيط اسم المصحف للعرض كوسم أنيق داخل بطاقة القارئ
 */
export function shortVariantLabel(entry) {
  const moshaf = String(entry?.moshafName || entry?.rewaya || 'حفص عن عاصم').trim();
  const rewaya = String(entry?.rewaya || '').trim();
  const cleaned = moshaf.replace(/\s+/g, ' ');
  if (cleaned && cleaned !== rewaya) {
    return cleaned
      .replace(/^حفص عن عاصم\s*-\s*/u, 'حفص • ')
      .replace(/\s*-\s*مرتل$/u, ' • مرتل')
      .replace(/\s*-\s*المصحف المجود$/u, ' • مجود')
      .replace(/\s*-\s*المصحف المعلم$/u, ' • معلم');
  }
  return rewaya || 'حفص عن عاصم';
}

/**
 * تحويل عنصر API خام إلى صيغة موحّدة متوافقة مع reciterRegistry
 */
export function normalizeCatalogEntry(raw, metaMap = null) {
  if (!raw || typeof raw.id !== 'number' || !raw.folder_url || !raw.name) {
    return null;
  }

  const audioFolder = String(raw.folder_url).replace(/\/$/, '');
  if (!audioFolder.startsWith('https://')) return null;

  const curatedId = findCuratedIdByReadId(raw.id);
  const curated = curatedId ? RECITERS[curatedId] : null;
  const meta = metaMap?.get(raw.id) || null;

  const rewaya = String(raw.rewaya || curated?.rewaya || 'حفص عن عاصم')
    .replace(/\s+/g, ' ')
    .trim();
  const moshafName = String(meta?.moshafName || `${rewaya}${curated ? ' - مرتل' : ''}`)
    .replace(/\s+/g, ' ')
    .trim();
  const surahList = meta?.surahList || null;
  const soarCount = Number(raw.soar_count) || (surahList ? surahList.length : 114);

  return {
    id: curatedId || `mp3q-${raw.id}`,
    name: curated ? curated.name : String(raw.name).replace(/\s+/g, ' ').trim(),
    nameEn: curated ? curated.nameEn : slugToTitle(audioFolder) || String(raw.name).trim(),
    rewaya,
    moshafName,
    audioFolder: curated ? curated.audioFolder : audioFolder,
    timingReadId: raw.id,
    soarCount,
    surahList,
    isCurated: Boolean(curatedId)
  };
}

/**
 * قراءة الفهرس المخزّن محلياً (إن وُجد وكان صالحاً)
 */
export function getCachedReciterCatalog({ allowExpired = false } = {}) {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items)) return null;
    const isExpired = !parsed.updatedAt || Date.now() - parsed.updatedAt > CACHE_TTL_MS;
    if (isExpired && !allowExpired) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveCachedCatalog(items) {
  const payload = { updatedAt: Date.now(), items };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    }
  } catch {
    // التخزين غير متاح أو ممتلئ
  }
  return payload;
}

/**
 * بناء خريطة moshaf.id -> { moshafName, surahList } من API القراء الكامل
 */
function buildMetaMap(recitersPayload) {
  const map = new Map();
  const list = recitersPayload?.reciters;
  if (!Array.isArray(list)) return map;

  for (const reciter of list) {
    if (!Array.isArray(reciter?.moshaf)) continue;
    for (const moshaf of reciter.moshaf) {
      if (typeof moshaf?.id !== 'number') continue;
      map.set(moshaf.id, {
        moshafName: String(moshaf.name || '').replace(/\s+/g, ' ').trim(),
        surahList: parseSurahList(moshaf.surah_list)
      });
    }
  }
  return map;
}

/**
 * تجميع التلاوات تحت قارئ واحد مع تلاواته (مرتل / مجود / معلم / روايات)
 */
export function groupCatalogByReciter(items = []) {
  const groups = new Map();

  for (const item of items) {
    const key = normalizeArabicKey(item.name);
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        name: item.name,
        nameEn: item.nameEn,
        isCurated: Boolean(item.isCurated),
        variants: []
      });
    }
    const group = groups.get(key);
    if (item.isCurated) {
      group.isCurated = true;
      group.name = item.name;
      group.nameEn = item.nameEn;
    }
    group.variants.push(item);
  }

  const result = [];
  for (const group of groups.values()) {
    group.variants.sort((a, b) => {
      if (Boolean(a.isCurated) !== Boolean(b.isCurated)) return a.isCurated ? -1 : 1;
      const aFull = (a.soarCount || 0) >= 114;
      const bFull = (b.soarCount || 0) >= 114;
      if (aFull !== bFull) return aFull ? -1 : 1;
      return (b.soarCount || 0) - (a.soarCount || 0);
    });
    group.primary = group.variants[0];
    result.push(group);
  }

  result.sort((a, b) => {
    if (a.isCurated !== b.isCurated) return a.isCurated ? -1 : 1;
    return a.name.localeCompare(b.name, 'ar');
  });

  return result;
}

/**
 * جلب فهرس القراء الكامل مع كاش محلي 7 أيام وإزالة التكرارات المطابقة
 */
export async function fetchReciterCatalog({ forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const cached = getCachedReciterCatalog();
    if (cached && cached.items.length > 0) {
      return cached;
    }
  }

  const [readsRes, metaRes] = await Promise.allSettled([
    fetch(TIMING_READS_URL),
    fetch(RECITERS_META_URL)
  ]);

  if (readsRes.status !== 'fulfilled' || !readsRes.value.ok) {
    const status = readsRes.status === 'fulfilled' ? readsRes.value.status : 'NETWORK';
    throw new Error(`HTTP ${status}`);
  }

  const rawList = await readsRes.value.json();
  if (!Array.isArray(rawList)) {
    throw new Error('استجابة غير صالحة من خادم القراء');
  }

  let metaMap = null;
  if (metaRes.status === 'fulfilled' && metaRes.value.ok) {
    try {
      metaMap = buildMetaMap(await metaRes.value.json());
    } catch {
      metaMap = null;
    }
  }

  const seenIds = new Set();
  const seenSignatures = new Set();
  const normalized = [];

  // نرتب المختارين أولاً حتى يبقوا عند إزالة أي تكرار مطابق
  const orderedRaw = [...rawList].sort((a, b) => {
    const aCurated = Boolean(findCuratedIdByReadId(a?.id));
    const bCurated = Boolean(findCuratedIdByReadId(b?.id));
    if (aCurated !== bCurated) return aCurated ? -1 : 1;
    return 0;
  });

  for (const item of orderedRaw) {
    const entry = normalizeCatalogEntry(item, metaMap);
    if (!entry || seenIds.has(entry.id)) continue;

    // إزالة التكرارات المطابقة تماماً (نفس القارئ + نفس وصف المصحف + نفس عدد السور)
    const sig = [
      normalizeArabicKey(entry.name),
      normalizeArabicKey(entry.moshafName || entry.rewaya),
      entry.soarCount
    ].join('|');
    if (seenSignatures.has(sig) && !entry.isCurated) continue;

    seenIds.add(entry.id);
    seenSignatures.add(sig);
    normalized.push(entry);
  }

  // ترتيب: المختارون أولاً ثم الباقي أبجدياً
  normalized.sort((a, b) => {
    if (a.isCurated !== b.isCurated) return a.isCurated ? -1 : 1;
    return a.name.localeCompare(b.name, 'ar');
  });

  return saveCachedCatalog(normalized);
}
