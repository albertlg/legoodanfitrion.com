# Motion UI de marca — escenas animadas de interfaz

Fecha: 2026-12-11 · Estado: borrador para aprobación
Prototipo de referencia: rama `spike/motion-escena-alergia` (desechable, solo dev)

## 1. Intención

Usar el movimiento como recurso de marca de LeGoodAnfitrión, no como decoración. LGA quiere transmitir **compartir, cuidar a los demás, amabilidad, comodidad del otro, gusto por lo placentero, conocimiento, modernidad y facilidad de uso**.

**Idea central: «lo que uno cuida, el otro lo nota».** Casi todos esos valores miran hacia los demás. Por eso cada escena muestra **causa y efecto entre dos personas**: un gesto del invitado llega al anfitrión, o al revés. La tarjeta actual del hero solo enseña a una persona tocando ajustes. Las escenas nuevas enseñan la relación entre personas.

**Firma visual:** un aviso pequeño (píldora) que **viaja** de una tarjeta a otra por una línea. Es el motivo que se repite en todas las escenas que conectan a dos personas.

## 2. Objetivos, no objetivos y antiobjetivos

**Objetivos**
- 5 escenas animadas construidas con interfaz real de LGA (componentes React + Tailwind), traducidas a los 5 idiomas, con modo claro y oscuro.
- Una base común (reproductor de escenas, tokens de movimiento y política de movimiento reducido) que sirva para todas, incluida la tarjeta actual del hero.
- Un momento de celebración real en el producto: el «brindis» al confirmar asistencia en el RSVP.
- Una sección de motion en `design.md`, para que el sistema no dependa de este documento.

**No objetivos**
- Vídeo, Lottie, Rive o GIF.
- Animación de scroll tipo parallax o scroll-jacking.
- Rediseñar las secciones de la landing. Las escenas se insertan en las secciones que ya existen.
- Animaciones nuevas en el dashboard. Solo se arreglan las clases que no funcionan (ver §7).

**Antiobjetivos (sería un fracaso aunque funcione)**
- **Mostrar funciones que el producto no tiene.** Cada paso de cada escena debe corresponder a algo que LGA hace de verdad (ver §5.1).
- Que el contenido público dependa de JavaScript para ser visible (opacity 0 hasta que hidrate), o que empeore el LCP del hero.
- Movimiento ansioso: rebotes, parpadeos o bucles rápidos. La hospitalidad no tiene prisa.
- Ignorar `prefers-reduced-motion` o reproducir movimiento automático sin forma de pausarlo.
- Aumentar de forma notable el JS de la landing (ver §4).

## 3. Restricciones

- **Stack:** React 18, Vite, Tailwind v4 (oscuro con `@custom-variant dark` sobre `[data-theme="dark"]`), react-router v7 y un router propio.
- **Prerender:** las páginas públicas se prerenderizan (`scripts/prerender.mjs`, `entry-server.jsx`) y se hidratan. El primer render de cada escena tiene que ser válido en servidor: nada de `window` fuera de efectos.
- **i18n:** 5 idiomas (es, ca, en, fr, it). Las claves públicas se detectan buscando **cadenas literales** en el código (`scripts/locale-split.mjs`). Las claves de las escenas deben escribirse literalmente en el código o compartir un prefijo fijo. `npm run i18n:check` debe pasar.
- **Bundle:** hoy el bloque de JS de la landing no incluye framer-motion. Rolldown coloca cada librería junto a la pantalla que la usa (`vite.config.js`).
- **Accesibilidad:** WCAG 2.2.2 (pausar movimiento automático de más de 5 s) y contraste de 4.5:1 en claro y oscuro (`design.md`).
- **Repo en iCloud:** aparecen copias « 2» que rompen git. Hay que revisarlas antes de cada commit.

## 4. Enfoques considerados

