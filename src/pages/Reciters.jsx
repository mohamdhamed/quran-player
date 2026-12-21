import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, Check, RefreshCw, Loader, AlertCircle, Users, ArrowRight, X } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useRecitersStore } from '../store/recitersStore';
import { getAllReciters } from '../services/reciterRegistry';
import { useTranslation } from '../i18n';

const DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g;

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

const FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'curated', label: 'المختارون' },
  { id: 'pinned', label: 'المثبّتون' },
  { id: 'hafs', label: 'حفص عن عاصم' },
  { id: 'other', label: 'روايات أخرى' }
];

export default function Reciters() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();

  const currentReciter = usePlayerStore((state) => state.currentReciter);
  const catalog = useRecitersStore((state) => state.catalog);
  const pinnedIds = useRecitersStore((state) => state.pinnedIds);
  const isLoading = useRecitersStore((state) => state.isLoading);
  const error = useRecitersStore((state) => state.error);
  const loadCatalog = useRecitersStore((state) => state.loadCatalog);
  const selectReciter = useRecitersStore((state) => state.selectReciter);
  const togglePin = useRecitersStore((state) => state.togglePin);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (catalog.length === 0) {
      loadCatalog();
    }
  }, [catalog.length, loadCatalog]);

  const baseList = useMemo(() => {
    return catalog.length > 0 ? catalog : getAllReciters();
  }, [catalog]);

  const filtered = useMemo(() => {
    const normQuery = normalizeText(query);

    return baseList.filter((reciter) => {
      if (filter === 'curated' && !reciter.isCurated) return false;
      if (filter === 'pinned' && !pinnedIds.includes(reciter.id)) return false;
      if (filter === 'hafs' && !String(reciter.rewaya || '').includes('حفص')) return false;
      if (filter === 'other' && String(reciter.rewaya || '').includes('حفص')) return false;

      if (!normQuery) return true;
      return (
        normalizeText(reciter.name).includes(normQuery) ||
        normalizeText(reciter.nameEn).includes(normQuery) ||
        normalizeText(reciter.rewaya).includes(normQuery)
      );
    });
  }, [baseList, filter, pinnedIds, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32 animate-fadeIn">
      {/* Header */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-medium text-content-secondary hover:text-accent transition-colors mb-4"
        >
          <ArrowRight size={18} className={language === 'en' ? 'rotate-180' : ''} />
          <span>{t('رجوع')}</span>
        </button>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center flex-shrink-0">
              <Users size={22} className="text-accent" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-content">
                {t('مكتبة القراء')}
              </h1>
              <p className="text-sm text-content-secondary mt-0.5">
                {baseList.length} {t('تلاوة موثّقة بتوقيتات الآيات الدقيقة')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadCatalog({ forceRefresh: true })}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-surface-raised border border-gray-800 hover:border-accent/45 text-content transition-colors disabled:opacity-50"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin text-accent' : 'text-accent'} />
            <span>{t('تحديث القائمة')}</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="space-y-4 mb-6">
        <div className="relative max-w-xl">
          <Search
            size={18}
            className="absolute start-4 top-1/2 -translate-y-1/2 text-content-secondary pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('ابحث عن قارئ أو رواية...')}
            aria-label={t('ابحث عن قارئ أو رواية...')}
            className="w-full ps-11 pe-11 py-3 bg-surface-raised border border-gray-800 rounded-full text-content placeholder-content-muted focus:outline-none focus:border-accent transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t('مسح البحث')}
              className="absolute end-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-content-secondary hover:text-content hover:bg-surface-overlay"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label={t('تصفية القراء')}>
          {FILTERS.map((item) => {
            const active = filter === item.id;
            const count =
              item.id === 'pinned'
                ? pinnedIds.length
                : item.id === 'curated'
                  ? baseList.filter((r) => r.isCurated).length
                  : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors border ${
                  active
                    ? 'bg-accent text-on-accent border-accent'
                    : 'bg-surface-raised border-gray-800 text-content-secondary hover:text-content hover:border-accent/40'
                }`}
              >
                {t(item.label)}
                {count !== null ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-red-400">
            <AlertCircle size={18} className="flex-shrink-0" />
            <span>{t('تعذّر تحديث القائمة من الخادم — تم عرض القائمة المحفوظة')}</span>
          </div>
          <button
            type="button"
            onClick={() => loadCatalog({ forceRefresh: true })}
            className="text-xs font-semibold text-accent hover:underline flex-shrink-0"
          >
            {t('إعادة المحاولة')}
          </button>
        </div>
      )}

      {/* Loading */}
      {isLoading && baseList.length <= 10 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader size={40} className="animate-spin text-accent mb-3" />
          <p className="text-content-secondary text-sm">{t('جاري تحميل مكتبة القراء...')}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-surface-raised border border-gray-800 rounded-2xl">
          <Users size={42} className="mx-auto mb-3 text-accent/60" />
          <p className="text-lg font-semibold text-content">{t('لا توجد نتائج مطابقة')}</p>
          <p className="text-sm text-content-secondary mt-1">{t('جرب البحث باسم آخر أو غيّر الفلتر')}</p>
        </div>
      ) : (
        <>
          <p className="text-xs text-content-secondary mb-3">
            {filtered.length} {t('نتيجة')} • {t('اضغط النجمة لتثبيت القارئ في الرئيسية')}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((reciter) => {
              const isSelected = currentReciter === reciter.id;
              const isPinned = pinnedIds.includes(reciter.id);
              const monogram = reciter.name.trim().charAt(0);

              return (
                <div
                  key={reciter.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => selectReciter(reciter)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectReciter(reciter);
                    }
                  }}
                  className={`group rounded-2xl p-4 border transition-all duration-200 cursor-pointer flex items-center gap-3.5 ${
                    isSelected
                      ? 'bg-accent/15 border-accent/60'
                      : 'bg-surface-raised border-gray-800 hover:border-accent/45 hover:bg-surface-overlay/60'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center font-arabic text-xl font-bold flex-shrink-0 ${
                      isSelected
                        ? 'bg-accent text-on-accent'
                        : 'bg-surface-overlay text-accent border border-accent/20'
                    }`}
                    aria-hidden="true"
                  >
                    {monogram}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-content group-hover:text-accent transition-colors truncate">
                        {reciter.name}
                      </p>
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-accent text-on-accent flex items-center justify-center flex-shrink-0">
                          <Check size={10} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <p
                      dir="ltr"
                      className={`text-xs text-content-secondary truncate mt-0.5 ${
                        language === 'en' ? 'text-left' : 'text-right'
                      }`}
                    >
                      {reciter.nameEn}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-surface-overlay text-content-secondary border border-gray-700/60 truncate">
                        {reciter.rewaya || 'حفص عن عاصم'}
                      </span>
                      {reciter.soarCount && (
                        <span className="text-[10px] text-content-muted flex-shrink-0">
                          {reciter.soarCount} {t('سورة')}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePin(reciter);
                    }}
                    aria-label={isPinned ? t('إلغاء تثبيت القارئ') : t('تثبيت القارئ في الرئيسية')}
                    title={isPinned ? t('إلغاء التثبيت') : t('تثبيت في الرئيسية')}
                    className={`p-2 rounded-full transition-colors flex-shrink-0 ${
                      isPinned
                        ? 'text-accent bg-accent/15'
                        : 'text-content-muted hover:text-accent hover:bg-surface-overlay'
                    }`}
                  >
                    <Star size={17} fill={isPinned ? 'currentColor' : 'none'} />
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
