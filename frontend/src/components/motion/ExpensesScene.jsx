// Escena «Cuentas claras» (design.md §14, landing #caracteristicas).
//
// Cada paso corresponde a algo que LGA hace de verdad (regla de veracidad,
// spec §5.4 fila 3 y §5.4.1). Modo split_tickets de
// event-finance-module-card.jsx; cálculos en event-detail-view.jsx:
// 0. Tarjeta «Finanzas del evento» sin gastos: casillas siempre visibles
//    (0,00 € · 4 personas · 0,00 € / persona), botón «Añadir gasto» (~462) y
//    los textos de lista y liquidación vacías.
// 1. El botón abre el formulario (isFormOpen). No hay foto de ticket: se
//    escribe descripción e importe. «Pagado por» viene marcado con el primer
//    participante (splitDefaultPayer, ~721), que es quien respondió más tarde.
// 2. Marta cambia «Pagado por» a Laura. Solo salen invitados con «Sí»
//    (splitParticipants, ~687); quien organiza no aparece si no se invitó.
// 3–4. «Añadir gasto» → un solo guardado (~2083): a la vez se vacían
//    descripción e importe (el formulario sigue abierto y «Pagado por» se
//    queda en Laura), aparece la fila, las casillas pasan a
//    84,00 € · 4 · 21,00 € / persona (total ÷ confirmados), la liquidación
//    (calculateDebts, ~306: voraz, NO «el menor número de pagos») da una
//    fila por deuda en orden de respuesta, y sale «Gasto añadido al evento.».
// 5–7. «Enviar por WhatsApp» abre wa.me/?text= SIN destinatario con la
//    plantilla event_expenses_settlement_share_template (sin IA): por eso el
//    destino es un borrador, no un chat. Sin estados de pago ni «Bizum ✓».
// Importes con formatSceneMoney: mismo formato por idioma que el producto.
import { interpolateText } from "../../lib/formatters";
import { Icon } from "../icons";
import { SceneConnector } from "./SceneConnector";
import { SceneFrame } from "./SceneFrame";
import { formatSceneMoney } from "./scene-money";
import { useScenePlayer } from "./useScenePlayer";

// 0 vacío · 1 formulario · 2 cambia quien pagó · 3 añade · 4 todo al día ·
// 5 pulsa WhatsApp y sale la píldora · 6 viaja · 7 borrador (reposo)
const STEP_DURATIONS = [1100, 1300, 900, 500, 2400, 250, 1000, 3600];

const AMOUNT = 84;
const PEOPLE = 4;
const PER_PERSON = AMOUNT / PEOPLE;

const PANEL = "rounded-xl border border-black/5 dark:border-white/10 bg-white/80 dark:bg-black/20 p-3 flex flex-col gap-2";
const FIELD = "w-full bg-white/90 dark:bg-black/35 border border-black/10 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-900 dark:text-white min-h-[1.875rem] truncate";
const LABEL = "text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 truncate";

