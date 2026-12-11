import React, { useMemo, useState } from "react";
import { Icon } from "../icons";
import { ModuleToggleRow } from "../dashboard/presentational/ModuleToggleRow";
import { EVENT_MODULES_CATALOG } from "../../data/event-modules-catalog";
import { useScenePlayer } from "../motion/useScenePlayer";

// Estado inicial: mezcla de activos e inactivos para que el usuario vea ambos
// estados desde el principio (matching screenshot real).
const INITIAL_STATE = Object.freeze({
    spotify: true,
    finance: true,
    gallery: true,
    icebreaker: true,
    date_poll: false,
    venues: true,
    meals: true,
    megaphone: false,
    spaces: false,
    shared_tasks: true
});

// Claves que se auto-alternan en bucle para mostrar versatilidad.
const AUTOPLAY_ORDER = ["date_poll", "megaphone", "spaces", "gallery", "meals", "venues", "icebreaker"];
const AUTOPLAY_INTERVAL_MS = 1700;
// Dos vueltas: en la primera cada clave cambia una vez y en la segunda vuelve a
// su estado, así el ciclo termina en INITIAL_STATE (reposo del reproductor).
const STEP_DURATIONS = Array(AUTOPLAY_ORDER.length * 2).fill(AUTOPLAY_INTERVAL_MS);

// Estado de la tarjeta tras `step` ticks de autoplay.
function togglesAtStep(step) {
    const result = { ...INITIAL_STATE };
    for (let i = 0; i < step; i += 1) {
        const key = AUTOPLAY_ORDER[i % AUTOPLAY_ORDER.length];
        result[key] = !result[key];
    }
    return result;
}

// Escena interactiva (design.md §14): los interruptores son controles reales,
// así que no lleva role="img". El reproductor solo decide cuándo hay autoplay:
// en pantalla, sin movimiento reducido y sin pausa del usuario ni hover.
// Regla: el control explícito manda. Reanudar con el botón anula la pausa por
// hover, y la pausa por hover solo cuenta con ratón (en táctil no hay «salir»).
export function ModuleShowcaseCard({ t }) {
    const [hovered, setHovered] = useState(false);
    const [manualToggles, setManualToggles] = useState({});
    const { containerRef, step, playing, userPaused, canPlay, togglePause, pause } = useScenePlayer(STEP_DURATIONS, {
        restStep: 0,
        externallyPaused: hovered
    });

    const toggles = useMemo(() => ({ ...togglesAtStep(step), ...manualToggles }), [step, manualToggles]);

    const handleAutoToggle = () => {
        if (userPaused) setHovered(false);
        togglePause();
    };

    const handleToggle = (moduleKey, enabled) => {
        setManualToggles((prev) => ({ ...prev, [moduleKey]: enabled }));
        pause();
    };

    const autoBadgeClassName = "inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/30 text-[9px] font-black uppercase tracking-widest shrink-0";
    const autoBadgeContent = (
        <>
            <span className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${playing ? "animate-pulse" : ""}`} aria-hidden="true" />
            Auto
        </>
    );

    return (
        <article
            ref={containerRef}
            className="w-full max-w-md bg-white/95 dark:bg-gray-900/95 border border-black/10 dark:border-white/10 rounded-3xl shadow-2xl shadow-black/10 dark:shadow-black/40 p-5 sm:p-6 flex flex-col gap-4 backdrop-blur-xl"
            onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setHovered(true);
            }}
            onPointerLeave={() => setHovered(false)}
            aria-label={t("event_modules_section_title")}
        >
            <header className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex w-9 h-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700/30 shrink-0">
                        <Icon name="settings" className="w-4 h-4" />
                    </span>
                    <div className="flex flex-col min-w-0">
                        <h3 className="text-sm font-black text-gray-900 dark:text-white leading-tight truncate">
                            {t("event_modules_section_title")}
                        </h3>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-tight mt-0.5 line-clamp-2">
                            {t("event_modules_section_hint")}
                        </p>
                    </div>
                </div>
                {canPlay ? (
                    <button
                        type="button"
                        onClick={handleAutoToggle}
                        aria-pressed={userPaused}
                        className={`${autoBadgeClassName} cursor-pointer transition-all duration-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900`}
                    >
                        {autoBadgeContent}
                        {/* El nombre accesible empieza por el texto visible «Auto» (WCAG 2.5.3) */}
                        <span className="sr-only">: {userPaused ? t("motion_resume") : t("motion_pause")}</span>
                    </button>
                ) : (
                    <span className={autoBadgeClassName} aria-hidden="true">
                        {autoBadgeContent}
                    </span>
                )}
            </header>

            <div className="flex flex-col gap-1.5">
                {EVENT_MODULES_CATALOG.map((moduleMeta) => (
                    <ModuleToggleRow
                        key={moduleMeta.key}
                        moduleKey={moduleMeta.key}
                        label={t(moduleMeta.labelKey)}
                        hint={t(moduleMeta.hintKey)}
                        isEnabled={Boolean(toggles[moduleMeta.key])}
                        onToggle={handleToggle}
                        idPrefix="hero-module-toggle"
                        compact
                    />
                ))}
            </div>
        </article>
    );
}
