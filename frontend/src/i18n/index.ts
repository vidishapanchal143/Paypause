import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { translations } from "./resources";

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: translations.en },
    hi: { translation: translations.hi },
    gu: { translation: {} },
  },
  lng: "en",
  fallbackLng: "en",
  supportedLngs: ["en", "hi", "gu"],
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
