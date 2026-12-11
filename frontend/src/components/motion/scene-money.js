// Importes de las escenas con el mismo formato que el producto
// (formatMoneyAmount de event-detail-view.jsx): mismo locale (toIntlLocale),
// 2 decimales y sin el símbolo «€», que pone cada texto.
import { toIntlLocale } from "../../lib/intl-locale";

export function formatSceneMoney(value, language) {
  const locale = toIntlLocale(language);
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Math.max(0, Number(value) || 0));
}
