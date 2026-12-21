import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, Check, RefreshCw, AlertCircle, Users, ArrowRight, X, AlertTriangle } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useRecitersStore } from '../store/recitersStore';
import { getAllReciters } from '../services/reciterRegistry';
import { groupCatalogByReciter, shortVariantLabel } from '../services/reciterCatalogService';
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
  { id: 'full', label: 'مصحف كامل (114)' },
  { id: 'hafs', label: 'حفص عن عاصم' },
  { id: 'other', label: 'روايات أخرى' }
];

function ReciterSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl p-4 border border-gray-800 bg-surface-raised flex items-center gap-3.5"
        >
          <div className="w-12 h-12 rounded-full skeleton flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 skeleton" />
            <div className="h-3 w-1/2 skeleton" />
            <div className="h-5 w-24 rounded-full skeleton" />
          </div>
        </div>
      ))}
    </div>
  );
}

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

  // تجميع التلاوات المتعددة لنفس القارئ في بطاقة واحدة بدون تكرار
  const groupedReciters = useMemo(() => groupCatalogByReciter(baseList), [baseList]);

  const filteredGroups = useMemo(() => {
    const normQuery = normalizeText(query);

    return groupedReciters
      .map((group) => {
        const matchingVariants = group.variants.filter((reciter) => {
          if (filter === 'curated' && !reciter.isCurated) return false;
          if (filter === 'pinned' && !pinnedIds.includes(reciter.id)) return false;
          if (filter === 'full' && (reciter.soarCount || 0) < 114) return false;
          if (filter === 'hafs' && !String(reciter.rewaya || '').includes('حفص')) return false;
          if (filter === 'other' && String(reciter.rewaya || '').includes('حفص')) return false;

          if (!normQuery) return true;
          return (
            normalizeText(reciter.name).includes(normQuery) ||
            normalizeText(reciter.nameEn).includes(normQuery) ||
            normalizeText(reciter.rewaya).includes(normQuery) ||
            normalizeText(reciter.moshafName).includes(normQuery)
          );
        });

        if (matchingVariants.length === 0) return null;
        return {
          ...group,
          variants: matchingVariants,
          primary: matchingVariants.find((v) => v.id === currentReciter) || matchingVariants[0]
        };
      })
      .filter(Boolean);
  }, [groupedReciters, filter, pinnedIds, query, currentReciter]);

  const totalUniqueReciters = groupedReciters.length;
  const totalReads = baseList.length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32">
      {/* Header */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-medium text-content-secondary hover:text-accent transition-colors mb-4 min-h-[44px]"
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
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-content leading-tight">
                {t('مكتبة القراء')}
              </h1>
              <p className="text-sm text-content-secondary mt-1">
                {totalUniqueReciters} {t('قارئ')} • {totalReads} {t('تلاوة موثّقة بتوقيتات الآيات الدقيقة')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadCatalog({ forceRefresh: true })}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-sm font-medium bg-surface-raised border border-gray-800 hover:border-accent/45 text-content transition-colors disabled:opacity-50"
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
                className={`px-4 py-2 min-h-[38px] rounded-full text-xs sm:text-sm font-medium transition-colors border ${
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

      {/* Loading Skeleton */}
      {isLoading && baseList.length <= 10 ? (
        <ReciterSkeletonGrid />
      ) : filteredGroups.length === 0 ? (
        <div className="text-center py-16 bg-surface-raised border border-gray-800 rounded-2xl">
          <Users size={42} className="mx-auto mb-3 text-accent/60" />
          <p className="text-lg font-semibold text-content">{t('لا توجد نتائج مطابقة')}</p>
          <p className="text-sm text-content-secondary mt-1">{t('جرب البحث باسم آخر أو غيّر الفلتر')}</p>
        </div>
      ) : (
        <>
          <p className="text-xs text-content-secondary mb-3">
            {filteredGroups.length} {t('قارئ')} • {t('اضغط النجمة لتثبيت التلاوة في الرئيسية')}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredGroups.map((group) => {
              const activeReciter = group.primary;
              const isGroupSelected = group.variants.some((v) => v.id === currentReciter);
              const isPinned = pinnedIds.includes(activeReciter.id);
              const monogram = group.name.trim().charAt(0);
              const isPartial = (activeReciter.soarCount || 114) < 114;

              return (
                <div
                  key={group.key}
                  className={`rounded-2xl p-4 border transition-all duration-200 flex flex-col gap-3 ${
                    isGroupSelected
                      ? 'bg-accent/12 border-accent/60'
                      : 'bg-surface-raised border-gray-800 hover:border-accent/45 hover:bg-surface-overlay/50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => selectReciter(activeReciter)}
                      className="flex items-start gap-3 flex-1 min-w-0 text-start"
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center font-arabic text-xl font-bold flex-shrink-0 ${
                          isGroupSelected
                            ? 'bg-accent text-on-accent'
                            : 'bg-surface-overlay text-accent border border-accent/20'
                        }`}
                        aria-hidden="true"
                      >
                        {monogram}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-content leading-relaxed pt-0.5 break-words">
                            {group.name}
                          </p>
                          {isGroupSelected && (
                            <span className="w-4 h-4 rounded-full bg-accent text-on-accent flex items-center justify-center flex-shrink-0">
                              <Check size={10} strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        {group.nameEn && group.nameEn !== group.name && (
                          <p
                            dir="ltr"
                            className={`text-xs text-content-secondary leading-snug mt-0.5 break-words ${
                              language === 'en' ? 'text-left' : 'text-right'
                            }`}
                          >
                            {group.nameEn}
                          </p>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePin(activeReciter)}
                      aria-label={isPinned ? t('إلغاء تثبيت القارئ') : t('تثبيت القارئ في الرئيسية')}
                      title={isPinned ? t('إلغاء التثبيت') : t('تثبيت في الرئيسية')}
                      className={`p-2 min-w-[40px] min-h-[40px] rounded-full transition-colors flex-shrink-0 flex items-center justify-center ${
                        isPinned
                          ? 'text-accent bg-accent/15'
                          : 'text-content-secondary hover:text-accent hover:bg-surface-overlay'
                      }`}
                    >
                      <Star size={17} fill={isPinned ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  {/* اختيار الرواية/المصحف (إذا كان للقارئ أكثر من تلاوة) */}
                  {group.variants.length > 1 ? (
                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-gray-800/80">
                      {group.variants.map((variant) => {
                        const selected = variant.id === currentReciter;
                        const variantPartial = (variant.soarCount || 114) < 114;
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => selectReciter(variant)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors inline-flex items-center gap-1 ${
                              selected
                                ? 'bg-accent text-on-accent border-accent'
                                : 'bg-surface-overlay text-content-secondary border-gray-700/70 hover:border-accent/45 hover:text-content'
                            }`}
                          >
                            <span>{shortVariantLabel(variant)}</span>
                            {variantPartial && (
                              <span className={selected ? 'text-on-accent/80' : 'text-amber-400'}>
                                ({variant.soarCount})
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-surface-overlay text-content-secondary border border-gray-700/60">
                        {shortVariantLabel(activeReciter)}
                      </span>
                      {isPartial ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          <AlertTriangle size={11} aria-hidden="true" />
                          <span>تلاوة جزئية • {activeReciter.soarCount}/114</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-content-secondary">
                          114 {t('سورة')}
                        </span>
                      )}
                    </div>
                  )}

                  {group.variants.length > 1 && isPartial && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-amber-300">
                      <AlertTriangle size={12} aria-hidden="true" />
                      <span>التلاوة المختارة جزئية ({activeReciter.soarCount} من 114 سورة)</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
