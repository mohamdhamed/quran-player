import { useState, useCallback, useEffect } from 'react';
import { Search, Loader, BookOpen, X, Play } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import quranService from '../services/QuranService';
import surahsData from '../data/surahs.json';
import { useTranslation } from '../i18n';

const EXAMPLES = ['الرحمن الرحيم', 'الصبر', 'المغفرة', 'الجنة', 'الصلاة', 'التقوى'];

// إزالة التشكيل وتوحيد الألف للمطابقة البصرية
const DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g;

function normalizeChar(ch) {
  if (ch === 'أ' || ch === 'إ' || ch === 'آ' || ch === 'ٱ') return 'ا';
  if (ch === 'ى') return 'ي';
  if (ch === 'ة') return 'ه';
  return ch;
}

/**
 * تلوين الكلمة المطابقة داخل نص الآية المشكّل بدون فقدان التشكيل
 */
function renderHighlightedAyah(text, rawQuery) {
  const term = rawQuery.trim();
  if (!term || !text) return text;

  const normQuery = term.replace(DIACRITICS_RE, '').split('').map(normalizeChar).join('');
  if (!normQuery) return text;

  // بناء خريطة من فهرس كل حرف مطبَّع إلى موضعه الأصلي في النص
  const normChars = [];
  const origIndices = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (DIACRITICS_RE.test(ch)) {
      DIACRITICS_RE.lastIndex = 0;
      continue;
    }
    DIACRITICS_RE.lastIndex = 0;
    normChars.push(normalizeChar(ch));
    origIndices.push(i);
  }
  const normText = normChars.join('');

  const matchIdx = normText.indexOf(normQuery);
  if (matchIdx === -1) return text;

  const startOrig = origIndices[matchIdx];
  const lastNormIdx = matchIdx + normQuery.length - 1;
  let endOrig = origIndices[lastNormIdx] + 1;
  // تضمين أي تشكيل مباشر بعد آخر حرف مطابق
  while (endOrig < text.length && DIACRITICS_RE.test(text[endOrig])) {
    DIACRITICS_RE.lastIndex = 0;
    endOrig++;
  }
  DIACRITICS_RE.lastIndex = 0;

  return (
    <>
      {text.slice(0, startOrig)}
      <mark className="bg-accent/25 text-accent rounded px-1 py-0.5 font-semibold">
        {text.slice(startOrig, endOrig)}
      </mark>
      {text.slice(endOrig)}
    </>
  );
}

export default function SmartSearch() {
  const { t } = useTranslation();
  const playSurahAtAyah = usePlayerStore((state) => state.playSurahAtAyah);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const runSearch = useCallback(async (searchQuery) => {
    const term = searchQuery.trim();
    if (!term) {
      setResults(null);
      return;
    }

    setIsLoading(true);
    try {
      const found = await quranService.search(term);
      setResults(Array.isArray(found) ? found : []);
    } catch {
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // بحث تلقائي هادئ بعد التوقف عن الكتابة بـ 450ms
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      return;
    }
    if (trimmed.length < 2) return;

    const timer = setTimeout(() => {
      runSearch(trimmed);
    }, 450);

    return () => clearTimeout(timer);
  }, [query, runSearch]);

  const handleExample = (example) => {
    setQuery(example);
    runSearch(example);
  };

  const handleClear = () => {
    setQuery('');
    setResults(null);
  };

  const playFromResult = (surahNumber, ayahNumber) => {
    const surah = surahsData.find((s) => s.number === surahNumber);
    if (surah) playSurahAtAyah(surah, ayahNumber);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32 animate-fadeIn">
      <div className="mb-8 animate-slideDown text-center sm:text-start">
        <div className="flex items-center justify-center sm:justify-start gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center flex-shrink-0">
            <Search className="text-accent" size={20} />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-content">{t('البحث في القرآن')}</h1>
        </div>
        <p className="text-sm sm:text-base text-content-secondary">
          {t('ابحث عن أي كلمة أو آية - التشكيل غير مهم')}
        </p>
      </div>

      {/* صندوق البحث */}
      <div className="mb-8">
        <div className="relative mb-5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && runSearch(query)}
            placeholder={t('اكتب كلمة أو جزءاً من آية...')}
            className="w-full ps-5 pe-24 py-4 bg-surface-raised rounded-full text-base sm:text-lg text-content placeholder-content-muted border border-gray-700/70 focus:outline-none focus:border-accent transition-colors"
            aria-label={t('البحث في القرآن')}
          />

          <div className="absolute end-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {query && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={t('مسح البحث')}
                title={t('مسح البحث')}
                className="w-9 h-9 rounded-full flex items-center justify-center text-content-secondary hover:text-content hover:bg-surface-overlay transition-colors"
              >
                <X size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={() => runSearch(query)}
              disabled={!query.trim() || isLoading}
              className="w-11 h-11 bg-accent hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed rounded-full flex items-center justify-center text-on-accent transition-colors"
              aria-label={t('بحث')}
            >
              <Search size={19} />
            </button>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-content-secondary mb-2.5">{t('أمثلة للبحث:')}</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => handleExample(example)}
                className="px-4 py-1.5 bg-surface-raised hover:bg-accent/15 rounded-full text-sm text-content border border-gray-800 hover:border-accent/50 transition-colors font-arabic"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="flex flex-col items-center justify-center py-20 animate-fadeIn">
          <Loader className="animate-spin text-accent mb-4" size={44} />
          <p className="text-content-secondary">{t('جاري البحث...')}</p>
        </div>
      )}

      {!isLoading && results !== null && (
        <div>
          {results.length === 0 ? (
            <div className="text-center py-16 bg-surface-raised border border-gray-800 rounded-2xl animate-fadeIn">
              <BookOpen size={48} className="mx-auto mb-4 text-accent/60" />
              <p className="text-xl font-semibold text-content mb-2">{t('لم يتم العثور على نتائج')}</p>
              <p className="text-content-secondary text-sm">{t('جرب البحث بكلمات مختلفة')}</p>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-bold text-content mb-4">
                {t('النتائج')} ({results.length})
              </h2>
              <div className="space-y-3.5">
                {results.map((result) => (
                  <button
                    key={result.fullAyahNumber}
                    type="button"
                    onClick={() => playFromResult(result.surahNumber, result.ayahNumber)}
                    className="group w-full text-start bg-surface-raised hover:bg-surface-overlay/70 border border-gray-800 hover:border-accent/45 rounded-2xl p-5 transition-all"
                  >
                    <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-gray-800/80">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 bg-accent/15 rounded-full flex items-center justify-center border border-accent/30 text-accent font-bold text-sm flex-shrink-0">
                          {result.ayahNumber}
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-content group-hover:text-accent transition-colors truncate">
                            {result.surahName}
                          </h3>
                          <p className="text-xs text-content-secondary truncate">{result.surahNameEn}</p>
                        </div>
                      </div>
                      <span className="w-9 h-9 rounded-full bg-accent/15 text-accent group-hover:bg-accent group-hover:text-on-accent flex items-center justify-center flex-shrink-0 transition-colors">
                        <Play size={14} fill="currentColor" className="ms-0.5" />
                      </span>
                    </div>
                    <p className="text-ayah font-arabic text-content leading-loose">
                      {renderHighlightedAyah(result.ayahText, query)}
                    </p>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
