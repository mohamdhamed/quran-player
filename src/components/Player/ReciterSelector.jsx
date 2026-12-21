import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, ChevronDown, Users } from 'lucide-react';
import { usePlayerStore } from '../../store/playerStore';
import { useRecitersStore } from '../../store/recitersStore';
import { getQuickAccessReciters, getReciter } from '../../services/reciterRegistry';
import { useTranslation } from '../../i18n';

export default function ReciterSelector() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentReciter = usePlayerStore((state) => state.currentReciter);
  const setCurrentReciter = usePlayerStore((state) => state.setCurrentReciter);
  const pinnedIds = useRecitersStore((state) => state.pinnedIds);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const reciters = getQuickAccessReciters(pinnedIds, currentReciter);
  const selectedReciter = getReciter(currentReciter);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (reciterId) => {
    setCurrentReciter(reciterId);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={t('اختيار القارئ')}
        aria-expanded={isOpen}
        className="flex items-center gap-2 px-3 py-2 bg-surface-overlay hover:bg-gray-700/80 border border-gray-700/50 rounded-lg transition-colors max-w-[190px]"
      >
        <User size={16} className="text-accent flex-shrink-0" />
        <span className="text-xs font-medium truncate">
          {selectedReciter?.name || t('القارئ')}
        </span>
        <ChevronDown size={14} className={`flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t('اختيار القارئ')}
          className="absolute bottom-full left-0 mb-2 w-64 bg-surface-raised border border-gray-700/70 rounded-xl shadow-2xl z-50 overflow-hidden"
        >
          <div className="max-h-72 overflow-y-auto subtle-scrollbar">
            {reciters.map((reciter) => {
              const isSelected = currentReciter === reciter.id;
              return (
                <button
                  key={reciter.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(reciter.id)}
                  className={`w-full p-3 text-right hover:bg-surface-overlay transition-colors ${
                    isSelected ? 'bg-accent/15 border-r-2 border-accent' : ''
                  }`}
                >
                  <p className={`font-semibold arabic-text text-sm ${isSelected ? 'text-accent' : 'text-content'}`}>
                    {reciter.name}
                  </p>
                  <p className="text-xs text-content-secondary truncate">{reciter.nameEn}</p>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              navigate('/reciters');
            }}
            className="w-full px-3 py-2.5 border-t border-gray-700/60 bg-surface-overlay/70 hover:bg-accent/15 text-accent text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Users size={14} />
            <span>{t('تصفح كل القراء (277+)')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
