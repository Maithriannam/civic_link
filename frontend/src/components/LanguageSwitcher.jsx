import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageSwitcher({ compact = false }) {
  const { lang, setLanguage, languages, t } = useLanguage();

  return (
    <div className="inline-flex items-center gap-1.5 rounded-[10px] control-pill px-2.5 py-1.5">
      <Globe className="w-4 h-4 text-slate-500 shrink-0" strokeWidth={1.5} />
      <label htmlFor={compact ? 'lang-select-mobile' : 'lang-select'} className="sr-only">
        {t('nav.language')}
      </label>
      <select
        id={compact ? 'lang-select-mobile' : 'lang-select'}
        value={lang}
        onChange={(e) => setLanguage(e.target.value)}
        className="bg-transparent text-xs font-medium text-inherit focus:outline-none cursor-pointer pe-1"
      >
        {languages.map((item) => (
          <option key={item.code} value={item.code}>
            {item.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
}
