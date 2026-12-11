# Motion UI de marca — Fase 1 — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Poner la base de motion de LGA (tokens, política de movimiento reducido, reproductor de escenas y clases de animación arregladas), pasar la tarjeta del hero al reproductor y publicar la escena 1, «La alergia que llega», en los 5 idiomas.

**Architecture:** Las escenas son componentes React que usan interfaz real de LGA y se mueven con transiciones CSS de Tailwind, sin librerías nuevas en la landing. Un hook `useScenePlayer` controla los pasos: el fotograma de reposo se pinta en el prerender, la escena solo se reproduce en pantalla, se puede pausar y con movimiento reducido se queda quieta. framer-motion sigue limitado a las pantallas que ya lo cargan.

**Tech Stack:** React 18, Vite (Rolldown), Tailwind v4, `tw-animate-css` 1.4.x (nueva, solo CSS), framer-motion 12 (ya instalada).

**Spec:** `docs/superpowers/specs/2026-12-11-motion-ui-marca-design.md` (las fases 2 y 3 del §6 tendrán su propio plan).

## Global Constraints

- Todo el trabajo se hace en `frontend/`. No hay framework de tests: la verificación es `npm run lint`, `npm run i18n:check`, `npm run build` (incluye el prerender) y comprobaciones en el navegador con `javascript_tool` (spec §8).
- Easing de las escenas: `cubic-bezier(0.22, 1, 0.36, 1)`, disponible como clase `ease-lga`. Duraciones: rápido 150–200 ms, medio 300–500 ms, viaje 900–1100 ms, pausa de lectura ≥ 3 s. Sin rebotes.
- Color de señal: ámbar = «alguien necesita algo»; esmeralda = «resuelto». No se usan rojos.
- Nada del contenido público puede depender de JS para verse: el primer render (SSR/prerender) de cada escena es su fotograma de reposo.
- framer-motion **no** puede acabar en el bloque JS de la landing (`landing-screen-*.js`) ni en `index-*.js`.
- Textos visibles y `aria-label` siempre con `t("clave")` y la clave como **cadena literal** (lo exige `scripts/locale-split.mjs`). Hay que añadir cada clave a los 5 diccionarios `src/i18n/{es,ca,en,fr,it}.json`.
- Regla de veracidad: cada paso de una escena corresponde a algo que LGA hace (spec §5.1). Nada de «visto», «Bizum ✓» ni recordatorios automáticos.
- Commits: estilo del repo (`feat(motion): …`, en castellano), **sin** líneas `Co-Authored-By` ni atribución de IA.
- El repo está en iCloud: antes de cada commit, `git status --porcelain | grep " 2"` no debe devolver nada. Si devuelve algo, hay que parar y avisar.
- Rama: `git switch main && git switch -c feature/motion-fase-1`. Los cambios sin commit del prototipo (`src/components/motion/*` y el montaje DEV en `landing-screen.jsx`) pasan a esa rama y son el punto de partida de las tareas 3 y 5.

## Review Focus

1. **Traducciones largas (fr/it) a 375 px:** sin scroll horizontal y sin texto que se salga de la tarjeta; los nombres de plato se truncan con `truncate`. → Tarea 5, paso 5.
2. **Cambiar idioma o tema mientras la escena se reproduce:** el texto cambia al momento, el bucle sigue y no queda ningún paso «congelado». → Tarea 5, paso 6.
3. **El usuario activa «reducir movimiento» en el sistema con la página abierta:** la escena salta al fotograma de reposo y el botón de pausa desaparece, sin recargar. → Tarea 3, paso 4.
4. **Hidratación:** el HTML prerenderizado y el primer render del cliente coinciden; no aparece ningún aviso de *hydration mismatch* en consola. → Tarea 7, paso 3.
5. **Teclado:** el botón de pausa se alcanza con Tab, muestra un foco visible y se activa con Enter o Espacio. → Tarea 3, paso 5.

