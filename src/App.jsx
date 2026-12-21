import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect, lazy, Suspense } from 'react';
import Sidebar from './components/Sidebar/Sidebar';
import PlayerBar from './components/Player/PlayerBar';
import BottomNav from './components/Navigation/BottomNav';
import ToastContainer from './components/UI/ToastContainer';
import { useToast } from './hooks/useToast';
// الرئيسية فورية - هي أول شاشة بتتفتح.
// الباقي بيتحمّل أول ما المستخدم يروح له، فما بيتقلش على أول فتح.
import Home from './pages/Home';

const Library = lazy(() => import('./pages/Library'));
const Favorites = lazy(() => import('./pages/Favorites'));
const Playlists = lazy(() => import('./pages/Playlists'));
const Settings = lazy(() => import('./pages/Settings'));
const SmartSearch = lazy(() => import('./pages/SmartSearch'));
const Reciters = lazy(() => import('./pages/Reciters'));
const NotFound = lazy(() => import('./pages/NotFound'));
// شاشة تشخيص الصوت - مش في القوايم، بتتفتح بالرابط لما فيه مشكلة
const Diagnostics = lazy(() => import('./pages/Diagnostics'));
import { Menu, X, Settings as SettingsIcon } from 'lucide-react';
import BrandLogo from './components/UI/BrandLogo';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useMediaSession } from './hooks/useMediaSession';
import { useTheme } from './hooks/useTheme';
import { useLanguage, useTranslation } from './i18n';
import { useOfflineStore } from './store/offlineStore';
import { useRecitersStore } from './store/recitersStore';
import { usePlayerStore } from './store/playerStore';
import { getReciter } from './services/reciterRegistry';

// Map routes to page IDs for navigation state
const routeToPage = {
  '/': 'home',
  '/library': 'library',
  '/favorites': 'favorites',
  '/playlists': 'playlists',
  '/search': 'smartsearch',
  '/reciters': 'reciters',
  '/settings': 'settings'
};

const pageToRoute = {
  'home': '/',
  'library': '/library',
  'favorites': '/favorites',
  'playlists': '/playlists',
  'smartsearch': '/search',
  'reciters': '/reciters',
  'settings': '/settings'
};

const PAGE_TITLES = {
  '/': 'الرئيسية',
  '/library': 'المكتبة',
  '/favorites': 'المفضلة',
  '/playlists': 'قوائم التشغيل',
  '/search': 'البحث الذكي',
  '/reciters': 'مكتبة القراء',
  '/settings': 'الإعدادات',
  '/diag': 'التشخيص'
};

/** شاشة انتظار بسيطة أثناء تحميل صفحة */
function PageLoader() {
  return (
    <div className="flex items-center justify-center py-32" role="status" aria-live="polite">
      <div className="w-10 h-10 border-4 border-gray-700 border-t-accent rounded-full animate-spin"></div>
      <span className="sr-only">جاري التحميل</span>
    </div>
  );
}

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { t, language } = useTranslation();

  const currentSurah = usePlayerStore((state) => state.currentSurah);
  const currentReciter = usePlayerStore((state) => state.currentReciter);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  // Toast notifications
  const { toasts, dismiss } = useToast();

  // Enable keyboard shortcuts
  useKeyboardShortcuts();

  // شاشة القفل وزراير السماعة والبلوتوث
  useMediaSession();

  // بيطبّقوا الثيم واللغة/الاتجاه على <html>
  useTheme();
  useLanguage();

  // تحميل فهرس السور المحفوظة أوفلاين + تحميل مسبق صامت لكتالوج القراء
  useEffect(() => {
    useOfflineStore.getState().hydrate();
    const recitersStore = useRecitersStore.getState();
    recitersStore.hydrate();

    const prefetch = () => {
      if (useRecitersStore.getState().catalog.length === 0) {
        useRecitersStore.getState().loadCatalog();
      }
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(prefetch, 1200);
    return () => clearTimeout(timer);
  }, []);

  // عناوين صفحات منفصلة + اسم السورة والقارئ أثناء التشغيل
  useEffect(() => {
    const appName = t('مشغل القرآن الكريم');
    const pageLabel = PAGE_TITLES[location.pathname];
    const resolvedPageTitle = pageLabel ? t(pageLabel) : t('الصفحة غير موجودة');

    if (currentSurah && isPlaying) {
      const reciter = getReciter(currentReciter);
      const surahLabel = language === 'en' ? `Surah ${currentSurah.nameEn}` : `سورة ${currentSurah.name}`;
      const reciterLabel = language === 'en' ? reciter.nameEn : reciter.name;
      document.title = `▶ ${surahLabel} — ${reciterLabel} | ${appName}`;
    } else if (location.pathname === '/') {
      document.title = appName;
    } else {
      document.title = `${resolvedPageTitle} | ${appName}`;
    }
  }, [location.pathname, currentSurah, currentReciter, isPlaying, t, language]);

  // Get current page from URL
  const currentPage = routeToPage[location.pathname] || null;

  // Navigate to page
  const setCurrentPage = (page) => {
    const route = pageToRoute[page] || '/';
    navigate(route);
    setIsSidebarOpen(false);
  };

  return (
    <div className="h-screen flex flex-col bg-surface text-content">
      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />

      {/* Mobile Top Header — بديل نظيف للزرار العائم اللي كان بيغطي عناوين الصفحات */}
      <header className="md:hidden flex items-center justify-between px-4 h-14 bg-surface-raised border-b border-gray-700/50 flex-shrink-0 z-20">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 -ms-1 rounded-lg text-content hover:bg-surface-overlay transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label={t('القائمة')}
          >
            {isSidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <BrandLogo size={24} />
          <span className="font-bold text-base text-content">{t('مشغل القرآن')}</span>
        </div>
        <button
          type="button"
          onClick={() => setCurrentPage('settings')}
          className={`p-2 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center ${
            currentPage === 'settings'
              ? 'text-accent bg-accent/15'
              : 'text-content-secondary hover:text-content hover:bg-surface-overlay'
          }`}
          aria-label={t('الإعدادات')}
        >
          <SettingsIcon size={20} />
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - فوق الـ PlayerBar والـ BottomNav لما يتفتح على الموبايل */}
        <div className={`
          fixed md:relative inset-y-0 right-0 z-50 md:z-auto
          transform transition-transform duration-300 ease-in-out
          ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
        `}>
          <Sidebar
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
          />
        </div>

        {/* Overlay for mobile sidebar */}
        {isSidebarOpen && (
          <div
            className="md:hidden fixed inset-0 bg-black/60 z-40"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main
          className="flex-1 overflow-y-auto bg-gradient-to-b from-surface-raised via-surface to-surface relative"
          style={{ paddingBottom: 'calc(var(--bottom-nav-height) + var(--player-bar-height))' }}
        >
          {/* طبقة النقش - معرّفة في globals.css */}
          <div className="app-pattern" aria-hidden="true"></div>
          <div className="relative z-10">
            <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/library" element={<Library />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/playlists" element={<Playlists />} />
              <Route path="/search" element={<SmartSearch />} />
              <Route path="/reciters" element={<Reciters />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/diag" element={<Diagnostics />} />
              {/* 404 Page */}
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </div>
        </main>
      </div>

      {/* Bottom Navigation - Mobile Only */}
      <BottomNav currentPage={currentPage} setCurrentPage={setCurrentPage} />

      {/* Player Bar */}
      <PlayerBar />
    </div>
  );
}

export default App;
