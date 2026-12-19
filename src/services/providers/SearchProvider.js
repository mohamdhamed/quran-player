/**
 * Search Provider
 * 
 * مسؤول عن البحث في القرآن الكريم
 * يدعم البحث النصي والبحث الدلالي
 */

import errorHandler from '../../utils/errorHandler';
import { ApiError, ErrorCodes } from '../../utils/ApiError';

const ALQURAN_API = 'https://api.alquran.cloud/v1';

// Cache للفهرس المطبّع للقرآن الكامل (يتبني مرة واحدة بس)
let indexedQuranCache = null;

export class SearchProvider {
    constructor() {
        this._searchCache = new Map();
    }

    /**
     * البحث في القرآن
     * @param {string} query - نص البحث
     * @param {string} language - لغة البحث (ar, en)
     * @returns {Promise<Array>} نتائج البحث
     */
    async search(query, language = 'ar') {
        try {
            const searchTerm = query.trim();
            if (!searchTerm) return [];

            // تحقق من الـ cache
            const cacheKey = `${searchTerm}-${language}`;
            if (this._searchCache.has(cacheKey)) {
                return this._searchCache.get(cacheKey);
            }

            // تحميل وبناء الفهرس المطبّع مرة واحدة
            if (!indexedQuranCache) {
                await this._loadFullQuran();
            }

            const normalizedSearch = this._normalizeText(searchTerm);
            if (!normalizedSearch) return [];

            const results = [];
            for (let i = 0; i < indexedQuranCache.length; i++) {
                const entry = indexedQuranCache[i];
                if (entry.normalized.includes(normalizedSearch)) {
                    results.push({
                        surahNumber: entry.surahNumber,
                        surahName: entry.surahName,
                        surahNameEn: entry.surahNameEn,
                        ayahNumber: entry.ayahNumber,
                        ayahText: entry.ayahText,
                        fullAyahNumber: entry.fullAyahNumber,
                        revelationType: entry.revelationType
                    });
                    if (results.length >= 50) break;
                }
            }

            this._searchCache.set(cacheKey, results);
            return results;
        } catch (error) {
            errorHandler.handle(
                new ApiError(error.message, ErrorCodes.SEARCH_ERROR, error, { query })
            );
            throw error;
        }
    }

    /**
     * مسح الـ cache
     */
    clearCache() {
        this._searchCache.clear();
    }

    /**
     * معلومات الـ cache
     */
    getCacheInfo() {
        return {
            searches: this._searchCache.size,
            fullQuranLoaded: indexedQuranCache !== null
        };
    }

    // ═══════════════════════════════════════════════════════════════
    // Private Methods
    // ═══════════════════════════════════════════════════════════════

    /**
     * تحميل القرآن الإملائي وبناء فهرس مطبّع مرة واحدة
     * استخدام quran-simple-clean بيحل مشاكل الرسم العثماني (زي الصلاة vs الصلوة)
     * @private
     */
    async _loadFullQuran() {
        try {
            const response = await fetch(`${ALQURAN_API}/quran/quran-simple-clean`);
            const data = await response.json();

            if (data.code === 200) {
                const indexed = [];
                for (const surah of data.data.surahs) {
                    if (!surah.ayahs || surah.ayahs.length === 0) continue;
                    for (const ayah of surah.ayahs) {
                        indexed.push({
                            surahNumber: surah.number,
                            surahName: surah.name,
                            surahNameEn: surah.englishName,
                            ayahNumber: ayah.numberInSurah,
                            ayahText: ayah.text,
                            fullAyahNumber: ayah.number,
                            revelationType: surah.revelationType,
                            normalized: this._normalizeText(ayah.text)
                        });
                    }
                }
                indexedQuranCache = indexed;
            } else {
                throw new Error('Failed to load Quran');
            }
        } catch (error) {
            console.error('Error loading full Quran:', error);
            throw error;
        }
    }

    /**
     * تنظيف النص العربي للبحث
     * @private
     */
    _normalizeText(text) {
        return text
            .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // إزالة التشكيل والألف الخنجرية والتطويل
            .replace(/[ًٌٍَُِّْ]/g, '')
            .replace(/ٱ/g, 'ا') // ألف الوصل
            .replace(/أ|إ|آ/g, 'ا') // توحيد الألف
            .replace(/ى/g, 'ي') // توحيد الألف المقصورة
            .replace(/ة/g, 'ه') // توحيد التاء المربوطة
            .replace(/\uFEFF/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }
}

export default SearchProvider;
