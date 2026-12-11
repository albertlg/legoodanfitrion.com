// Escena «El planner piensa contigo» (design.md §14, landing #alternativas).
//
// Cada paso corresponde a algo que LGA hace de verdad (regla de veracidad,
// spec §5.4 fila 4 y §5.4.1). Base: host-plan-view.jsx y ai-loader.jsx.
// 0. El plan ya existe: «Tu plan de anfitrión con IA», pestaña «Menú» activa
//    con «Regenerar pestaña» (solo fuera de «Resumen»), menú A.
// 1–2. «Regenerar con IA» → una sola llamada (scope "all"): el botón dice
//    «Regenerando plan...» y sale AILoader. Su texto rota cada 2,4 s
//    (setInterval 2400) por «Preparando menú...» y «Calculando
//    ingredientes...»: una frase cada vez, sin etapas ni marcas de hecho.
//    En el producto la capa es fixed y cubre la pantalla; aquí se queda
//    dentro de la tarjeta (absolute) para no tapar la landing.
// 3. Acaba la llamada: la capa se va, el botón vuelve a «Regenerar con IA»
//    y el menú cambia. Generar no cambia de pestaña. No se enseña
//    «Sugerencias regeneradas con IA» (§5.4.1).
// 4. Marta abre «Lista de compras»: «24 ingredientes · estimado ~70€-100€»
//    (coste con e = 85: round(0,82·e)–round(1,18·e), dashboard-screen.jsx
//    ~3171), «Items: 0/24», barra al 0 %, filtros Todos/Pendientes/
//    Completados y el grupo «Verdulería».
// 5–7. Marca tres artículos uno a uno: contador, barra
//    (round(marcados / total · 100), ~3201) y filtros cambian a la vez.
import { interpolateText } from "../../lib/formatters";
import { Icon } from "../icons";
import { SceneFrame } from "./SceneFrame";
import { useScenePlayer } from "./useScenePlayer";

// 0 menú A · 1 cargador «menú» · 2 cargador «ingredientes» · 3 menú B ·
// 4 lista de compras · 5–6 marca artículos · 7 tres marcados (reposo)
const STEP_DURATIONS = [1600, 2400, 2400, 1600, 1400, 500, 500, 3600];

const TOTAL_ITEMS = 24;
const COST_MIN = 70;
const COST_MAX = 100;
const TAB_KEYS = ["overview", "menu", "shopping", "ambience", "timings", "communication", "risks"];
const COURSES = ["starter", "main", "dessert"];
const ITEMS = [1, 2, 3, 4, 5];

const PANEL = "rounded-xl bg-white/60 dark:bg-white/5 border border-black/5 dark:border-white/10 shadow-sm";

