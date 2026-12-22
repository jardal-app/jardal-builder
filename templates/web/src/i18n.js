import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './shared/language/en.json';
import es from './shared/language/es.json';
// Labels of your modules, regenerated from jardal.json.
import modules from './shared/language/modules.generated.json';

const resources = {
  en: { translation: { ...en, ...modules } },
  es: { translation: { ...es, ...modules } }
};

i18n.use(initReactI18next).init({
  resources,
  lng: '__LANG__',
  fallbackLng: 'en',
  interpolation: { escapeValue: false }
});

export default i18n;
