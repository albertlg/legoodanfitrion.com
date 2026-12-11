// Reproductor de escenas animadas de interfaz (design.md §14).
//
// - El primer render (prerender/SSR) muestra el fotograma de reposo
//   (`restStep`): el HTML tiene la escena completa y visible sin JavaScript.
// - La preferencia de movimiento reducido empieza «desconocida» (null) y no se
//   rebobina hasta conocerla, para no saltar reposo → 0 → reposo.
// - Solo reproduce con la escena en pantalla; fuera se detiene.
// - Con prefers-reduced-motion (también si cambia en caliente) se queda en el
//   reposo, sin reproducción ni botón de pausa (canPlay = false).
// - Pausa del usuario (botón, WCAG 2.2.2) y pausa externa (p. ej. hover).
import { useCallback, useEffect, useRef, useState } from "react";

// Cortes de 5 en 5 % para recalcular la visibilidad mientras se desplaza.
const OBSERVER_STEPS = Array.from({ length: 21 }, (_, index) => index / 20);

export function useScenePlayer(
  durations,
  { loop = true, threshold = 0.4, restStep = durations.length - 1, externallyPaused = false } = {}
) {
  const lastStep = durations.length - 1;
  const containerRef = useRef(null);
  const [step, setStep] = useState(restStep);
  const [inView, setInView] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(null);
  const [armed, setArmed] = useState(false);

  // Preferencia de movimiento reducido y sus cambios en caliente.
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      setReducedMotion(false);
      return undefined;
    }
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(Boolean(query.matches));
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);

  // Con la preferencia ya conocida: reposo fijo, o preparar la reproducción.
  useEffect(() => {
    if (reducedMotion === null) return;
    if (reducedMotion) {
      setStep(restStep);
      setArmed(false);
      return;
    }
    setStep(restStep === lastStep ? 0 : restStep);
    setArmed(true);
  }, [reducedMotion, restStep, lastStep]);

  // Visibilidad en pantalla.
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    // Visible = el umbral de la escena. Si la escena es tan alta que ese umbral
    // no cabe en pantalla (móvil apaisado), basta con que ocupe el 80 % de la
    // pantalla; si no, se quedaría parada en el primer paso.
    const observer = new IntersectionObserver(
      ([entry]) => {
        const viewportHeight = entry.rootBounds?.height || window.innerHeight;
        const needed = Math.min(entry.boundingClientRect.height * threshold, viewportHeight * 0.8);
        setInView(entry.isIntersecting && entry.intersectionRect.height >= needed);
      },
      { threshold: OBSERVER_STEPS }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  const playing = armed && inView && !userPaused && !externallyPaused && reducedMotion === false;

  // Avance de pasos: un único temporizador cada vez.
  useEffect(() => {
    if (!playing) return undefined;
    if (step >= lastStep && !loop) return undefined;
    const timer = window.setTimeout(() => {
      setStep((current) => (current >= lastStep ? 0 : current + 1));
    }, durations[step]);
    return () => window.clearTimeout(timer);
  }, [playing, step, lastStep, loop, durations]);

  const togglePause = useCallback(() => setUserPaused((value) => !value), []);
  const pause = useCallback(() => setUserPaused(true), []);

  return {
    containerRef,
    step,
    playing,
    userPaused,
    reducedMotion,
    canPlay: reducedMotion === false,
    togglePause,
    pause
  };
}
