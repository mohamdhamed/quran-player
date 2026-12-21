import { Home as HomeIcon, Library, Heart, Settings, Search, ListMusic } from 'lucide-react';
import { useTranslation } from '../../i18n';
import BrandLogo from '../UI/BrandLogo';

export default function Sidebar({ currentPage, setCurrentPage }) {
  const { t } = useTranslation();

  const menuItems = [
    { id: 'home', name: 'الرئيسية', icon: HomeIcon },
    { id: 'library', name: 'المكتبة', icon: Library },
    { id: 'smartsearch', name: 'البحث', icon: Search },
    { id: 'favorites', name: 'المفضلة', icon: Heart },
    { id: 'playlists', name: 'قوائم التشغيل', icon: ListMusic },
    { id: 'settings', name: 'الإعدادات', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-surface-raised p-6 md:pb-32 flex flex-col border-l border-gray-700/50 relative overflow-hidden h-full">
      {/* توهج ذهبي هادئ وثابت (بدون دوران مزعج) */}
      <div
        className="absolute bottom-0 left-0 right-0 h-56 pointer-events-none opacity-20"
        style={{
          backgroundImage: 'radial-gradient(ellipse at center bottom, rgba(200, 162, 83, 0.35) 0%, transparent 72%)'
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col h-full">
        {/* الشعار */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center flex-shrink-0">
            <BrandLogo size={26} />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-content truncate">{t('مشغل القرآن')}</h1>
            <p className="text-[11px] text-content-secondary truncate">{t('تلاوة وتدبر')}</p>
          </div>
        </div>

        {/* القائمة */}
        <nav className="flex flex-col gap-1.5" aria-label={t('التنقل الرئيسي')}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentPage(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-start ${
                  isActive
                    ? 'bg-accent/15 text-accent border border-accent/40 font-semibold'
                    : 'text-content-secondary hover:text-content hover:bg-surface-overlay/70 border border-transparent'
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.25 : 1.75} />
                <span className="text-sm">{t(item.name)}</span>
              </button>
            );
          })}
        </nav>

        {/* مسافة مرنة لتثبيت التذييل في الأسفل */}
        <div className="flex-1" />

        {/* التذييل */}
        <div className="pt-4 md:pb-6 border-t border-gray-700/60 text-xs text-center">
          <p className="font-medium text-content">{t('مشغل القرآن الكريم')}</p>
          <p className="mt-1 text-content-secondary">{t('الإصدار 2.0')}</p>
        </div>
      </div>
    </aside>
  );
}
