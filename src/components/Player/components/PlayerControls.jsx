import { memo, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Repeat, Repeat1 } from 'lucide-react';
import PropTypes from 'prop-types';
import { useTranslation } from '../../../i18n';

/**
 * مكون أزرار التحكم بالمشغل
 * يشمل: Play/Pause, Next, Previous, Repeat
 */
function PlayerControls({
    isPlaying = false,
    repeatMode = 'none',
    onTogglePlay,
    onNextSurah,
    onPreviousSurah,
    onCycleRepeatMode,
    size = 'normal', // 'normal' | 'compact'
    children // للمكونات الإضافية مثل ReciterSelector
}) {
  const { t } = useTranslation();

    /**
     * الحصول على أيقونة التكرار المناسبة
     */
    const getRepeatIcon = useCallback(() => {
        const iconSize = size === 'compact' ? 16 : 18;
        if (repeatMode === 'one') {
            return <Repeat1 size={iconSize} className="text-spotify-green" />;
        }
        if (repeatMode === 'all') {
            return <Repeat size={iconSize} className="text-spotify-green" />;
        }
        return <Repeat size={iconSize} className="text-gray-400" />;
    }, [repeatMode, size]);

    /**
     * الحصول على عنوان زر التكرار
     */
    const getRepeatTitle = () => {
        if (repeatMode === 'one') return 'تكرار واحد';
        if (repeatMode === 'all') return 'تكرار الكل';
        return 'بدون تكرار';
    };

    if (size === 'mini') {
        return (
            <div className="flex items-center gap-1">
                <button
                    type="button"
                    onClick={onTogglePlay}
                    className="w-10 h-10 bg-accent text-on-accent hover:bg-accent-hover active:scale-95 rounded-full flex items-center justify-center transition-all shadow-md"
                    title={isPlaying ? t('إيقاف') : t('تشغيل')}
                    aria-label={isPlaying ? t('إيقاف مؤقت') : t('تشغيل')}
                >
                    {isPlaying ? (
                        <Pause size={18} fill="currentColor" />
                    ) : (
                        <Play size={18} className="mr-0.5" fill="currentColor" />
                    )}
                </button>
                <button
                    type="button"
                    onClick={onNextSurah}
                    className="p-2 hover:bg-surface-overlay rounded-lg transition-colors text-content-secondary hover:text-content"
                    title={t('التالي')}
                    aria-label={t('السورة التالية')}
                >
                    <SkipForward size={18} />
                </button>
            </div>
        );
    }

    const buttonPadding = size === 'compact' ? 'p-1.5' : 'p-2';
    const playButtonSize = size === 'compact' ? 'w-11 h-11' : 'w-12 h-12';
    const navIconSize = size === 'compact' ? 19 : 21;
    const playIconSize = size === 'compact' ? 19 : 22;
    const navButtonPadding = size === 'compact' ? 'p-1.5' : 'p-2.5';

    return (
        <div className="flex items-center gap-2 md:gap-3 justify-center">
            {/* Repeat Button */}
            <button
                type="button"
                onClick={onCycleRepeatMode}
                className={`${buttonPadding} hover:bg-surface-overlay rounded-xl transition-colors`}
                title={getRepeatTitle()}
                aria-label={getRepeatTitle()}
            >
                {getRepeatIcon()}
            </button>

            {/* Previous Button */}
            <button
                type="button"
                onClick={onPreviousSurah}
                className={`${navButtonPadding} hover:bg-surface-overlay rounded-xl transition-colors group`}
                title={t('السابق')}
                aria-label={t('السورة السابقة')}
            >
                <SkipBack size={navIconSize} className="text-content-secondary group-hover:text-content transition-colors" />
            </button>

            {/* Play/Pause Button */}
            <button
                type="button"
                onClick={onTogglePlay}
                className={`${playButtonSize} bg-accent text-on-accent hover:bg-accent-hover hover:scale-105 active:scale-95 rounded-full flex items-center justify-center transition-all duration-200 shadow-lg`}
                title={isPlaying ? t('إيقاف') : t('تشغيل')}
                aria-label={isPlaying ? t('إيقاف مؤقت') : t('تشغيل')}
            >
                {isPlaying ? (
                    <Pause size={playIconSize} fill="currentColor" />
                ) : (
                    <Play size={playIconSize} className="mr-0.5" fill="currentColor" />
                )}
            </button>

            {/* Next Button */}
            <button
                type="button"
                onClick={onNextSurah}
                className={`${navButtonPadding} hover:bg-surface-overlay rounded-xl transition-colors group`}
                title={t('التالي')}
                aria-label={t('السورة التالية')}
            >
                <SkipForward size={navIconSize} className="text-content-secondary group-hover:text-content transition-colors" />
            </button>

            {/* Additional Controls */}
            {children}
        </div>
    );
}

PlayerControls.propTypes = {
    isPlaying: PropTypes.bool.isRequired,
    repeatMode: PropTypes.oneOf(['none', 'one', 'all']),
    onTogglePlay: PropTypes.func.isRequired,
    onNextSurah: PropTypes.func.isRequired,
    onPreviousSurah: PropTypes.func.isRequired,
    onCycleRepeatMode: PropTypes.func.isRequired,
    size: PropTypes.oneOf(['normal', 'compact', 'mini']),
    children: PropTypes.node
};


export default memo(PlayerControls);
