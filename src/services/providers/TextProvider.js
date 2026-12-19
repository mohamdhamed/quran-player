/**
 * Text Provider
 * 
 * مسؤول عن جلب النصوص القرآنية من AlQuran.cloud API
 */

import errorHandler from '../../utils/errorHandler';
import { ApiError, ErrorCodes } from '../../utils/ApiError';

const API_BASE = 'https://api.alquran.cloud/v1';

export class TextProvider {
    constructor() {
        this._surahInfoCache = new Map();
    }

    /**
     * الحصول على نص السورة
     * @param {number} surahNumber - رقم السورة (1-114)
     * @returns {Promise<Object>} بيانات السورة مع الآيات
     */
    async getSurahText(surahNumber) {
        try {
            const response = await fetch(
                `${API_BASE}/surah/${surahNumber}/quran-simple`
            );
            const data = await response.json();

            if (data.code === 200) {
                return data.data;
            }

            return null;
        } catch (error) {
            errorHandler.handle(
                new ApiError(error.message, ErrorCodes.TEXT_LOAD_ERROR, error, { surahNumber })
            );
            return null;
        }
    }

    /**
     * الحصول على معلومات السورة
     * @param {number} surahNumber - رقم السورة (1-114)
     * @returns {Promise<Object>} معلومات السورة
     */
    async getSurahInfo(surahNumber) {
        // تحقق من الـ cache
        if (this._surahInfoCache.has(surahNumber)) {
            return this._surahInfoCache.get(surahNumber);
        }

        try {
            const response = await fetch(
                `${API_BASE}/surah/${surahNumber}/quran-simple`
            );
            const data = await response.json();

            if (data.code === 200) {
                const info = {
                    number: data.data.number,
                    name: data.data.name,
                    englishName: data.data.englishName,
                    englishNameTranslation: data.data.englishNameTranslation,
                    numberOfAyahs: data.data.numberOfAyahs,
                    revelationType: data.data.revelationType
                };

                this._surahInfoCache.set(surahNumber, info);
                return info;
            }

            return null;
        } catch (error) {
            console.error('Error fetching surah info:', error);
            return null;
        }
    }

    /**
     * مسح الـ cache
     */
    clearCache() {
        this._surahInfoCache.clear();
    }

    /**
     * معلومات الـ cache
     */
    getCacheInfo() {
        return {
            surahInfo: this._surahInfoCache.size
        };
    }
}

export default TextProvider;
