// Locale de Intl para cada idioma de la app: importes y fechas con el mismo
// formato en el panel y en las escenas de la landing. Módulo sin dependencias
// para que la landing lo importe sin arrastrar nada más.
const LOCALE_BY_LANGUAGE = {
  es: "es-ES",
  ca: "ca-ES",
  en: "en-GB",
  fr: "fr-FR",
  it: "it-IT"
};

export function toIntlLocale(language) {
  return LOCALE_BY_LANGUAGE[String(language || "").trim().toLowerCase()] || "es-ES";
}