| Enfoque | Ventajas | Inconvenientes |
|---|---|---|
| **A. Componentes reales + transiciones CSS + reproductor propio** *(elegido)* | Texto con `t()`, oscuro gratis, 0 KB de librerías en la landing; mismo patrón que `ModuleShowcaseCard`. Validado en el prototipo. | Las coreografías complejas (elementos compartidos) cuestan más de escribir. |
| B. framer-motion en la landing | `layoutId` y animaciones de layout facilitan el aviso viajero. | Añade una librería entera a la landing. |
| C. Vídeo / Lottie / Rive | Libertad visual total. | 5 idiomas × 2 temas = 10 versiones por escena; texto no indexable; se queda desfasado con cada cambio de interfaz. Descartado. |

**Elegido: A** para la landing. **Excepción:** el brindis (escena 5) vive en el RSVP, que ya carga framer-motion. Allí puede usarse sin coste añadido.

## 5. Diseño

### 5.1 Regla de veracidad

Cada paso de una escena tiene que poder hacerse en el producto. El prototipo lo aplicó así:
- El postre **no se cambia solo**: quien organiza genera el plan con IA («Generar plan completo») y el **planner IA** propone la alternativa. El planner recibe la dieta marcada en el RSVP (`guestRsvpSignals.dietaryNeeds`) y su prompt exige respetar alergias e intolerancias (`ai-planner-route.js`).
- **Corrección (revisión final, 2026-12-11):** la versión aprobada decía que quien organiza «ve el aviso de salud». No es cierto: la dieta del RSVP (`invitations.rsvp_dietary_needs`) no aparece en el panel; las alertas de salud salen de `guest_sensitive_preferences`. La escena ahora muestra lo que sí ocurre: la respuesta llega al evento («8 de 8 han respondido») y el plan con IA la tiene en cuenta.
- No existe «visto por el anfitrión». El RSVP real dice que quien organiza *ha recibido* la respuesta, por eso la escena dice «Respuesta enviada a Marta».

Antes de dar por buena una escena, el constructor comprueba cada paso contra el código **recorriendo el dato**: qué lo escribe, dónde se guarda y qué pantalla se lo enseña a quien organiza. Que exista una clave i18n o una función con un nombre parecido no basta. Lo anota en el comentario de cabecera del componente.

### 5.2 Tokens de movimiento

| Token | Valor | Uso |
|---|---|---|
| `ease-lga` | `cubic-bezier(0.22, 1, 0.36, 1)` | Por defecto en todas las escenas (salida suave, sin rebote) |
| rápido | 150–200 ms | Hover, aparición o desaparición de la píldora |
| medio | 300–500 ms | Cambio de estado de chips, filas y textos |
| viaje | 900–1100 ms | Recorrido de la píldora |
| pausa de lectura | ≥ 3 s | Fotograma final antes de repetir el bucle |

Color de señal: **ámbar** (`amber-*`) significa «alguien necesita algo». **Esmeralda** significa «resuelto». No se usan rojos.

### 5.3 Reproductor de escenas (`useScenePlayer`)

Contrato validado en el prototipo (`frontend/src/components/motion/useScenePlayer.js` de la rama spike):
- Recibe la duración de cada paso. Devuelve `step`, una `ref` para el contenedor, `togglePause`, `userPaused` y `canPlay`.
- **Primer render = fotograma final.** El HTML prerenderizado contiene la escena completa y visible.
- La preferencia de movimiento reducido arranca como «desconocida» (`null`). Mientras no se sabe, no se rebobina; así evitamos el salto final → 0 → final.
- Con movimiento permitido: rebobina a 0 en cliente y solo reproduce cuando al menos el 40 % de la escena está en pantalla. Fuera de pantalla se detiene.
- Con `prefers-reduced-motion: reduce`: fotograma final fijo, sin bucle y sin botón de pausa. Además, `motion-reduce:[&_*]:!transition-none` en el contenedor.
- Botón visible «Pausar animación / Reanudar animación» con `aria-pressed`, estilo de botón secundario de `design.md`.
- Accesibilidad: el lienzo de la escena lleva `role="img"` y un `aria-label` traducido que narra la escena. El botón de pausa queda fuera de ese elemento.
- El reproductor admite escenas sin bucle (`loop: false`) y escenas **interactivas**, que no llevan `role="img"` (ver §5.3.1).