---

### Task 1: Tokens y política global de movimiento reducido

**Files:**
- Modify: `frontend/src/styles.css` (bloque `@theme` en la línea 8; bloque `@media (prefers-reduced-motion: reduce)` en las líneas ~7259–7295)
- Modify: `frontend/src/screens/dashboard-screen.jsx:403` y `:10566`
- Modify: `frontend/src/screens/public-rsvp-screen.jsx:833` y `:2074`
- Add to git: `docs/superpowers/specs/2026-12-11-motion-ui-marca-design.md`, `docs/superpowers/plans/2026-12-11-motion-ui-fase-1.md`

**Interfaces:**
- Produces: la clase Tailwind `ease-lga` (variable `--ease-lga`) y la garantía de que, con movimiento reducido, todas las animaciones y transiciones CSS duran 0,01 ms y framer-motion respeta la preferencia en el dashboard y en el RSVP.

> **Desviación del spec §5.3.2:** el spec pone `MotionConfig` en `App.jsx`. Eso metería framer-motion en el bloque principal y en la landing, y lo prohíben los §3 y §4 del propio spec. Todo lo que usa framer cuelga de `DashboardScreen` o de `PublicRsvpScreen` (comprobado: galería y locales solo se importan desde esas dos pantallas), así que el `MotionConfig` va en esas dos.

