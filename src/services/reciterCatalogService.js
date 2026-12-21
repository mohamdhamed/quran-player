/**
 * Reciter Catalog Service
 * يجلب فهرس كل القراء المدعومين بتوقيتات الآيات من mp3quran.net (277+ تلاوة)
 * ويحفظه محلياً لمدة 7 أيام لتسريع الفتح والعمل أوفلاين.
 */

import { RECITERS, findCuratedIdByReadId } from './reciterRegistry';

const CATALOG_URL = 'https://www.mp3quran.net/api/v3/ayat_timing/reads';
const CACHE_KEY = 'quran-player-reciter-catalog-v1';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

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
 * تحويل عنصر API خام إلى صيغة موحّدة متوافقة مع reciterRegistry
 */
export function normalizeCatalogEntry(raw) {
  if (!raw || typeof raw.id !== 'number' || !raw.folder_url || !raw.name) {
    return null;
  }

  const audioFolder = String(raw.folder_url).replace(/\/$/, '');
  if (!audioFolder.startsWith('https://')) return null;

  const curatedId = findCuratedIdByReadId(raw.id);
  const curated = curatedId ? RECITERS[curatedId] : null;

  return {
    id: curatedId || `mp3q-${raw.id}`,
    name: curated ? curated.name : String(raw.name).trim(),
    nameEn: curated ? curated.nameEn : slugToTitle(audioFolder) || String(raw.name).trim(),
    rewaya: String(raw.rewaya || 'حفص عن عاصم').trim(),
    audioFolder: curated ? curated.audioFolder : audioFolder,
    timingReadId: raw.id,
    soarCount: Number(raw.soar_count) || 114,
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
 * جلب فهرس القراء الكامل مع كاش محلي 7 أيام
 */
export async function fetchReciterCatalog({ forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const cached = getCachedReciterCatalog();
    if (cached && cached.items.length > 0) {
      return cached;
    }
  }

  const response = await fetch(CATALOG_URL);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const rawList = await response.json();
  if (!Array.isArray(rawList)) {
    throw new Error('استجابة غير صالحة من خادم القراء');
  }

  const seenIds = new Set();
  const normalized = [];
  for (const item of rawList) {
    const entry = normalizeCatalogEntry(item);
    if (!entry || seenIds.has(entry.id)) continue;
    seenIds.add(entry.id);
    normalized.push(entry);
  }

  // ترتيب: المختارون أولاً ثم الباقي أبجدياً
  normalized.sort((a, b) => {
    if (a.isCurated !== b.isCurated) return a.isCurated ? -1 : 1;
    return a.name.localeCompare(b.name, 'ar');
  });

  return saveCachedCatalog(normalized);
}
