/**
 * Reciter Registry - المصدر الوحيد لبيانات القراء
 *
 * كان الجدول ده متكرر في 3 ملفات بقيم مختلفة، والنتيجة كانت توقيتات
 * قارئ بتتعرض على تلاوة قارئ تاني.
 *
 * ═══════════════════════════════════════════════════════════════
 * قاعدة مهمة: timingReadId لازم يكون الـ read اللي folder_url بتاعه
 * هو نفس audioFolder تحت بالظبط.
 *
 * التوقيتات مربوطة بتسجيل صوتي معيّن، مش بالقارئ. لو أخدنا توقيتات
 * من تسجيل تاني - حتى لنفس الشيخ - التظليل هيبقى مزحلق.
 *
 * للتأكد من أي قيمة:
 *   curl -sL "https://www.mp3quran.net/api/v3/ayat_timing/reads"
 * ودوّر على الـ read اللي folder_url بتاعه = audioFolder
 * ═══════════════════════════════════════════════════════════════
 */

export const RECITERS = {
  mishary: {
    name: 'مشاري راشد العفاسي',
    nameEn: 'Mishari Rashid Alafasy',
    audioFolder: 'https://server8.mp3quran.net/afs',
    timingReadId: 123,
    rewaya: 'حفص عن عاصم'
  },
  abdulbasit: {
    name: 'عبد الباسط عبد الصمد',
    nameEn: 'Abdul Basit Abdul Samad',
    audioFolder: 'https://server7.mp3quran.net/basit',
    timingReadId: 53,
    rewaya: 'حفص عن عاصم'
  },
  husary: {
    name: 'محمود خليل الحصري',
    nameEn: 'Mahmoud Khalil Al-Hussary',
    audioFolder: 'https://server13.mp3quran.net/husr',
    timingReadId: 118,
    rewaya: 'حفص عن عاصم'
  },
  minshawi: {
    name: 'محمد صديق المنشاوي',
    nameEn: 'Mohamed Siddiq Al-Minshawi',
    audioFolder: 'https://server10.mp3quran.net/minsh',
    timingReadId: 112,
    rewaya: 'حفص عن عاصم'
  },
  sudais: {
    name: 'عبد الرحمن السديس',
    nameEn: 'Abdul Rahman Al-Sudais',
    audioFolder: 'https://server11.mp3quran.net/sds',
    timingReadId: 54,
    rewaya: 'حفص عن عاصم'
  },
  shuraim: {
    name: 'سعود الشريم',
    nameEn: 'Saud Al-Shuraim',
    audioFolder: 'https://server7.mp3quran.net/shur',
    timingReadId: 31,
    rewaya: 'حفص عن عاصم'
  },
  ghamadi: {
    name: 'سعد الغامدي',
    nameEn: 'Saad Al-Ghamdi',
    audioFolder: 'https://server7.mp3quran.net/s_gmd',
    timingReadId: 30,
    rewaya: 'حفص عن عاصم'
  },
  ajmi: {
    name: 'أحمد بن علي العجمي',
    nameEn: 'Ahmed Al-Ajmi',
    audioFolder: 'https://server10.mp3quran.net/ajm',
    timingReadId: 5,
    rewaya: 'حفص عن عاصم'
  },
  shatri: {
    name: 'أبو بكر الشاطري',
    nameEn: 'Abu Bakr Al-Shatri',
    audioFolder: 'https://server11.mp3quran.net/shatri',
    timingReadId: 4,
    rewaya: 'حفص عن عاصم'
  },
  dosari: {
    name: 'ياسر الدوسري',
    nameEn: 'Yasser Al-Dosari',
    audioFolder: 'https://server11.mp3quran.net/yasser',
    timingReadId: 92,
    rewaya: 'حفص عن عاصم'
  }
};

/** القارئ الافتراضي لو المعرّف مش معروف */
export const DEFAULT_RECITER_ID = 'mishary';

const DYNAMIC_STORAGE_KEY = 'quran-player-dynamic-reciters';
const dynamicReciters = new Map();

