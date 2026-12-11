// Escena «La alergia que llega» (design.md §14, landing #dos-mundos).
//
// Cada paso corresponde a algo que LGA hace de verdad (regla de veracidad),
// trazado desde lo que escribe el dato hasta lo que ve quien organiza:
// 1. La invitada marca «Sin gluten» al confirmar → chips de dieta del RSVP,
//    guardados en invitations.rsvp_dietary_needs (submit_rsvp_by_token).
// 2–4. Su respuesta llega al evento → el recuento de respuestas del panel
//    pasa de 7 a 8. OJO: el panel NO muestra la dieta del RSVP como alerta de
//    salud (esas salen de guest_sensitive_preferences); no lo insinúes.
// 5. Marta genera el plan con IA → botón «Generar plan completo»
//    (event_planner_context_generate). El planner solo corre si lo pide.
// 6. El postre pasa a ser sin gluten → el planner recibe rsvp_dietary_needs
//    en guestRsvpSignals (dashboard-screen.jsx) y su prompt exige respetar
//    alergias e intolerancias (backend/src/routes/ai-planner-route.js).
//    «Respuesta enviada a Marta» → el RSVP confirma que quien organiza ha
//    recibido la respuesta (rsvp_success_subtitle). No existe un «visto».
import { Icon } from "../icons";
import { ScenePauseButton } from "./ScenePauseButton";
import { useScenePlayer } from "./useScenePlayer";

// 0 reposo · 1 marca chip · 2 aparece la respuesta · 3 viaja · 4 llega al
// evento (8 de 8) · 5 Marta genera el plan con IA · 6 postre sin gluten y
// cierre (fotograma de reposo y estático)
const STEP_DURATIONS = [1100, 900, 250, 1000, 1300, 1300, 3600];

const TARGET_CHIP_KEY = "motion_allergy_chip_gluten";

function SlotLine({ visible, children, className = "" }) {
  return (
    <div
      className={`absolute inset-0 flex items-center gap-2 px-3 rounded-xl text-xs font-bold transition-all duration-500 ease-lga ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1.5 pointer-events-none"} ${className}`}
    >
      {children}
    </div>
  );
}

function CourseRow({ label, children, className = "" }) {
  return (
    <li className={`py-2 flex items-baseline gap-3 ${className}`}>
      <span className="w-16 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 truncate">{label}</span>
      {children}
    </li>
  );
}