- [ ] **Step 1: Medir la línea base.** Ejecuta `npm run build` y anota el tamaño comprimido de `dist/assets/landing-screen-*.js` y de `dist/assets/index-*.js` (`gzip -c <archivo> | wc -c`). Con `npm run preview` arrancado, ejecuta `npx lighthouse http://localhost:4173/ --only-categories=performance --form-factor=mobile --output=json --quiet --chrome-flags="--headless"` y anota el LCP. Guarda las cifras en la descripción del commit de la tarea 7.
- [ ] **Step 2: Añadir el token** `--ease-lga: cubic-bezier(0.22, 1, 0.36, 1);` dentro del bloque `@theme` de `styles.css`.
- [ ] **Step 3: Sustituir el bloque de movimiento reducido** (lista de clases `.landing-*`, `.view-transition`, `.btn`…) por una regla global:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
  .landing-reveal { opacity: 1 !important; transform: none !important; }
}
```

- [ ] **Step 4: Envolver las dos pantallas.** Renombra la función interna a `DashboardScreenContent` (y `PublicRsvpScreenContent`). Exporta con el mismo nombre de siempre un envoltorio `function DashboardScreen(props)` que devuelva `<MotionConfig reducedMotion="user"><DashboardScreenContent {...props} /></MotionConfig>`. Importa `MotionConfig` desde `"framer-motion"`.
- [ ] **Step 5: Verificar.** Ejecuta `npm run lint` (OK) y `npm run build` (OK). Después, `grep -l "MotionConfig\|framer" dist/assets/landing-screen-*.js dist/assets/index-*.js` no debe devolver nada.
- [ ] **Step 6: Verificar el resultado compilado.** `grep -c "animation-duration:.01ms" dist/assets/index-*.css` ≥ 1. El bloque antiguo ya no existe: `grep -c "landing-faq-answer-wrap" src/styles.css` solo cuenta usos fuera del `@media` de movimiento reducido. Además, `grep -l "reducedMotion" dist/assets/dashboard-screen-*.js dist/assets/public-rsvp-screen-*.js` devuelve los dos archivos.
- [ ] **Step 7: Commit** (incluye el spec y este plan).

```bash
git add frontend/src/styles.css frontend/src/screens/dashboard-screen.jsx frontend/src/screens/public-rsvp-screen.jsx docs/superpowers/specs/2026-12-11-motion-ui-marca-design.md docs/superpowers/plans/2026-12-11-motion-ui-fase-1.md
git commit -m "feat(motion): token ease-lga y política global de movimiento reducido"
```

### Task 2: Arreglar las clases de animación rotas

**Files:**
- Modify: `frontend/package.json`, `frontend/package-lock.json` (`npm install tw-animate-css@^1.4.0`)
- Modify: `frontend/src/styles.css` (añadir `@import "tw-animate-css";` justo después de `@import "tailwindcss";`, más el keyframe y las utilidades de blob)
- Modify: `frontend/src/screens/landing-screen.jsx:755,1177,1233` (quitar las clases)
- Modify: `frontend/src/screens/blog-index-screen.jsx:106` (quitar las clases)
- Modify: `frontend/src/components/landing/InteractiveDemo.jsx:466` (quitar las clases)

**Interfaces:**
- Produces: las clases `animate-in fade-in slide-in-from-* zoom-in-*` funcionan en la app (modales, dashboard, `GuestAiAssistant`, toast de la landing en la línea 1331). `animate-blob`, `animation-delay-2000` y `animation-delay-4000` funcionan en `auth-screen.jsx`.

- [ ] **Step 1: Instalar** `tw-animate-css` y añadir el `@import`.
- [ ] **Step 2: Definir el blob en `styles.css`.** Añade `--animate-blob: blob 20s ease-in-out infinite;` en `@theme`, con `@keyframes blob` (traslación y escala suaves: 0 % y 100 % en reposo, 33 % `translate(24px,-36px) scale(1.06)`, 66 % `translate(-18px,16px) scale(0.95)`), y `@utility animation-delay-2000 { animation-delay: 2s; }` y `@utility animation-delay-4000 { animation-delay: 4s; }`.
- [ ] **Step 3: Quitar** `animate-in fade-in slide-in-from-bottom-8 duration-700|500` de las 3 secciones de la landing y de la del blog, y `animate-in fade-in zoom-in-95 duration-300` de `InteractiveDemo.jsx:466`. El resto de clases de esos elementos se queda igual.
- [ ] **Step 4: Verificar.** `npm run build` (OK). Después, `grep -c "slide-in-from-bottom\|--tw-enter" dist/assets/index-*.css` ≥ 1 y `grep -c "@keyframes blob\|keyframes blob" dist/assets/index-*.css` ≥ 1. Además, `grep -rn "animate-in" src/screens/landing-screen.jsx` solo devuelve la línea del toast.
- [ ] **Step 5: Verificar en el navegador.** En `/login`, `getComputedStyle(document.querySelector('.animate-blob')).animationName === "blob"`. Abre un modal del dashboard con la clase `animate-in` (por ejemplo, el de borrar) y comprueba que su `animationName` no es `"none"`.
- [ ] **Step 6: Commit**: `feat(motion): activar tw-animate-css y blob; quitar entradas en páginas prerenderizadas`.

### Task 3: Reproductor de escenas y botón de pausa

**Files:**
- Modify (parte del prototipo): `frontend/src/components/motion/useScenePlayer.js`
- Create: `frontend/src/components/motion/ScenePauseButton.jsx`
- Modify: `frontend/src/i18n/{es,ca,en,fr,it}.json` (claves `motion_pause`, `motion_resume`)

**Interfaces:**
- Produces:
  - `useScenePlayer(durations: number[], options?: { loop?: boolean = true, threshold?: number = 0.4, restStep?: number = durations.length - 1, externallyPaused?: boolean = false })` devuelve `{ containerRef, step: number, playing: boolean, userPaused: boolean, reducedMotion: boolean | null, canPlay: boolean, togglePause(): void, pause(): void }`.
  - `<ScenePauseButton t paused onToggle className? />`: botón secundario de `design.md` con `aria-pressed={paused}`, icono de pausa o de reproducción (los SVG del prototipo) y la etiqueta `t("motion_pause")` / `t("motion_resume")`.

Comportamiento (spec §5.3; se mantiene lo que ya hace el prototipo):
- `step` empieza en `restStep`.
- `reducedMotion` empieza en `null` y no hay rebobinado hasta conocerla.
- Con movimiento permitido: si `restStep` es el último paso, rebobina a 0; si no, empieza desde `restStep`. En los dos casos reproduce solo con `inView && !userPaused && !externallyPaused`.
- Con movimiento reducido, o si cambia a reducido en caliente: `step = restStep`, sin reproducción y `canPlay = false`.
- `pause()` pone `userPaused = true`.

- [ ] **Step 1: Aplicar al hook** las opciones `restStep` y `externallyPaused` y la función `pause`.
- [ ] **Step 2: Crear `ScenePauseButton`.** Clases de foco obligatorias: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900`.
- [ ] **Step 3: Añadir las claves a los 5 idiomas.** es: «Pausar animación» / «Reanudar animación»; ca: «Pausa l'animació» / «Reprèn l'animació»; en: «Pause animation» / «Resume animation»; fr: «Mettre l'animation en pause» / «Reprendre l'animation»; it: «Metti in pausa l'animazione» / «Riprendi l'animazione». `npm run i18n:check` → OK.
- [ ] **Step 4: Verificar el cambio de preferencia en caliente** (cuando la tarea 5 ya haya montado la escena; si no, sobre la escena del prototipo). Sustituye `matchMedia` por un objeto que guarde los listeners de `change`, monta la escena, dispara `change` con `matches: true` y comprueba que el DOM muestra el fotograma final y que no hay ningún botón dentro del `figure`.
- [ ] **Step 5: Verificar el teclado.** `document.activeElement` llega al botón con Tab. Con el foco puesto, `getComputedStyle(btn).boxShadow` no es `none`. `btn.dispatchEvent(new KeyboardEvent('keydown',{key:' '}))` o `.click()` cambia `aria-pressed` a `true`.
- [ ] **Step 6: Commit**: `feat(motion): useScenePlayer con reposo configurable y botón de pausa accesible`.