function persistDynamicReciters() {
  try {
    if (typeof localStorage === 'undefined') return;
    const list = Array.from(dynamicReciters.entries()).map(([id, data]) => ({ id, ...data }));
    localStorage.setItem(DYNAMIC_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // التخزين غير متاح أو ممتلئ
  }
}

/**
 * استرجاع القراء المضافين ديناميكياً من localStorage (يُستدعى عند فتح التطبيق)
 */
export function hydrateDynamicReciters() {
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(DYNAMIC_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    for (const item of parsed) {
      if (item?.id && item.audioFolder && typeof item.timingReadId === 'number') {
        if (!(item.id in RECITERS)) {
          dynamicReciters.set(item.id, {
            name: item.name,
            nameEn: item.nameEn || item.name,
            audioFolder: item.audioFolder,
            timingReadId: item.timingReadId,
            rewaya: item.rewaya || 'حفص عن عاصم',
            moshafName: item.moshafName || item.rewaya || 'حفص عن عاصم',
            soarCount: Number(item.soarCount) || 114,
            surahList: Array.isArray(item.surahList) ? item.surahList : null
          });
        }
      }
    }
  } catch {
    // تجاهل بيانات تالفة
  }
}

/**
 * تسجيل قارئ ديناميكي واحد (مثلاً عند اختياره من مكتبة كل القراء)
 */
export function registerDynamicReciter(reciter) {
  if (!reciter?.id || !reciter.audioFolder || typeof reciter.timingReadId !== 'number') return;
  if (reciter.id in RECITERS) return;
  dynamicReciters.set(reciter.id, {
    name: reciter.name,
    nameEn: reciter.nameEn || reciter.name,
    audioFolder: reciter.audioFolder,
    timingReadId: reciter.timingReadId,
    rewaya: reciter.rewaya || 'حفص عن عاصم',
    moshafName: reciter.moshafName || reciter.rewaya || 'حفص عن عاصم',
    soarCount: Number(reciter.soarCount) || 114,
    surahList: Array.isArray(reciter.surahList) ? reciter.surahList : null
  });
  persistDynamicReciters();
}

/**
 * مسح القراء الديناميكيين (للاختبارات فقط)
 */
export function clearDynamicReciters() {
  dynamicReciters.clear();
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(DYNAMIC_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

/**
 * هل المعرّف موجود ضمن المختارين أو الديناميكيين؟
 */
export function hasReciter(reciterId) {
  return reciterId in RECITERS || dynamicReciters.has(reciterId);
}

/**
 * هل السورة متاحة في تلاوة القارئ (في حال كانت تلاوة جزئية أقل من 114 سورة)؟
 */
export function hasSurahInReciter(reciterId, surahNumber) {
  const reciter = getReciter(reciterId);
  if (Array.isArray(reciter?.surahList) && reciter.surahList.length > 0) {
    return reciter.surahList.includes(Number(surahNumber));
  }
  return true;
}

/**
 * البحث عن معرّف قارئ مختار حسب timingReadId لمنع التكرار
 */
export function findCuratedIdByReadId(readId) {
  const entry = Object.entries(RECITERS).find(([, data]) => data.timingReadId === readId);
  return entry ? entry[0] : null;
}

/**
 * @param {string} reciterId
 * @returns {Object} بيانات القارئ (أو الافتراضي لو مش موجود)
 */
export function getReciter(reciterId) {
  if (reciterId in RECITERS) return RECITERS[reciterId];
  if (dynamicReciters.has(reciterId)) return dynamicReciters.get(reciterId);
  return RECITERS[DEFAULT_RECITER_ID];
}

/**
 * رقم الـ read بتاع التوقيتات
 * @param {string} reciterId
 * @returns {number}
 */
export function getTimingReadId(reciterId) {
  return getReciter(reciterId).timingReadId;
}

/**
 * رابط ملف السورة الصوتي
 * @param {string} reciterId
 * @param {number} surahNumber - 1..114
 * @returns {string}
 */
export function getAudioUrl(reciterId, surahNumber) {
  const folder = getReciter(reciterId).audioFolder.replace(/\/$/, '');
  return `${folder}/${String(surahNumber).padStart(3, '0')}.mp3`;
}

/** كل القراء المختارين كمصفوفة، كل واحد معاه id */
export function getAllReciters() {
  return Object.entries(RECITERS).map(([id, data]) => ({
    id,
    ...data,
    moshafName: data.moshafName || `${data.rewaya} - مرتل`,
    soarCount: 114,
    isCurated: true
  }));
}

/** قائمة القراء الظاهرة في الشريط السريع (المختارون + أي قراء مثبّتين أو ديناميكي نشط) */
export function getQuickAccessReciters(pinnedIds = [], activeReciterId = null) {
  const seen = new Set();
  const list = [];

  const pushIfValid = (id) => {
    if (!id || seen.has(id) || !hasReciter(id)) return;
    seen.add(id);
    list.push({ id, ...getReciter(id), isCurated: id in RECITERS });
  };

  // القارئ النشط لو كان خارج الـ 10 المختارين يظهر أولاً عشان يبقى واضح
  if (activeReciterId && !(activeReciterId in RECITERS)) {
    pushIfValid(activeReciterId);
  }
  for (const id of pinnedIds) {
    pushIfValid(id);
  }
  for (const id of Object.keys(RECITERS)) {
    pushIfValid(id);
  }

  return list;
}

// استرجاع فوري ومتزامن عند تحميل الموديول حتى لا يظهر القارئ الافتراضي لحظياً ثم يتغير
hydrateDynamicReciters();
