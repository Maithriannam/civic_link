import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { LANGUAGES, TRANSLATIONS } from '../i18n/translations';

const LanguageContext = createContext(null);

function getNested(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem('gramaconnect_lang');
    if (saved && LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
    return 'en';
  });

  const activeMeta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const dir = activeMeta.dir;
  const isRtl = dir === 'rtl';

  useEffect(() => {
    document.documentElement.lang = activeMeta.code;
    document.documentElement.dir = activeMeta.dir;
    localStorage.setItem('gramaconnect_lang', activeMeta.code);
  }, [activeMeta]);

  const setLanguage = useCallback((code) => {
    if (LANGUAGES.some((l) => l.code === code)) {
      setLangState(code);
    }
  }, []);

  const t = useCallback(
    (key, fallback) => {
      const currentDict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      const val = getNested(currentDict, key);
      if (val !== undefined) return val;
      const enVal = getNested(TRANSLATIONS.en, key);
      return enVal !== undefined ? enVal : fallback || key;
    },
    [lang]
  );

  const tStatus = useCallback(
    (status) => {
      const currentDict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      return currentDict.statuses?.[status] || TRANSLATIONS.en.statuses?.[status] || status;
    },
    [lang]
  );

  const tCategory = useCallback(
    (category) => {
      const currentDict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      return currentDict.categories?.[category] || TRANSLATIONS.en.categories?.[category] || category;
    },
    [lang]
  );

  const formatNumber = useCallback(
    (num) => {
      const n = Number(num);
      if (Number.isNaN(n)) return String(num);
      // Use consistent Western digits (latn) across technical/marketplace UIs per unslop/rtl.md
      return new Intl.NumberFormat(activeMeta.locale, { numberingSystem: 'latn' }).format(n);
    },
    [activeMeta.locale]
  );

  const formatCurrency = useCallback(
    (num) => {
      const n = Number(num);
      if (Number.isNaN(n)) return String(num);
      return `₹${new Intl.NumberFormat(activeMeta.locale, { numberingSystem: 'latn' }).format(n)}`;
    },
    [activeMeta.locale]
  );

  const formatDateLocal = useCallback(
    (dateString) => {
      if (!dateString) return '';
      return new Date(dateString).toLocaleDateString(activeMeta.locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    },
    [activeMeta.locale]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        dir,
        isRtl,
        activeMeta,
        languages: LANGUAGES,
        setLanguage,
        t,
        tStatus,
        tCategory,
        formatNumber,
        formatCurrency,
        formatDateLocal,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
