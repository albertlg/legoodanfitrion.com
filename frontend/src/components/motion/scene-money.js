// Importes de las escenas con el mismo formato que el producto
// (formatMoneyAmount de event-detail-view.jsx): mismo mapa de locales,
// 2 decimales y sin el símbolo «€», que pone cada texto.
const LOCALE_BY_LANGUAGE = {
  es: "es-ES",
  ca: "ca-ES",
  en: "en-GB",
  fr: "fr-FR",
  it: "it-IT"
};

export function formatSceneMoney(value, language) {
  const locale = LOCALE_BY_LANGUAGE[String(language || "").trim().toLowerCase()] || "es-ES";
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Math.max(0, Number(value) || 0));
}