export function AllergyScene({ t }) {
  const { containerRef, step, userPaused, canPlay, togglePause } = useScenePlayer(STEP_DURATIONS);

  const chipSelected = step >= 1;
  const tapping = step === 1;
  const pillVisible = step === 2 || step === 3;
  const pillArrived = step >= 3;
  const replyArrived = step >= 4;
  const generating = step === 5;
  const closed = step >= 6;
  const dessertAdapted = closed;

  const chips = [
    { key: "motion_allergy_chip_vegetarian", label: t("motion_allergy_chip_vegetarian") },
    { key: TARGET_CHIP_KEY, label: t("motion_allergy_chip_gluten") },
    { key: "motion_allergy_chip_lactose", label: t("motion_allergy_chip_lactose") }
  ];

  return (
    <figure ref={containerRef} className="w-full max-w-5xl mx-auto mt-14 md:mt-16 motion-reduce:[&_*]:!transition-none">
      <figcaption className="text-center mb-8">
        <p className="text-[11px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-300">{t("motion_allergy_eyebrow")}</p>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 text-balance">{t("motion_allergy_caption")}</p>
      </figcaption>

      <div
        role="img"
        aria-label={t("motion_allergy_aria")}
        className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_11rem_minmax(0,1fr)] items-center"
      >
        {/* --- Invitada (RSVP) --- */}
        <article className="w-full max-w-sm mx-auto md:mx-0 md:justify-self-end bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm p-5 flex flex-col gap-4">
          <header className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-pink-400 to-orange-400 text-white text-sm font-bold flex items-center justify-center">
              {t("motion_allergy_guest_initials")}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{t("motion_allergy_guest_name")}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{t("motion_allergy_event_meta")}</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
              <Icon name="check" className="w-3 h-3" /> {t("motion_allergy_going")}
            </span>
          </header>

          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">{t("motion_allergy_question")}</p>
            <div className="flex flex-wrap gap-2">
              {chips.map((chip) => {
                const isTarget = chip.key === TARGET_CHIP_KEY;
                const selected = isTarget && chipSelected;
                return (
                  <span
                    key={chip.key}
                    className={`relative inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300 ease-lga ${
                      selected
                        ? "bg-amber-50 dark:bg-amber-900/30 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200"
                        : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300"
                    } ${isTarget && tapping ? "scale-95" : "scale-100"}`}
                  >
                    {isTarget && (
                      <span
                        aria-hidden="true"
                        className={`absolute inset-0 rounded-full ring-4 ring-amber-300/50 dark:ring-amber-500/40 transition-all duration-700 ease-lga ${tapping ? "opacity-100 scale-110" : "opacity-0 scale-100"}`}
                      />
                    )}
                    <span className={`overflow-hidden transition-all duration-300 ease-lga ${selected ? "w-3 opacity-100" : "w-0 opacity-0"}`}>
                      <Icon name="check" className="w-3 h-3" />
                    </span>
                    {chip.label}
                  </span>
                );
              })}
            </div>
          </div>

          <p
            className={`text-[11px] font-semibold flex items-center gap-1.5 transition-all duration-500 ease-lga ${closed ? "opacity-100 translate-y-0 text-sky-700 dark:text-sky-300" : "opacity-0 translate-y-1 text-gray-400"}`}
          >
            <Icon name="check" className="w-3 h-3 shrink-0" /> <span className="truncate">{t("motion_allergy_reply_sent")}</span>
          </p>
        </article>

        {/* --- Conector: la respuesta que viaja --- */}
        <div className="relative mx-auto h-24 w-0.5 md:h-0.5 md:w-full" aria-hidden="true">
          <div className="absolute inset-0 rounded-full bg-gray-200 dark:bg-gray-700" />
          <div
            className={`absolute inset-0 rounded-full bg-amber-400 dark:bg-amber-500 origin-top md:origin-left transition-transform ease-lga ${
              pillArrived && !closed ? "scale-y-100 md:scale-x-100" : "scale-y-0 md:scale-y-100 md:scale-x-0"
            }`}
            style={{ transitionDuration: pillArrived && !closed ? "1000ms" : "400ms" }}
          />
          <span
            className={`absolute z-10 whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500 text-white text-[11px] font-bold shadow-md
              -translate-x-1/2 -translate-y-1/2 left-1/2 md:top-1/2
              ${pillArrived ? "top-full md:left-full" : "top-0 md:left-0"}
              ${pillVisible ? "opacity-100" : "opacity-0"}`}
            style={{
              transitionProperty: "top, left, opacity",
              transitionDuration: "1000ms, 1000ms, 150ms",
              transitionTimingFunction: "var(--ease-lga)"
            }}
          >
            <Icon name="check" className="w-3 h-3" /> {t("motion_allergy_chip_gluten")}
          </span>
        </div>

        {/* --- Quien organiza (menú) --- */}
        <article
          className={`w-full max-w-sm mx-auto md:mx-0 md:justify-self-start bg-white dark:bg-gray-800 border rounded-2xl shadow-sm p-5 flex flex-col gap-4 transition-all duration-500 ease-lga ${
            step === 4 ? "border-amber-300 dark:border-amber-700 shadow-md -translate-y-0.5" : "border-gray-200 dark:border-gray-700"
          }`}
        >
          <header className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 shrink-0 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
              <Icon name="utensils" className="w-4 h-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{t("motion_allergy_menu_title")}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{t("motion_allergy_menu_meta")}</p>
            </div>
          </header>

          <div className="relative h-9">
            <SlotLine visible={!replyArrived} className="bg-gray-50 dark:bg-gray-900/40 text-gray-500 dark:text-gray-400">
              <Icon name="users" className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{t("motion_allergy_status_idle")}</span>
            </SlotLine>
            <SlotLine visible={step === 4} className="bg-sky-50 dark:bg-sky-900/30 text-sky-800 dark:text-sky-200">
              <Icon name="users" className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{t("motion_allergy_status_all_in")}</span>
            </SlotLine>
            <SlotLine visible={generating} className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-200">
              <Icon name="sparkle" className="w-3.5 h-3.5 shrink-0 motion-safe:animate-pulse" /> <span className="truncate">{t("motion_allergy_status_generating")}</span>
            </SlotLine>
            <SlotLine visible={closed} className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
              <Icon name="sparkle" className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{t("motion_allergy_status_done")}</span>
            </SlotLine>
          </div>

          <ul className="flex flex-col divide-y divide-gray-100 dark:divide-gray-700/70 text-sm">
            <CourseRow label={t("motion_allergy_course_starter")}>
              <span className="min-w-0 truncate text-gray-800 dark:text-gray-100">{t("motion_allergy_starter")}</span>
            </CourseRow>
            <CourseRow label={t("motion_allergy_course_main")}>
              <span className="min-w-0 truncate text-gray-800 dark:text-gray-100">{t("motion_allergy_main")}</span>
            </CourseRow>
            <CourseRow
              label={t("motion_allergy_course_dessert")}
              className={`-mx-2 px-2 rounded-lg transition-colors duration-500 ${generating ? "bg-amber-50/80 dark:bg-amber-900/20" : "bg-transparent"}`}
            >
              <span className="relative min-w-0 flex-1 h-5">
                <span className={`absolute inset-0 truncate text-gray-800 dark:text-gray-100 transition-all duration-500 ease-lga ${dessertAdapted ? "opacity-0 -translate-y-2" : "opacity-100 translate-y-0"}`}>
                  {t("motion_allergy_dessert_before")}
                </span>
                <span className={`absolute inset-0 truncate text-gray-900 dark:text-white font-semibold transition-all duration-500 ease-lga ${dessertAdapted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}>
                  {t("motion_allergy_dessert_after")}
                </span>
              </span>
              <span
                className={`shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 transition-all duration-500 ease-lga ${dessertAdapted ? "opacity-100 scale-100" : "opacity-0 scale-90"}`}
              >
                {/* Solo el icono donde la tarjeta es estrecha (móvil y el tramo md de dos columnas):
                    el nombre del plato adaptado es el remate y no puede cortarse */}
                <span className="inline-flex items-center gap-0.5">
                  <Icon name="sparkle" className="w-2.5 h-2.5" /> <span className="hidden sm:inline md:hidden lg:inline">{t("motion_allergy_chip_gluten")}</span>
                </span>
              </span>
            </CourseRow>
          </ul>
        </article>
      </div>

      {canPlay && (
        <div className="mt-5 flex justify-center">
          <ScenePauseButton t={t} paused={userPaused} onToggle={togglePause} />
        </div>
      )}
    </figure>
  );
}