### Task 4: Pasar la tarjeta del hero al reproductor

**Files:**
- Modify: `frontend/src/components/landing/ModuleShowcaseCard.jsx`

**Interfaces:**
- Consumes: `useScenePlayer` y `ScenePauseButton` (tarea 3).
- Produces: la misma exportación, `ModuleShowcaseCard({ t })`; `landing-screen.jsx:821` no cambia.

Decisión del spec (§5.3.1): sigue siendo interactiva, sin `role="img"`, y su reposo es `INITIAL_STATE`.
- Usa `useScenePlayer(Array(AUTOPLAY_ORDER.length * 2).fill(1700), { restStep: 0, externallyPaused: hovered })`.
- El estado mostrado se **deriva** del paso: la clave `AUTOPLAY_ORDER[i % 7]` cambia una vez por cada tick `i < step`, empezando en `INITIAL_STATE`. Con 14 pasos, el ciclo vuelve a `INITIAL_STATE`.
- Si el usuario toca un interruptor, se guarda un mapa de cambios manuales que se aplica encima del estado derivado y se llama a `pause()`.
- La insignia «Auto» pasa a ser `<button>`, con el mismo aspecto, `aria-pressed` y `aria-label={t(paused ? "motion_resume" : "motion_pause")}`. Su punto solo late (`animate-pulse`) mientras `playing`. Si `!canPlay`, se muestra como hoy pero sin el latido y como texto, no como botón.

- [ ] **Step 1: Implementar** según lo anterior. Se elimina el `setInterval` y el estado `paused` antiguo.
- [ ] **Step 2: Verificar en el navegador.**
  - El SSR/primer render coincide con `INITIAL_STATE`: compara los `aria-checked` de `#hero-module-toggle-*` en el HTML de `npm run build` (`dist/index.html`) con `INITIAL_STATE`.
  - Con el hero en pantalla, el número de interruptores activos cambia en 2 s.
  - Al hacer scroll fuera, el DOM no cambia en 4 s.
  - Al pulsar «Auto», `aria-pressed="true"` y el DOM no cambia en 4 s.
  - Al tocar un interruptor, se queda como lo dejó el usuario y la reproducción se para.
