import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

import { enTranslations, esTranslations, elTranslations } from '@color-app/shared'

// Keep <html lang> in sync with i18next both after initial LanguageDetector restore (e.g. reload)
// and on every subsequent language switch, so screen readers and browser semantics match the UI.
const syncDocumentLang = (lng?: string) => {
  if (typeof document !== 'undefined' && lng) {
    document.documentElement.lang = lng
  }
}

i18n.on('languageChanged', syncDocumentLang)

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    debug: process.env.NODE_ENV !== 'test', // Disable debug in test environment
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    },
    resources: {
      en: { translation: enTranslations },
      es: { translation: esTranslations },
      el: { translation: elTranslations }
    }
  })
  .then(() => {
    syncDocumentLang(i18n.resolvedLanguage || i18n.language)
  })
  .catch((error: unknown) => {
    console.error('i18n initialization failed', error)
  })

export default i18n
