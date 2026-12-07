import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function ThemeToggle({ showLabel = false }) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();

  const label = isDark ? t('nav.lightMode', 'Light') : t('nav.darkMode', 'Dark');

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className="inline-flex items-center gap-1.5 rounded-[10px] control-pill px-2.5 py-1.5 text-xs font-medium hover:border-[#007BFF] transition-colors"
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-400 shrink-0" strokeWidth={1.5} />
      ) : (
        <Moon className="w-4 h-4 text-slate-600 shrink-0" strokeWidth={1.5} />
      )}
      {showLabel && <span>{label}</span>}
    </button>
  );
}