export function PlannerScene({ t }) {
  const { containerRef, step, playing, userPaused, canPlay, togglePause } = useScenePlayer(STEP_DURATIONS);

  const generating = step === 1 || step === 2;
  const loaderStep = step <= 1 ? 0 : 1;
  const menuB = step >= 3;
  const shoppingTab = step >= 4;
  const checked = step >= 7 ? 3 : step >= 6 ? 2 : step >= 5 ? 1 : 0;
  const progress = Math.round((checked / TOTAL_ITEMS) * 100);
  const activeTab = shoppingTab ? "shopping" : "menu";
  // Las animaciones infinitas del cargador también se paran con la pausa (WCAG 2.2.2)
  const loaderAnimating = generating && playing;

  // Cambio en dos tiempos: lo que sale se apaga antes de que entre lo nuevo
  const show = (visible) => `transition-opacity duration-200 ease-lga ${visible ? "opacity-100 delay-200" : "opacity-0 delay-0"}`;
  const loaderSteps = [t("ai_loader_step_preparing_menu"), t("ai_loader_step_calculating_ingredients")];

  return (
    <SceneFrame
      t={t}
      containerRef={containerRef}
      eyebrow={t("motion_planner_eyebrow")}
      caption={t("motion_planner_caption")}
      ariaLabel={t("motion_planner_aria")}
      canPlay={canPlay}
      userPaused={userPaused}
      onTogglePause={togglePause}
      eyebrowClassName="text-indigo-700 dark:text-indigo-300"
      canvasClassName="w-full"
    >
      <article className="relative w-full max-w-3xl mx-auto bg-white dark:bg-gray-900 border border-black/10 dark:border-white/10 rounded-3xl shadow-sm p-4 md:p-5 flex flex-col gap-3 overflow-hidden">
        {/* --- Cabecera del plan --- */}
        <div className="rounded-2xl bg-gradient-to-br from-blue-50/90 via-indigo-50/60 to-purple-50/90 dark:from-blue-950/30 dark:via-indigo-950/20 dark:to-purple-950/30 border border-blue-100/70 dark:border-blue-800/25 p-3 md:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-md shadow-blue-200/60 dark:shadow-blue-900/50 shrink-0">
              <Icon name="sparkle" className="w-4 h-4 text-white" />
            </span>
            <p className="text-base md:text-lg font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent leading-tight">
              {t("event_planner_title")}
            </p>
          </div>
          <span className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold py-2 px-4 rounded-xl text-xs shadow-md shadow-blue-200/50 dark:shadow-none shrink-0">
            <Icon name="sparkle" className="w-3.5 h-3.5" />
            <span>{generating ? t("event_planner_generating_all") : t("event_planner_action_regenerate")}</span>
          </span>
        </div>

        {/* --- Pestañas: una sola fila que desborda con degradado --- */}
        <div className="bg-gray-50/90 dark:bg-gray-900/90 border border-black/10 dark:border-white/10 rounded-2xl shadow-sm p-2.5 flex flex-col gap-2">
          <div className="relative overflow-hidden">
            <div className="flex flex-row gap-1 pr-8">
              {TAB_KEYS.map((key) => (
                <span
                  key={key}
                  className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-full text-[11px] font-bold shadow-sm border transition-colors duration-300 ${
                    activeTab === key
                      ? "bg-gray-800 dark:bg-white text-white dark:text-gray-900 border-gray-900 dark:border-white"
                      : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-black/10 dark:border-white/10"
                  }`}
                >
                  {t(`event_planner_tab_${key}`)}
                </span>
              ))}
            </div>
            <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-gray-50 dark:from-gray-900 to-transparent" />
          </div>
          <div className="flex items-center justify-end pt-1.5 border-t border-black/5 dark:border-white/10">
            <span className="inline-flex items-center gap-1.5 bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300 border border-purple-200 dark:border-purple-800/30 font-bold py-1 px-2.5 rounded-xl text-[11px]">
              <Icon name="sparkle" className="w-3 h-3" />
              {t("event_planner_action_regenerate_tab")}
            </span>
          </div>
        </div>

        {/* --- Contenido: menú y lista de compras ocupan la misma celda --- */}
        <div className="grid">
          <div className={`[grid-area:1/1] grid grid-cols-1 md:grid-cols-3 gap-2.5 self-start ${show(!shoppingTab)}`}>
            {COURSES.map((course) => (
              <div key={course} className={`${PANEL} p-3 flex flex-col gap-2`}>
                <p className="text-xs font-black text-gray-900 dark:text-white uppercase tracking-wide border-b border-black/5 dark:border-white/10 pb-1.5">
                  {t(`motion_planner_course_${course}`)}
                </p>
                <p className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2">
                  <span className="text-orange-400 shrink-0">•</span>
                  <span className="grid">
                    <span className={`[grid-area:1/1] leading-snug ${show(!menuB)}`}>{t(`motion_planner_menu_a_${course}`)}</span>
                    <span className={`[grid-area:1/1] leading-snug ${show(menuB)}`}>{t(`motion_planner_menu_b_${course}`)}</span>
                  </span>
                </p>
              </div>
            ))}
          </div>

          <div className={`[grid-area:1/1] flex flex-col gap-2.5 ${show(shoppingTab)}`}>
            <div className={`${PANEL} p-3 flex flex-col gap-2`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-gray-700 dark:text-gray-300">
                  {interpolateText(t("event_planner_summary_line"), { ingredients: TOTAL_ITEMS, min: COST_MIN, max: COST_MAX })}
                </p>
                <span className="px-2.5 py-1 bg-black/5 dark:bg-white/10 rounded-lg text-[10px] font-bold text-gray-700 dark:text-gray-300 tabular-nums">
                  {interpolateText(t("event_planner_shopping_items"), { count: TOTAL_ITEMS, checked })}
                </span>
              </div>
              <div className="w-full bg-black/10 dark:bg-white/10 rounded-full h-2 overflow-hidden">
                <span className="h-full block rounded-full bg-blue-500 transition-all duration-500 ease-lga" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm border bg-gray-800 dark:bg-white text-white dark:text-gray-900 border-gray-900 dark:border-white">
                {interpolateText(t("event_planner_shopping_filter_all"), { count: TOTAL_ITEMS })}
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm border bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-black/10 dark:border-white/10 tabular-nums">
                {interpolateText(t("event_planner_shopping_filter_pending"), { count: TOTAL_ITEMS - checked })}
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm border bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-black/10 dark:border-white/10 tabular-nums">
                {interpolateText(t("event_planner_shopping_filter_done"), { count: checked })}
              </span>
            </div>

            <div className={`${PANEL} p-3 flex flex-col gap-1`}>
              <p className="text-xs font-black text-gray-900 dark:text-white uppercase tracking-wider border-b border-black/5 dark:border-white/10 pb-1.5 mb-1">
                {t("motion_planner_shopping_group")}
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                {ITEMS.map((n) => {
                  const isChecked = n <= checked;
                  return (
                    <li key={n} className={`flex items-center gap-2.5 py-1 transition-opacity duration-300 ${isChecked ? "opacity-60" : ""}`}>
                      <span
                        className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center transition-colors duration-200 ${
                          isChecked ? "bg-blue-600 border-blue-600 text-white" : "bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600"
                        }`}
                      >
                        {isChecked ? <Icon name="check" className="w-3 h-3" /> : null}
                      </span>
                      <span className={`text-sm font-medium leading-snug ${isChecked ? "text-gray-500 line-through" : "text-gray-800 dark:text-gray-200"}`}>
                        {t(`motion_planner_item_${n}`)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* --- Cargador de IA, dentro de la tarjeta (nunca fixed) --- */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 z-10 flex items-center justify-center p-4 bg-black/45 dark:bg-black/60 backdrop-blur-md transition-opacity duration-300 ease-lga ${generating ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        >
          <section className="w-full max-w-xs rounded-3xl border border-white/20 dark:border-white/10 bg-white/80 dark:bg-gray-900/85 backdrop-blur-2xl shadow-2xl p-5">
            <div className="flex flex-col items-center text-center gap-3">
              <div className="relative flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-100/90 dark:bg-blue-900/30 border border-blue-200/80 dark:border-blue-700/40">
                <Icon name="sparkle" className={`w-6 h-6 text-blue-600 dark:text-blue-300 ${loaderAnimating ? "animate-pulse motion-reduce:animate-none" : ""}`} />
                {loaderAnimating ? (
                  <span className="absolute -inset-1 rounded-2xl border border-blue-400/40 dark:border-blue-500/30 animate-ping motion-reduce:animate-none" />
                ) : null}
              </div>
              <p className="text-base font-black text-gray-900 dark:text-white">{t("ai_loader_title")}</p>
              {/* Una frase cada vez: la que sale se apaga antes de que entre la siguiente */}
              <p className="grid text-sm font-semibold text-blue-700 dark:text-blue-300">
                {loaderSteps.map((text, index) => (
                  <span
                    key={index}
                    className={`[grid-area:1/1] transition-opacity duration-200 ${loaderStep === index ? "opacity-100 delay-200" : "opacity-0 delay-0"}`}
                  >
                    {text}
                  </span>
                ))}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">{t("ai_loader_hint")}</p>
            </div>
          </section>
        </div>
      </article>
    </SceneFrame>
  );
}
