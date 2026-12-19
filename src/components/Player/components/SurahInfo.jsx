import { memo } from 'react';
import { Heart } from 'lucide-react';
import PropTypes from 'prop-types';
import WaveAnimation from '../../UI/WaveAnimation';
import { useTranslation } from '../../../i18n';

/**
 * مكون معلومات السورة الحالية (نسخة الديسكتوب في شريط المشغل)
 */
function SurahInfo({
    currentSurah,
    isPlaying = false,
    isFavorite = false,
    onToggleFavorite,
    onExpand
}) {
  const { t, tVerses } = useTranslation();
  if (!currentSurah) return null;

  return (
    <div className="flex items-center gap-3 min-w-0">
      {/* Thumbnail */}
      <button
        type="button"
        onClick={onExpand}
        aria-label={`عرض تفاصيل سورة ${currentSurah.name}`}
        className="relative flex-shrink-0 group"
      >
        <div className="w-14 h-14 bg-gradient-to-br from-accent/25 via-accent/10 to-surface-overlay rounded-xl flex flex-col items-center justify-center border border-accent/30 transition-all duration-200 group-hover:border-accent/60 p-1">
          <span className="text-sm font-arabic text-accent font-bold text-center leading-tight">
            {currentSurah.name}
          </span>
          {isPlaying && (
            <div className="mt-1" aria-hidden="true">
              <WaveAnimation size="sm" />
            </div>
          )}
        </div>
      </button>

      {/* Surah Details - Clickable to Expand */}
      <button
        type="button"
        data-surah-name-button
        onClick={onExpand}
        className="min-w-0 flex-1 text-right group/expand"
      >
        <div className="flex items-center gap-2 mb-0.5">
          <p className="text-content font-bold arabic-text text-base truncate transition-colors group-hover/expand:text-accent">
            {currentSurah.name}
          </p>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold flex-shrink-0 ${
              currentSurah.revelationType === 'Meccan'
                ? 'bg-meccan/15 text-meccan border border-meccan/30'
                : 'bg-medinan/15 text-medinan border border-medinan/30'
            }`}
          >
            {t(currentSurah.revelationType === 'Meccan' ? 'مكية' : 'مدنية')}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-content-secondary truncate">
          <span className="truncate">{currentSurah.nameEn}</span>
          <span>•</span>
          <span className="flex-shrink-0">{tVerses(currentSurah.verses)}</span>
        </div>
      </button>

      {/* Favorite Button */}
      <button
        type="button"
        onClick={() => onToggleFavorite(currentSurah)}
        className="p-2 hover:bg-surface-overlay rounded-xl transition-colors flex-shrink-0"
        title={isFavorite ? t('إزالة من المفضلة') : t('إضافة للمفضلة')}
        aria-label={isFavorite ? t('إزالة من المفضلة') : t('إضافة للمفضلة')}
      >
        <Heart
          size={19}
          fill={isFavorite ? 'currentColor' : 'none'}
          className={`transition-colors ${
            isFavorite
              ? 'text-accent'
              : 'text-content-secondary hover:text-accent'
          }`}
        />
      </button>
    </div>
  );
}

SurahInfo.propTypes = {
  currentSurah: PropTypes.shape({
    name: PropTypes.string,
    nameEn: PropTypes.string,
    number: PropTypes.number,
    verses: PropTypes.number,
    revelationType: PropTypes.string
  }),
  isPlaying: PropTypes.bool,
  isFavorite: PropTypes.bool,
  onToggleFavorite: PropTypes.func.isRequired,
  onExpand: PropTypes.func.isRequired
};

export default memo(SurahInfo);
