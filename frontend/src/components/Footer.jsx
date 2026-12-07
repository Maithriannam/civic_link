import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Footer() {
  const { t, formatNumber } = useLanguage();

  return (
    <footer className="bg-white border-t border-slate-900/[0.08] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-3">
              <img src="/logo.svg" alt="CivicLink" className="w-8 h-8 object-contain rounded-[8px]" />
              <div>
                <p className="font-semibold text-base text-[#1E293B]">{t('brand.name')}</p>
                <p className="text-xs text-[#007BFF] font-medium">{t('brand.tagline')}</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              {t('footer.description')}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 text-xs text-slate-600 bg-[#F5F9FF] px-3 py-2 rounded-[10px] border border-slate-900/[0.08]">
              <ShieldCheck className="w-4 h-4 text-[#007BFF] shrink-0" strokeWidth={1.5} />
              <span>{t('common.privacyShort')}</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1E293B] mb-3">{t('footer.explore')}</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/jobs" className="hover:text-[#007BFF] transition-colors">{t('nav.jobs')}</Link></li>
              <li><Link to="/services" className="hover:text-[#007BFF] transition-colors">{t('nav.services')}</Link></li>
              <li><Link to="/products" className="hover:text-[#007BFF] transition-colors">{t('nav.products')}</Link></li>
              <li><Link to="/forum" className="hover:text-[#007BFF] transition-colors">{t('nav.community')}</Link></li>
              <li><Link to="/help" className="hover:text-[#007BFF] transition-colors">{t('nav.help')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1E293B] mb-3">{t('footer.account')}</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/dashboard" className="hover:text-[#007BFF] transition-colors">{t('nav.dashboard')}</Link></li>
              <li><Link to="/applications" className="hover:text-[#007BFF] transition-colors">{t('nav.applications')}</Link></li>
              <li><Link to="/requests" className="hover:text-[#007BFF] transition-colors">{t('nav.requests')}</Link></li>
              <li><Link to="/notifications" className="hover:text-[#007BFF] transition-colors">{t('nav.notifications')}</Link></li>
              <li><Link to="/profile" className="hover:text-[#007BFF] transition-colors">{t('nav.profile')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
          <p>
            © <span className="tabular-nums">{formatNumber(new Date().getFullYear())}</span> {t('footer.rights')}
          </p>
          <p>{t('footer.builtFor')}</p>
        </div>
      </div>
    </footer>
  );
}