export function ExpensesScene({ t, language }) {
  const { containerRef, step, userPaused, canPlay, togglePause } = useScenePlayer(STEP_DURATIONS);

  const formOpen = step >= 1;
  const formFilled = step >= 1 && step <= 3;
  const payerIsLaura = step >= 2;
  const adding = step === 3;
  const added = step >= 4;
  const sending = step === 5;
  const pillVisible = step === 5 || step === 6;
  const pillArrived = step >= 6;
  const draftVisible = step >= 7;

  const money = (value) => `${formatSceneMoney(value, language)} €`;
  const payer = t("motion_cast_laura");
  const debtors = [t("motion_cast_ana"), t("motion_cast_pau"), t("motion_cast_leo")];

  const draftText = interpolateText(t("event_expenses_settlement_share_template"), {
    event: t("motion_cast_event"),
    total: money(AMOUNT),
    perPerson: money(PER_PERSON),
    debts: debtors
      .map((name) => interpolateText(t("event_expenses_settlement_share_row"), { from: name, amount: money(PER_PERSON), to: payer }))
      .join("\n")
  });

  const fade = (visible) => `transition-all duration-500 ease-lga ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"}`;

  return (
    <SceneFrame
      t={t}
      containerRef={containerRef}
      eyebrow={t("motion_expenses_eyebrow")}
      caption={t("motion_expenses_caption")}
      ariaLabel={t("motion_expenses_aria")}
      canPlay={canPlay}
      userPaused={userPaused}
      onTogglePause={togglePause}
      eyebrowClassName="text-emerald-700 dark:text-emerald-300"
      canvasClassName="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_11rem_minmax(0,1fr)] items-center"
    >
      {/* --- Marta: Finanzas del evento --- */}
      <article className="w-full max-w-sm mx-auto md:mx-0 md:justify-self-end bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm p-4 flex flex-col gap-3">
        <header className="flex items-center gap-2 min-w-0">
          <Icon name="activity" className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{t("event_finance_title")}</p>
        </header>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700/40 px-3 py-2 flex flex-col gap-0.5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700/80 dark:text-blue-300/80 leading-tight">{t("event_expenses_total_spent_label")}</span>
            <span className="text-base font-black text-blue-700 dark:text-blue-300 leading-none tabular-nums">{money(added ? AMOUNT : 0)}</span>
          </div>
          <div className="rounded-xl bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-700/40 px-3 py-2 flex flex-col gap-0.5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700/80 dark:text-indigo-300/80 leading-tight">{t("event_expenses_people_count_label")}</span>
            <span className="text-base font-black text-indigo-700 dark:text-indigo-300 leading-none">{PEOPLE}</span>
          </div>
          <div className="col-span-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700/30 px-3 py-2 flex items-center justify-between gap-2 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/80 dark:text-emerald-300/80 leading-tight">{t("event_expenses_per_person_label")}</span>
            <span className="text-sm font-black text-emerald-700 dark:text-emerald-300 whitespace-nowrap tabular-nums">
              {interpolateText(t("event_expenses_per_person_value"), { amount: formatSceneMoney(added ? PER_PERSON : 0, language) })}
            </span>
          </div>
        </div>

        {/* Botón «Añadir gasto» y formulario ocupan la misma celda */}
        <div className="grid">
          <span
            className={`[grid-area:1/1] self-start inline-flex items-center justify-center gap-2 bg-indigo-600 text-white rounded-xl font-semibold px-4 py-2 text-xs transition-all duration-300 ease-lga ${formOpen ? "opacity-0 scale-95" : "opacity-100 scale-100"}`}
          >
            <Icon name="plus" className="w-4 h-4" /> <span className="truncate">{t("event_expenses_add_cta")}</span>
          </span>
          <div className={`[grid-area:1/1] ${PANEL} ${fade(formOpen)}`}>
            <div className="flex flex-col gap-1 min-w-0">
              <span className={LABEL}>{t("event_expenses_description_label")}</span>
              <span className={FIELD}>{formFilled ? t("motion_expenses_description") : ""}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1 min-w-0">
                <span className={LABEL}>{t("event_expenses_amount_label")}</span>
                <span className={FIELD}>{formFilled ? AMOUNT : ""}</span>
              </div>
              <div className="flex flex-col gap-1 min-w-0">
                <span className={LABEL}>{t("event_expenses_paid_by_label")}</span>
                <span className={`${FIELD} relative transition-colors duration-300 ${step === 2 ? "ring-2 ring-indigo-300 dark:ring-indigo-500/50" : ""}`}>
                  {payerIsLaura ? payer : debtors[0]}
                </span>
              </div>
            </div>
            <span
              className={`inline-flex items-center justify-center gap-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 font-semibold rounded-lg px-3 py-1.5 text-xs transition-transform duration-200 ease-lga ${adding ? "scale-95" : "scale-100"}`}
            >
              <Icon name="plus" className="w-3.5 h-3.5" /> <span className="truncate">{t("event_expenses_add_action")}</span>
            </span>
          </div>
        </div>

        <div className={PANEL}>
          <span className={LABEL}>{t("event_expenses_list_title")}</span>
          <div className="grid">
            <p className={`[grid-area:1/1] text-xs text-gray-500 dark:text-gray-400 italic ${fade(!added)}`}>{t("event_expenses_list_empty")}</p>
            <div className={`[grid-area:1/1] rounded-lg border border-black/5 dark:border-white/10 bg-white/90 dark:bg-gray-900/50 px-2.5 py-1.5 flex items-center justify-between gap-2 ${fade(added)}`}>
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{t("motion_expenses_description")}</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">{interpolateText(t("event_expenses_paid_by_value"), { name: payer })}</p>
              </div>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0 tabular-nums">{money(AMOUNT)}</span>
            </div>
          </div>
        </div>

        <div className={PANEL}>
          <div className="flex items-center gap-2 min-w-0">
            <Icon name="trend" className="w-3.5 h-3.5 shrink-0 text-purple-600 dark:text-purple-300" />
            <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{t("event_expenses_settlement_title")}</p>
          </div>
          <div className="grid">
            <p className={`[grid-area:1/1] text-xs text-gray-500 dark:text-gray-400 italic ${fade(!added)}`}>{t("event_expenses_settlement_empty")}</p>
            <ul className={`[grid-area:1/1] flex flex-col gap-1 ${fade(added)}`}>
              {debtors.map((name) => (
                <li
                  key={name}
                  className="rounded-lg border border-purple-200/70 dark:border-purple-700/30 bg-purple-50/70 dark:bg-purple-900/20 px-2.5 py-1.5 flex items-center gap-2 min-w-0 overflow-hidden"
                >
                  <span className="text-xs font-semibold text-gray-900 dark:text-white truncate flex-1 basis-0 min-w-0">{name}</span>
                  <span className="shrink-0 flex items-center gap-1 whitespace-nowrap">
                    <span className="text-xs leading-none" aria-hidden="true">💸</span>
                    <span className="text-xs font-black text-emerald-700 dark:text-emerald-300 tabular-nums">{money(PER_PERSON)}</span>
                  </span>
                  <span className="text-gray-400 dark:text-gray-500 shrink-0 font-bold text-xs" aria-hidden="true">→</span>
                  <span className="text-xs font-semibold text-gray-900 dark:text-white truncate flex-1 basis-0 min-w-0 text-right">{payer}</span>
                </li>
              ))}
            </ul>
          </div>
          <span
            className={`inline-flex items-center justify-center gap-2 bg-[#25D366] text-white rounded-lg font-semibold px-3 py-1.5 text-xs transition-all duration-200 ease-lga ${sending ? "scale-95" : "scale-100"} ${added ? "" : "opacity-60"}`}
          >
            <Icon name="message" className="w-3.5 h-3.5" /> <span className="truncate">{t("event_expenses_whatsapp_action")}</span>
          </span>
        </div>

        {/* InlineMessage «success» del producto: texto en var(--success), sin icono; se queda hasta el siguiente cambio */}
        <p className={`text-xs text-[color:var(--success)] truncate ${fade(added)}`}>{t("event_expenses_add_success")}</p>
      </article>

      {/* --- Conector: el resumen sale hacia WhatsApp --- */}
      <SceneConnector
        pillVisible={pillVisible}
        pillArrived={pillArrived}
        lineFilled={pillArrived && !draftVisible}
        pillClassName="bg-emerald-500"
        lineClassName="bg-emerald-400 dark:bg-emerald-500"
      >
        <Icon name="message" className="w-3 h-3" /> {t("motion_expenses_whatsapp_label")}
      </SceneConnector>

      {/* --- Borrador de WhatsApp (sin destinatario): burbuja neutra --- */}
      <article
        className={`w-full max-w-sm mx-auto md:mx-0 md:justify-self-start bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm p-4 flex flex-col gap-3 ${fade(draftVisible)}`}
      >
        <header className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 shrink-0 rounded-full bg-[#25D366]/15 text-[#128C4B] dark:text-[#4ade80] flex items-center justify-center">
            <Icon name="message" className="w-4 h-4" />
          </span>
          <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{t("motion_expenses_whatsapp_label")}</p>
        </header>
        <p className="rounded-xl rounded-tl-sm bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200/70 dark:border-emerald-700/30 px-3 py-2.5 text-[11px] leading-relaxed text-gray-800 dark:text-gray-100 whitespace-pre-line break-words">
          {draftText}
        </p>
      </article>
    </SceneFrame>
  );
}
