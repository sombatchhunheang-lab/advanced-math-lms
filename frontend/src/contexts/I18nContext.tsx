import React, { createContext, useContext, useEffect, useState } from 'react';
import { Lang, translations } from '../i18n/translations';

interface I18nContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  t: (key: string) => string;
  bi: (en: string | undefined | null, km: string | undefined | null) => string;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (k) => k,
  bi: (en, km) => en || km || '',
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('math_lms_lang');
    return saved === 'km' ? 'km' : 'en';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem('math_lms_lang', lang);
  }, [lang]);

  const setLang = (l: Lang) => setLangState(l);
  const toggleLang = () => setLangState((prev) => (prev === 'en' ? 'km' : 'en'));
  const t = (key: string) => translations[lang][key] || translations.en[key] || key;
  const bi = (en?: string | null, km?: string | null) => {
    if (lang === 'km') return km || en || '';
    return en || km || '';
  };

  return <I18nContext.Provider value={{ lang, setLang, toggleLang, t, bi }}>{children}</I18nContext.Provider>;
};

export const useI18n = () => useContext(I18nContext);
