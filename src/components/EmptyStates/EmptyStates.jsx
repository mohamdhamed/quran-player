import { useNavigate } from 'react-router-dom';
import { Heart, BookOpen, Info } from 'lucide-react';
import { useTranslation } from '../../i18n';

export function EmptyFavorites() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center bg-surface-raised border border-gray-800 rounded-2xl animate-fadeIn">
      <div className="w-20 h-20 bg-accent/15 border border-accent/30 rounded-2xl flex items-center justify-center mb-6">
        <Heart size={36} className="text-accent" />
      </div>
      <h3 className="text-2xl font-bold text-content mb-3">{t('لا توجد سور مفضلة')}</h3>
      <p className="text-content-secondary mb-6 max-w-md">
        {t('ابدأ بإضافة السور المفضلة لديك بالضغط على أيقونة القلب')}
      </p>
      <button
        type="button"
        onClick={() => navigate('/library')}
        className="px-6 py-3 bg-accent hover:bg-accent-hover text-on-accent rounded-full font-semibold text-sm transition-colors flex items-center gap-2 mb-6 shadow-sm"
      >
        <BookOpen size={17} />
        <span>{t('تصفح المكتبة')}</span>
      </button>
      <div className="flex items-center gap-2 text-xs text-content-secondary">
        <Info size={14} className="text-accent flex-shrink-0" />
        <span>{t('نصيحة: يمكنك الوصول السريع للسور المفضلة من هنا')}</span>
      </div>
    </div>
  );
}
