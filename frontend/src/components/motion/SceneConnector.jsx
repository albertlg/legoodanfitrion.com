// Conector entre las dos tarjetas de una escena (design.md §14): vertical en
// móvil, horizontal desde md. La píldora viaja de un extremo al otro (1000 ms)
// y significa «queda guardado en el evento», no «se ve en directo».
export function SceneConnector({ pillVisible, pillArrived, lineFilled, pillClassName, lineClassName, children }) {
  return (
    <div className="relative mx-auto h-24 w-0.5 md:h-0.5 md:w-full" aria-hidden="true">
      <div className="absolute inset-0 rounded-full bg-gray-200 dark:bg-gray-700" />
      <div
        className={`absolute inset-0 rounded-full ${lineClassName} origin-top md:origin-left transition-transform ease-lga ${
          lineFilled ? "scale-y-100 md:scale-x-100" : "scale-y-0 md:scale-y-100 md:scale-x-0"
        }`}
        style={{ transitionDuration: lineFilled ? "1000ms" : "400ms" }}
      />
      <span
        className={`absolute z-10 whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${pillClassName} text-white text-[11px] font-bold shadow-md
              -translate-x-1/2 -translate-y-1/2 left-1/2 md:top-1/2
              ${pillArrived ? "top-full md:left-full" : "top-0 md:left-0"}
              ${pillVisible ? "opacity-100" : "opacity-0"}`}
        style={{
          transitionProperty: "top, left, opacity",
          transitionDuration: "1000ms, 1000ms, 150ms",
          transitionTimingFunction: "var(--ease-lga)"
        }}
      >
        {children}
      </span>
    </div>
  );
}
