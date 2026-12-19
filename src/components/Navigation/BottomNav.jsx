import { Home, Library, Search, Heart, ListMusic } from 'lucide-react';
import { useTranslation } from '../../i18n';

export default function BottomNav({ currentPage, setCurrentPage }) {
  const { t } = useTranslation();

  const navItems = [
    { id: 'home', name: 'الرئيسية', icon: Home },
    { id: 'library', name: 'المكتبة', icon: Library },
    { id: 'smartsearch', name: 'البحث', icon: Search },
    { id: 'favorites', name: 'المفضلة', icon: Heart },
    { id: 'playlists', name: 'القوائم', icon: ListMusic },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 bg-surface-raised border-t border-gray-700/60 z-30"
      style={{
        paddingBottom: 'max(env(safe-area-inset-bottom), 0.5rem)',
        boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.35)'
      }}
      role="navigation"
      aria-label={t('التنقل الرئيسي')}
    >
      <div className="flex items-center justify-around px-1 pt-2 pb-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentPage(item.id)}
              className={`relative flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors duration-200 min-w-[56px] ${
                isActive
                  ? 'text-accent'
                  : 'text-content-secondary hover:text-content'
              }`}
              aria-label={t(item.name)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={21} strokeWidth={isActive ? 2.25 : 1.75} />
              <span className={`text-[10px] ${isActive ? 'font-bold text-accent' : 'font-medium text-content-secondary'}`}>
                {t(item.name)}
              </span>
              {isActive && (
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-accent rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