#### 5.3.1 Tarjeta del hero *(decisión del autor del documento)*
- Sigue siendo interactiva: los interruptores son controles reales, sin `role="img"`.
- Usa el reproductor solo para tres cosas: el autoplay empieza en pantalla y se para fuera; con movimiento reducido no hay autoplay y queda el estado inicial (`INITIAL_STATE`); y hay una pausa visible.
- La insignia «Auto» se convierte en el botón de pausa/reanudar, con `aria-pressed` y una etiqueta traducida. La pausa al pasar el ratón y al tocar un interruptor se mantiene.
- El fotograma final de esta tarjeta es `INITIAL_STATE`, que es lo que ya se prerenderiza hoy.

#### 5.3.2 Política global de movimiento reducido *(decisión del autor del documento)*
- **CSS global** en `styles.css`. Con `prefers-reduced-motion: reduce`, en todo el sitio (incluido el dashboard): `*, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }`. Sustituye al bloque actual, que solo cubre clases `.landing-*`.
- **framer-motion:** `<MotionConfig reducedMotion="user">` en la raíz de la app (`App.jsx`), así cubre RSVP, dashboard, galería y locales.
- Los toasts también la siguen: aparecen sin desplazamiento.

### 5.4 Escenas

Cada escena es un componente en `frontend/src/components/motion/`, con una sola escena por sección.

| # | Escena | Valores | Ubicación | Pasos (resumen) | Base real en el producto |
|---|---|---|---|---|---|
| 0 | **Tarjeta del hero** (ya existe) | facilidad, modernidad | Hero | Sigue siendo interactiva (ver §5.3.1) | Módulos del evento |
| 1 | **La alergia que llega** | cuidar, comodidad del otro | `#dos-mundos`, bajo las dos tarjetas | Invitada marca «Sin gluten» → la píldora viaja → «8 de 8 han respondido» → Marta genera el plan con IA → postre sin gluten → «Respuesta enviada a Marta» | Chips `rsvp_dietary_*` → `rsvp_dietary_needs`, recuento de respuestas, planner IA (`guestRsvpSignals`) |
| 2 | **Nadie persigue a nadie** | facilidad | `#como-funciona` | Cada invitado responde desde su enlace y los avatares pasan de «pendiente» a «confirmado»; el contador sube de 3/14 a 12/14. No se mencionan recordatorios automáticos: no hay código que los envíe | RSVP por enlace, lista de invitados |
| 3 | **Cuentas claras** | compartir | `#caracteristicas` | Ticket de 84 € → «Tocáis a 14 € / persona» → liquidación automática con el menor número de pagos («Ana → Marta 14 €») → mensaje de WhatsApp listo para enviar. Sin «Bizum ✓» ni estado «pagado» por invitado: no existen en este modo | Modo de gastos compartidos (`split_tickets`) de `event-finance-module-card.jsx`; claves `event_expenses_*` |
| 4 | **El planner piensa contigo** | conocimiento, modernidad | `#alternativas` | Los pasos de `AILoader` (menú, ingredientes, riesgos, ambiente) se unen en una tarjeta de plan | Planner IA (`ai_loader_step_*`) |
| 5 | **El brindis** | gusto por lo placentero | RSVP, bloque de éxito (`public-rsvp-screen.jsx`, `rsvp_success_title`) | Al confirmar: el icono de check se convierte en dos copas que chocan, con un destello breve. **Una sola vez**, unos 1,2 s, sin bucle | Confirmación de RSVP real |

