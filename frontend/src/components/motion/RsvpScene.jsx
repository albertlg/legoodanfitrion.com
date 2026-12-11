// Escena «Nadie persigue a nadie» (design.md §14, landing #como-funciona).
//
// Cada paso corresponde a algo que LGA hace de verdad (regla de veracidad,
// spec §5.4 fila 2 y §5.4.1), trazado desde lo que escribe el dato hasta lo
// que ve quien organiza:
// 0. Pau abre SU enlace (/rsvp/{public_token}: una invitación por invitado,
//    no hay enlace común) → «¿Asistirás?» con Sí / Tal vez / No
//    (public-rsvp-screen.jsx ~337–361).
// 1. Toca «Sí» → solo elige (setStatus), aún no guarda nada.
// 2. Pulsa «Confirmar RSVP» (submit_rsvp, ~538) → submit_rsvp_by_token guarda
//    status y responded_at.
// 3. Ve RsvpSuccessView (~733): «¡Asistencia confirmada!» + rsvp_success_subtitle.
//    El texto rsvp_saved nunca llega a verse; no lo uses.
// 4. La píldora viaja = «la respuesta queda guardada en el evento», no «Marta
//    lo ve en directo»: no hay tiempo real (ni .channel ni sondeo).
// 5. Marca «Más tarde» ANTES de cualquier cambio en la tarjeta de Marta.
// 6. Al volver al panel, en un solo paso: la lista se ordena por responded_at
//    (dashboard-screen.jsx ~2737), así que Pau sale arriba con «Sí»; las
//    casillas EventKpiTile (event-detail-view.jsx ~2617) cuentan 14 · 9 · 3 · 2.
//    No hay casilla de «Tal vez» y la escena no usa ese estado, para que sume.
// No se muestran recordatorios automáticos (nada los envía) ni enlace común.
import { AvatarCircle } from "../avatar-circle";
import { EventKpiTile } from "../dashboard/presentational/EventKpiTile";
import { Icon } from "../icons";
import { SceneConnector } from "./SceneConnector";
import { SceneFrame } from "./SceneFrame";
import { useScenePlayer } from "./useScenePlayer";

// 0 pregunta · 1 elige «Sí» · 2 confirma · 3 pantalla de éxito y sale la
// píldora · 4 viaja · 5 «Más tarde» · 6 lista al día (reposo y estático)
const STEP_DURATIONS = [1100, 900, 600, 250, 1000, 1200, 3600];

// Filas visibles de la lista: posición y estado antes y después. El producto
// ordena por responded_at || created_at, de más reciente a más antiguo
// (dashboard-screen.jsx ~2741): antes arriba están las cuatro invitaciones
// más nuevas, aún pendientes; después, las cuatro respuestas más recientes.
const ROWS = [
  { id: "julia", before: { pos: 0, status: "pending" }, after: { pos: 2, status: "yes" } },
  { id: "alex", before: { pos: 1, status: "pending" }, after: { pos: 3, status: "yes" } },
  { id: "pau", before: { pos: 2, status: "pending" }, after: { pos: 0, status: "yes" } },
  { id: "ines", before: { pos: 3, status: "pending" }, after: { pos: 1, status: "no" } }
];

const TILES_BEFORE = { yes: 3, pending: 11, no: 0 };
const TILES_AFTER = { yes: 9, pending: 3, no: 2 };
const TOTAL_INVITES = 14;

// Botones de respuesta con las clases del producto (public-rsvp-screen.jsx).
const CHOICE_SELECTED = {
  yes: "bg-green-50 border-green-500 text-green-700 dark:bg-green-900/30 dark:border-green-500 dark:text-green-300 ring-4 ring-green-500/20"
};
const CHOICE_IDLE = "bg-white border-transparent text-gray-600 dark:bg-black/20 dark:text-gray-400";

