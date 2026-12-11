// Marco común de las escenas de pintura (design.md §14): antetítulo y pie,
// lienzo role="img" con su aria-label y, si se puede reproducir, el botón de
// pausa debajo (WCAG 2.2.2). Los textos llegan ya traducidos: cada escena
// escribe sus claves de forma literal (scripts/locale-split.mjs).
import { ScenePauseButton } from "./ScenePauseButton";

export function SceneFrame({
  t,
  containerRef,
  eyebrow,
  caption,
  ariaLabel,
  canPlay,
  userPaused,
  onTogglePause,
  eyebrowClassName = "",
  canvasClassName = "",
  children
}) {
  return (
    <figure ref={containerRef} className="w-full max-w-5xl mx-auto mt-14 md:mt-16 motion-reduce:[&_*]:!transition-none">
      <figcaption className="text-center mb-8">
        <p className={`text-[11px] font-bold uppercase tracking-widest ${eyebrowClassName}`}>{eyebrow}</p>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 text-balance">{caption}</p>
      </figcaption>

      <div role="img" aria-label={ariaLabel} className={canvasClassName}>
        {children}
      </div>

      {canPlay && (
        <div className="mt-5 flex justify-center">
          <ScenePauseButton t={t} paused={userPaused} onToggle={onTogglePause} />
        </div>
      )}
    </figure>
  );
}