- [ ] **Step 3: Commit**: `feat(motion): tarjeta del hero con reproductor (pausa visible, en pantalla, movimiento reducido)`.

### Task 5: Escena 1 «La alergia que llega» en producción

**Files:**
- Modify (parte del prototipo): `frontend/src/components/motion/AllergyScene.jsx`
- Modify: `frontend/src/screens/landing-screen.jsx` (montaje del prototipo después de las tarjetas de `#dos-mundos`)
- Modify: `frontend/src/i18n/{es,ca,en,fr,it}.json`

**Interfaces:**
- Consumes: `useScenePlayer`, `ScenePauseButton` (tarea 3); clase `ease-lga` (tarea 1).
- Produces: `AllergyScene({ t })`, montada sin la condición `import.meta.env.DEV`: `<AllergyScene t={t} />`.

- [ ] **Step 1: Sustituir el texto fijo por claves.** Los valores en castellano son los del prototipo; el resto de idiomas se traducen con nombres naturales en cada uno:
  - Cabecera: `motion_allergy_eyebrow` («Lo que uno cuida, el otro lo nota»), `motion_allergy_caption` («Tus invitados cuentan lo que necesitan una vez. Tú lo ves al momento, sin preguntar a nadie.»), `motion_allergy_aria` («Una invitada marca que no toma gluten al confirmar su asistencia; el aviso llega a quien organiza y el planner IA propone un postre sin gluten.»).
  - Invitada: `motion_allergy_guest_name` («Laura Martín»), `motion_allergy_guest_initials` («LM»), `motion_allergy_event_meta` («Cena de Navidad · sáb 20»), `motion_allergy_going` («Voy»), `motion_allergy_question` («¿Algo que debamos tener en cuenta?»).
  - Chips: `motion_allergy_chip_vegetarian` («Vegetariana»), `motion_allergy_chip_gluten` («Sin gluten», que usan también la píldora y la etiqueta del postre), `motion_allergy_chip_lactose` («Sin lactosa»).
  - Cierre del lado de la invitada: `motion_allergy_host_knows` («Marta ya lo sabe»).
  - Panel de quien organiza: `motion_allergy_menu_title` («Menú de la cena»), `motion_allergy_menu_meta` («8 invitados · panel de Marta»).
  - Estados del panel: `motion_allergy_status_idle` («7 de 8 han respondido»), `motion_allergy_status_alert` («Laura no toma gluten»), `motion_allergy_status_done` («El planner IA adapta el postre»).
  - Platos: `motion_allergy_course_starter` («Entrante»), `motion_allergy_starter` («Burrata con tomate»), `motion_allergy_course_main` («Principal»), `motion_allergy_main` («Risotto de setas»), `motion_allergy_course_dessert` («Postre»), `motion_allergy_dessert_before` («Tarta de queso con galleta»), `motion_allergy_dessert_after` («Tarta de almendra»).
- [ ] **Step 2: Sustituir lo provisional del prototipo.**
  - La constante `EASE` y sus clases arbitrarias pasan a `ease-lga`; el `transitionTimingFunction` inline pasa a `var(--ease-lga)`.
  - Los botones y SVG de pausa locales pasan a `<ScenePauseButton>`.
  - El chip que se marca se identifica por su clave (`"motion_allergy_chip_gluten"`), no por el texto.
  - Se quita `// SPIKE` de las cabeceras. El comentario de cabecera enumera cada paso con su base real en el producto (spec §5.1): chips `rsvp_dietary_*`, alerta de salud `event_check_health_alerts`, planner IA (`ai-planner-route.js`, regla de restricciones) y `rsvp_success_subtitle`.