export function RsvpScene({ t }) {
  const { containerRef, step, userPaused, canPlay, togglePause } = useScenePlayer(STEP_DURATIONS);

  const chosen = step >= 1;
  const tapping = step === 1;
  const submitting = step === 2;
  const success = step >= 3;
  const pillVisible = step === 3 || step === 4;
  const pillArrived = step >= 4;
  const later = step >= 5;
  const updated = step >= 6;

  const names = {
    julia: t("motion_cast_julia"),
    alex: t("motion_cast_alex"),
    pau: t("motion_cast_pau"),
    ines: t("motion_cast_ines")
  };
  const statusLabel = (status) =>
    status === "yes" ? t("status_yes") : status === "no" ? t("status_no") : status === "maybe" ? t("status_maybe") : t("status_pending");
  const tiles = updated ? TILES_AFTER : TILES_BEFORE;

  const choices = [
    { key: "yes", label: t("status_yes") },
    { key: "maybe", label: t("status_maybe") },
    { key: "no", label: t("status_no") }
  ];

  return (
    <SceneFrame
      t={t}
      containerRef={containerRef}
      eyebrow={t("motion_rsvp_eyebrow")}
      caption={t("motion_rsvp_caption")}
      ariaLabel={t("motion_rsvp_aria")}
      canPlay={canPlay}
      userPaused={userPaused}
      onTogglePause={togglePause}
      eyebrowClassName="text-blue-600 dark:text-blue-400"
      canvasClassName="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_11rem_minmax(0,1fr)] items-center"
    >
      {/* --- Pau (RSVP desde su enlace) --- */}
      <article className="w-full max-w-sm mx-auto md:mx-0 md:justify-self-end bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm p-5 flex flex-col gap-4">
        <header className="flex items-center gap-3 min-w-0">
          <AvatarCircle label={names.pau} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{names.pau}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{t("motion_cast_event_meta")}</p>
          </div>
        </header>

        {/* Formulario y pantalla de éxito ocupan la misma celda: la tarjeta no salta */}
        <div className="grid">
          <div
            className={`[grid-area:1/1] flex flex-col gap-3 transition-all duration-500 ease-lga ${success ? "opacity-0 -translate-y-1 pointer-events-none" : "opacity-100 translate-y-0"}`}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              <Icon name="check" className="w-3.5 h-3.5" />
              {t("rsvp_question")}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {choices.map((choice) => {
                const selected = choice.key === "yes" && chosen;
                return (
                  <span
                    key={choice.key}
                    className={`py-2.5 px-2 rounded-xl font-black text-xs text-center border-2 shadow-sm truncate transition-all duration-300 ease-lga ${selected ? CHOICE_SELECTED.yes : CHOICE_IDLE} ${choice.key === "yes" && tapping ? "scale-95" : selected ? "scale-[1.02]" : "scale-100"}`}
                  >
                    {choice.label}
                  </span>
                );
              })}
            </div>
            <span
              className={`w-full py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-black text-sm text-center rounded-xl shadow-lg truncate transition-transform duration-200 ease-lga ${submitting ? "scale-95" : "scale-100"}`}
            >
              {t("submit_rsvp")}
            </span>
          </div>

          <div
            className={`[grid-area:1/1] flex flex-col items-center justify-center text-center gap-2 transition-all duration-500 ease-lga ${success ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"}`}
          >
            <span className="w-10 h-10 rounded-2xl bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800/30 flex items-center justify-center shadow-sm">
              <Icon name="check" className="w-5 h-5 text-green-700 dark:text-green-300" />
            </span>
            <p className="text-base font-black text-gray-900 dark:text-white">{t("rsvp_success_title")}</p>
            <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2">{t("rsvp_success_subtitle")}</p>
          </div>
        </div>
      </article>

      {/* --- Conector: la respuesta queda guardada en el evento --- */}
      <SceneConnector
        pillVisible={pillVisible}
        pillArrived={pillArrived}
        lineFilled={pillArrived && !updated}
        pillClassName="bg-emerald-500"
        lineClassName="bg-emerald-400 dark:bg-emerald-500"
      >
        <Icon name="check" className="w-3 h-3" /> {t("status_yes")}
      </SceneConnector>

      {/* --- Marta (lista de invitados) --- */}
      <article className="w-full max-w-sm mx-auto md:mx-0 md:justify-self-start bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm p-5 flex flex-col gap-4">
        <header className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 shrink-0 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 flex items-center justify-center">
            <Icon name="users" className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{t("event_detail_guest_list_title")}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{t("motion_cast_event")}</p>
          </div>
        </header>

        {/* Marca de salto de tiempo: va ANTES de que cambie nada en esta tarjeta */}
        <div className="h-6 -my-1 flex items-center">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700/40 text-amber-800 dark:text-amber-200 text-[11px] font-bold transition-all duration-500 ease-lga ${later ? "opacity-100 scale-100" : "opacity-0 scale-90"}`}
          >
            <Icon name="clock" className="w-3 h-3" /> {t("motion_rsvp_later")}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 [&_article]:p-3 [&_article]:rounded-xl">
          <EventKpiTile label={t("event_detail_total_invites")} value={TOTAL_INVITES} />
          <EventKpiTile label={t("status_yes")} value={tiles.yes} valueClassName="text-green-600 dark:text-green-400" />
          <EventKpiTile label={t("status_pending")} value={tiles.pending} valueClassName="text-yellow-600 dark:text-yellow-400" />
          <EventKpiTile label={t("status_no")} value={tiles.no} valueClassName="text-red-600 dark:text-red-400" />
        </div>

        <ul className="relative h-40">
          {ROWS.map((row) => {
            const state = updated ? row.after : row.before;
            return (
              <li
                key={row.id}
                className="absolute inset-x-0 top-0 h-10 flex items-center gap-2.5 border-b border-gray-100 dark:border-gray-700/70 transition-transform duration-500 ease-lga"
                style={{ transform: `translateY(${state.pos * 100}%)` }}
              >
                <AvatarCircle label={names[row.id]} size={28} />
                <span className="flex-1 min-w-0 text-sm font-semibold text-gray-900 dark:text-white truncate">{names[row.id]}</span>
                <span className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide border leading-none status-pill status-${state.status}`}>
                  {statusLabel(state.status)}
                </span>
              </li>
            );
          })}
        </ul>
      </article>
    </SceneFrame>
  );
}
