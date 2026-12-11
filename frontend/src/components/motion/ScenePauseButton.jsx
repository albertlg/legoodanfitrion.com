// Botón visible para pausar o reanudar una escena animada (WCAG 2.2.2).
// Estilo: botón secundario de design.md §4.
export function ScenePauseButton({ t, paused, onToggle, className = "" }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={paused}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-black/10 dark:border-white/10 bg-white hover:bg-gray-50 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900 ${className}`}
    >
      {paused ? (
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
      ) : (
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" aria-hidden="true"><path d="M4 2.5h2.5v11H4zM9.5 2.5H12v11H9.5z" fill="currentColor" /></svg>
      )}
      {paused ? t("motion_resume") : t("motion_pause")}
    </button>
  );
}