- [ ] **Step 3: Montar** sin la condición DEV y quitar el comentario «SPIKE».
- [ ] **Step 4: Verificar.** `npm run lint`, `npm run i18n:check` y `npm run build` en OK. `grep -c "motion_allergy\|Marta ya lo sabe" dist/index.html` ≥ 1, es decir, el fotograma final está en el HTML prerenderizado. Además, `grep -rl "framer" dist/assets/landing-screen-*.js` no devuelve nada.
- [ ] **Step 5: Revisar las traducciones largas** (Review Focus 1). A 375 px, en `/fr` y `/it` (rutas localizadas de la landing), `document.documentElement.scrollWidth === 375`. Ningún hijo de las tarjetas de la escena tiene `scrollWidth > clientWidth`, salvo los que llevan `truncate`.
- [ ] **Step 6: Cambiar idioma y tema en marcha** (Review Focus 2). Con la escena reproduciéndose, cambia el idioma desde `Controls` y después el tema. El texto de la cabecera de la escena cambia y `step` sigue avanzando: el DOM cambia en 3 s. No hay errores en consola.
- [ ] **Step 7: Repetir las comprobaciones del prototipo.**
  - `getAnimations()` en la píldora: transición de `left` (escritorio) o `top` (móvil) de 1000 ms y de `opacity` de 150 ms.
  - La pausa congela el DOM 3 s.
  - Fuera de pantalla no avanza.
  - Con movimiento reducido simulado y la escena vuelta a montar (navega a Blog y vuelve): fotograma final estable y sin botón.
- [ ] **Step 8: Commit**: `feat(motion): escena «La alergia que llega» en la landing (5 idiomas)`.

### Task 6: Sección Motion en `design.md`

**Files:**
- Modify: `design.md` (nueva `## 14) Motion` al final; nota en `## 12) Simulator Convention`)

- [ ] **Step 1: Escribir `## 14) Motion`**, que resume el spec sin copiarlo entero:
  - idea central y firma visual (§1);
  - regla de veracidad (§5.1);
  - tabla de tokens con `ease-lga` (§5.2);
  - contrato de `useScenePlayer` y `ScenePauseButton` (§5.3, con la API de la tarea 3);
  - escenas interactivas frente a escenas `role="img"` (§5.3.1);
  - política global de movimiento reducido (§5.3.2, incluida la nota de que `MotionConfig` va en las pantallas que cargan framer y no en `App.jsx`);
  - «una escena por sección»;
  - prohibido `animate-in` en contenido prerenderizado.
- [ ] **Step 2: Añadir a §12** la excepción: las escenas de dos personas (`components/motion/*Scene.jsx`) no llevan inclinación 3D.
- [ ] **Step 3: Commit**: `docs(design): sección Motion y excepción de inclinación para escenas`.

### Task 7: Verificación final de la fase

**Files:** ninguno (solo medición; las cifras van en el mensaje del commit, que puede estar vacío).

- [ ] **Step 1: Medir tamaños.** Ejecuta `npm run build` y compara con la línea base de la tarea 1: `landing-screen-*.js` comprimido crece ≤ 6 KB (escena 1, hook y botón) e `index-*.js` no crece más de 1 KB.
- [ ] **Step 2: Medir el LCP.** Ejecuta Lighthouse en móvil sobre `npm run preview` con el mismo comando de la tarea 1: el LCP no empeora más de 100 ms respecto a la línea base. Si empeora, para e informa antes de seguir.
- [ ] **Step 3: Comprobar la hidratación** (Review Focus 4). Con `npm run preview`, carga `/` en el navegador y comprueba que `read_console_messages` no contiene «hydrat» ni «did not match».
- [ ] **Step 4: Repasar visualmente.** Captura en escritorio oscuro y en móvil claro con la escena 1 en su fotograma final, y envíaselas al usuario.
- [ ] **Step 5: Commit** solo con las cifras: `git commit --allow-empty -m "chore(motion): fase 1 verificada" -m "<tamaños antes/después y LCP antes/después>"`.
