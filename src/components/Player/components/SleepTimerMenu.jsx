import { useState, useEffect, useRef } from 'react';
import { Moon, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { usePlayerStore } from '../../../store/playerStore';
import { useTranslation } from '../../../i18n';

const PRESET_MINUTES = [15, 30, 45, 60];

/**
 * قائمة مؤقت النوم في شريط المشغل
 */
export default function SleepTimerMenu() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [remainingMinutes, setRemainingMinutes] = useState(null);
  const menuRef = useRef(null);

  const {
    sleepTimerMode,
    sleepTimerEndsAt,
    setSleepTimerMinutes,
    setSleepTimerEndOfSurah,
    clearSleepTimer
  } = usePlayerStore(
    useShallow((state) => ({
      sleepTimerMode: state.sleepTimerMode,
      sleepTimerEndsAt: state.sleepTimerEndsAt,
      setSleepTimerMinutes: state.setSleepTimerMinutes,
      setSleepTimerEndOfSurah: state.setSleepTimerEndOfSurah,
      clearSleepTimer: state.clearSleepTimer
    }))
  );

  // تحديث الدقائق المتبقية للعرض
  useEffect(() => {
    if (sleepTimerMode !== 'minutes' || !sleepTimerEndsAt) {
      setRemainingMinutes(null);
      return;
    }

    const update = () => {
      const diff = Math.max(0, sleepTimerEndsAt - Date.now());
      setRemainingMinutes(Math.ceil(diff / 60000));
    };

    update();
    const id = setInterval(update, 15000);
    return () => clearInterval(id);
  }, [sleepTimerMode, sleepTimerEndsAt]);

  // إغلاق عند الضغط بالخارج
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const isActive = sleepTimerMode !== 'off';

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={`p-2 rounded-lg transition-all hover:scale-110 active:scale-95 flex items-center gap-1 ${
          isActive
            ? 'bg-spotify-green/20 text-spotify-green border border-spotify-green/40'
            : 'hover:bg-gray-700/50 text-gray-400 hover:text-spotify-green'
        }`}
        title={t('مؤقت النوم')}
        aria-label={t('مؤقت النوم')}
        aria-expanded={isOpen}
      >
        <Moon size={18} />
        {sleepTimerMode === 'minutes' && remainingMinutes !== null && (
          <span className="text-xs font-bold">{remainingMinutes}m</span>
        )}
        {sleepTimerMode === 'end_of_surah' && (
          <span className="text-xs font-bold">1</span>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute bottom-12 left-0 w-56 bg-spotify-gray border border-gray-700/60 rounded-xl shadow-2xl p-2 z-50 animate-scaleIn"
        >
          <div className="flex items-center justify-between px-2 py-1.5 mb-1 border-b border-gray-700/50">
            <span className="text-sm font-bold text-white">{t('مؤقت النوم')}</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-gray-400 hover:text-white"
              aria-label={t('إغلاق')}
            >
              <X size={14} />
            </button>
          </div>

          <div className="space-y-1">
            {PRESET_MINUTES.map((mins) => (
              <button
                key={mins}
                type="button"
                role="menuitem"
                onClick={() => {
                  setSleepTimerMinutes(mins);
                  setIsOpen(false);
                }}
                className="w-full text-start px-3 py-2 rounded-lg text-sm text-gray-200 hover:bg-spotify-green/20 hover:text-spotify-green transition-colors"
              >
                {mins} {t('دقيقة')}
              </button>
            ))}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setSleepTimerEndOfSurah();
                setIsOpen(false);
              }}
              className={`w-full text-start px-3 py-2 rounded-lg text-sm transition-colors ${
                sleepTimerMode === 'end_of_surah'
                  ? 'bg-spotify-green/20 text-spotify-green font-semibold'
                  : 'text-gray-200 hover:bg-spotify-green/20 hover:text-spotify-green'
              }`}
            >
              {t('نهاية السورة الحالية')}
            </button>

            {isActive && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  clearSleepTimer();
                  setIsOpen(false);
                }}
                className="w-full text-start px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/20 transition-colors border-t border-gray-700/50 mt-1"
              >
                {t('إلغاء المؤقت')}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