**Escena 1 (referencia):** el prototipo fija su coreografía (pasos 1100 / 900 / 250 / 1000 / 1300 / 1300 / 3600 ms), la composición (dos tarjetas; conector horizontal de 7 rem en `md` y 11 rem en `lg`, vertical en móvil) y la píldora centrada en los extremos del conector, con la opacidad transicionando a 150 ms por separado. La versión real cambia el texto fijo por `t()`.

**Personajes:** los nombres de ejemplo (Laura, Marta…) también son claves i18n, para que cada idioma use nombres naturales.

### 5.5 Inclinación 3D (`design.md` §12)

Las escenas de dos personas son diagramas narrativos, no maquetas de una pantalla. **No llevan inclinación.** La tarjeta del hero y `InteractiveDemo` la mantienen. Hay que añadir esta excepción a §12.

### 5.6 Sección nueva en `design.md`

Añadir una sección «Motion» con lo siguiente: la idea central, la regla de veracidad (§5.1), los tokens (§5.2), el contrato del reproductor (§5.3), la regla de «una escena por sección», la excepción a la inclinación y la política global de movimiento reducido.

## 6. Orden de entrega

1. **Base y piloto:** tokens + `useScenePlayer` + sección en `design.md` + tarjeta del hero pasada al reproductor + escena 1 en los 5 idiomas + clases rotas (§7).
2. **Escenas 2–4.**
3. **El brindis** en el RSVP.

Cada fase puede salir a producción por separado.

## 7. Clases de animación que no funcionan

Las clases `animate-in fade-in slide-in-from-* zoom-in-*` aparecen en 13 archivos, y `animate-blob` en el login. No hacen nada porque ningún plugin las define. Hay que decidir cada caso:
- **Páginas públicas prerenderizadas** (sección del hero y cabeceras de la landing, cabecera del índice del blog, `InteractiveDemo`): **quitar las clases.** El contenido debe verse desde el HTML, y la sección del hero envuelve la imagen que marca el LCP.
- **App (modales, dashboard, `GuestAiAssistant`):** activarlas con `tw-animate-css`, el sucesor para Tailwind v4 de `tailwindcss-animate`, que usa los mismos nombres de clase. Solo se carga en CSS y respeta el movimiento reducido con la política global.
- **`animate-blob` (login):** definir un keyframe lento (unos 20 s) y desactivarlo con movimiento reducido.

## 8. Cómo se verifica

No hay framework de tests en el frontend. Para cada escena:
- `npm run lint` y `npm run i18n:check` en verde.
- Navegador, escritorio en oscuro y móvil en claro: sin scroll horizontal y sin textos cortados en los 5 idiomas (francés e italiano son los más largos).
- Medido por código, como en el prototipo:
  - transiciones esperadas (`getAnimations()`);
  - la pausa congela el DOM;
  - fuera de pantalla no avanza;
  - con `matchMedia` simulado como reducido y la escena vuelta a montar, se ve el fotograma final, estable y sin botón.
- Prerender: el HTML generado de `/` contiene el texto del fotograma final de cada escena.
- LCP del hero: no empeora respecto a antes del cambio (Lighthouse, móvil).
- Peso: el JS de la landing crece poco (como referencia, menos de unos 4 KB comprimidos por escena).

## 9. Lo que queda al constructor

- La coreografía exacta de las escenas 2–4: número de pasos y duraciones, dentro de los tokens de §5.2.
- La forma de los iconos de copas del brindis, sea SVG propio o composición de `Icon`.
- Si `useScenePlayer` admite escenas sin bucle (el brindis puede no usarlo).
- La estructura interna de los componentes y si se reutilizan piezas de `dashboard/presentational`.

## 10. Decisiones tomadas en la conversación

- Ruta A (componentes reales + CSS + reproductor propio), validada con el prototipo de la escena 1.
- Escena 3: «ticket y liquidación» (elegida frente a «precio fijo y pagados», que transmitía control más que compartir).
