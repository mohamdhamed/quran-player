import { memo, useEffect } from 'react';
import { ChevronDown, Heart, BookOpen } from 'lucide-react';
import PropTypes from 'prop-types';
import WaveAnimation from '../../UI/WaveAnimation';
import PlayerControls from './PlayerControls';
import ProgressBar from './ProgressBar';
import ReciterSelector from '../ReciterSelector';
import SleepTimerMenu from './SleepTimerMenu';
import { useModal } from '../../../hooks/useModal';
import { useTranslation } from '../../../i18n';

/**
 * مكون المشغل الموسع (Popup)
 * يظهر فوق شريط المشغل مع معلومات تفصيلية بهوية «مصحف ومسك»
 */
function ExpandedPlayer({
    isOpen,
    onClose,
    currentSurah,
    isPlaying = false,
    repeatMode = 'none',
    onTogglePlay,
    onNextSurah,
    onPreviousSurah,
    onCycleRepeatMode,
    onToggleFavorite,
    onOpenTextViewer,
    isFavorite = false
}) {
    const { t, tVerses } = useTranslation();
    const expandedRef = useModal(isOpen, onClose);

    // إغلاق عند الضغط خارج المكون
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isOpen && expandedRef.current && !expandedRef.current.contains(event.target)) {
                const surahNameButton = event.target.closest('[data-surah-name-button]');
                if (!surahNameButton) {
                    onClose();
                }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen, onClose, expandedRef]);

    if (!isOpen || !currentSurah) return null;

    const isMeccan = currentSurah.revelationType === 'Meccan';

    return (
        <>
            {/* Overlay */}
            <div
                className="fixed inset-0 bg-black/50 z-40 animate-fadeIn pointer-events-none"
                style={{ animation: 'fadeIn 0.2s ease-out' }}
            />

            {/* Expanded Popup */}
            <div
                ref={expandedRef}
                role="dialog"
                aria-modal="true"
                aria-label={`المشغل الموسع - سورة ${currentSurah?.name || ''}`}
                tabIndex={-1}
                className="fixed inset-x-3 md:inset-x-auto md:right-6 md:w-96 bg-surface-raised rounded-2xl shadow-2xl border border-gray-700/70 z-50 animate-slideUp pointer-events-auto"
                style={{
                    bottom: 'calc(var(--bottom-nav-height) + var(--player-bar-height) + 0.5rem)',
                    animation: 'slideUpScale 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    boxShadow: '0 -10px 40px rgba(0,0,0,0.45), 0 0 60px rgba(200, 162, 83, 0.1)'
                }}
            >
                <div className="p-6">
                    {/* Close Button */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute top-3 left-3 p-1.5 hover:bg-surface-overlay rounded-lg transition-all group"
                        aria-label={t('إغلاق')}
                    >
                        <ChevronDown size={20} className="text-content-secondary group-hover:text-content transition-colors" />
                    </button>

                    {/* Content */}
                    <div className="flex flex-col items-center gap-5">
                        {/* Thumbnail */}
                        <div className="relative">
                            <div className="w-32 h-32 bg-gradient-to-br from-accent/25 via-accent/10 to-surface-overlay rounded-2xl flex items-center justify-center border border-accent/40 shadow-xl p-4">
                                <span className="text-3xl font-arabic text-accent font-bold text-center leading-tight">
                                    {currentSurah.name}
                                </span>
                            </div>
                            {/* Playing Wave Indicator */}
                            {isPlaying && (
                                <div className="absolute -bottom-1.5 -right-1.5 bg-accent text-on-accent rounded-full px-2 py-1.5 shadow-lg animate-fadeIn">
                                    <WaveAnimation size="sm" color="current" />
                                </div>
                            )}
                        </div>

                        {/* Surah Info */}
                        <div className="text-center -mt-1">
                            <div className="flex items-center justify-center gap-2 mb-1.5">
                                <h2 className="text-2xl font-bold arabic-text text-content">{currentSurah.name}</h2>
                                <span
                                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                                        isMeccan
                                            ? 'bg-meccan/15 text-meccan border-meccan/30'
                                            : 'bg-medinan/15 text-medinan border-medinan/30'
                                    }`}
                                >
                                    {t(isMeccan ? 'مكية' : 'مدنية')}
                                </span>
                            </div>
                            <p className="text-sm text-content-secondary mb-1">{currentSurah.nameEn}</p>
                            <p className="text-accent text-xs font-medium">{tVerses(currentSurah.verses)}</p>
                        </div>

                        {/* Progress Bar */}
                        <ProgressBar
                            variant="compact"
                            showTimeLabels={true}
                        />

                        {/* Controls */}
                        <div className="flex items-center justify-center gap-3 -mt-1">
                            <PlayerControls
                                isPlaying={isPlaying}
                                repeatMode={repeatMode}
                                onTogglePlay={onTogglePlay}
                                onNextSurah={onNextSurah}
                                onPreviousSurah={onPreviousSurah}
                                onCycleRepeatMode={onCycleRepeatMode}
                                size="compact"
                            >
                                {/* Favorite Button (unified gold accent) */}
                                <button
                                    type="button"
                                    onClick={() => onToggleFavorite(currentSurah)}
                                    className="p-1.5 hover:bg-surface-overlay rounded-lg transition-all hover:scale-110 active:scale-95 group"
                                    title={isFavorite ? t('إزالة من المفضلة') : t('إضافة للمفضلة')}
                                    aria-label={isFavorite ? t('إزالة من المفضلة') : t('إضافة للمفضلة')}
                                >
                                    <Heart
                                        size={18}
                                        fill={isFavorite ? 'currentColor' : 'none'}
                                        className={`transition-colors ${
                                            isFavorite
                                                ? 'text-accent scale-110'
                                                : 'text-content-secondary group-hover:text-accent'
                                        }`}
                                    />
                                </button>
                            </PlayerControls>
                        </div>

                        {/* Reciter, Text Viewer & Sleep Timer */}
                        <div className="w-full flex items-center justify-between gap-2 pt-3 border-t border-gray-700/50">
                            <ReciterSelector />
                            <div className="flex items-center gap-1">
                                {onOpenTextViewer && (
                                    <button
                                        type="button"
                                        onClick={onOpenTextViewer}
                                        className="p-2 rounded-lg text-content-secondary hover:text-accent hover:bg-surface-overlay transition-colors"
                                        title={t('عرض النص القرآني')}
                                        aria-label={t('عرض النص القرآني')}
                                    >
                                        <BookOpen size={18} />
                                    </button>
                                )}
                                <SleepTimerMenu />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

ExpandedPlayer.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    currentSurah: PropTypes.shape({
        name: PropTypes.string,
        nameEn: PropTypes.string,
        number: PropTypes.number,
        verses: PropTypes.number,
        revelationType: PropTypes.string
    }),
    isPlaying: PropTypes.bool,
    repeatMode: PropTypes.oneOf(['none', 'one', 'all']),
    onTogglePlay: PropTypes.func.isRequired,
    onNextSurah: PropTypes.func.isRequired,
    onPreviousSurah: PropTypes.func.isRequired,
    onCycleRepeatMode: PropTypes.func.isRequired,
    onToggleFavorite: PropTypes.func.isRequired,
    onOpenTextViewer: PropTypes.func,
    isFavorite: PropTypes.bool
};

export default memo(ExpandedPlayer);
