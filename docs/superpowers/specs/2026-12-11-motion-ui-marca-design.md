# Motion UI de marca — escenas animadas de interfaz

Fecha: 2026-12-11 · Estado: borrador para aprobación
Prototipo de referencia: rama `spike/motion-escena-alergia` (desechable, solo dev)

## 1. Intención

Usar el movimiento como recurso de marca de LeGoodAnfitrión, no como decoración. LGA quiere transmitir **compartir, cuidar a los demás, amabilidad, comodidad del otro, gusto por lo placentero, conocimiento, modernidad y facilidad de uso**.

**Idea central: «lo que uno cuida, el otro lo nota».** Casi todos esos valores miran hacia los demás. Por eso cada escena muestra **causa y efecto entre dos personas**: un gesto del invitado llega al anfitrión, o al revés. La tarjeta actual del hero solo enseña a una persona tocando ajustes. Las escenas nuevas enseñan la relación entre personas.

**Firma visual:** un aviso pequeño (píldora) que **viaja** de una tarjeta a otra por una línea. Es el motivo que se repite en todas las escenas que conectan a dos personas. La escena 4 es la excepción: muestra a quien organiza con el planner, en una sola tarjeta y sin píldora.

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
| 2 | **Nadie persigue a nadie** | facilidad | `#como-funciona` | Derecha, «Lista de invitados» de Marta (pocas filas visibles, Pau en «Pendiente»); casillas «Invitaciones totales: 14» · «Sí 3» · «Pendiente 11» · «No 0». Izquierda, el RSVP de Pau: «¿Asistirás?» con «Sí» / «Tal vez» / «No» → elige «Sí» → pulsa «Confirmar RSVP» → «¡Asistencia confirmada!» y «Quien organiza ya ha recibido tu respuesta…» → la píldora «Sí» viaja → en la tarjeta de Marta aparece la marca «Más tarde» → **después**, en un solo paso, Pau está arriba con «Sí», las demás filas visibles muestran su estado de después y las casillas pasan a «Sí 9» · «Pendiente 3» · «No 2». Ver §5.4.1 | `public-rsvp-screen.jsx` (botones ~337, «Confirmar RSVP» ~538, `RsvpSuccessView` ~733), `submit_rsvp_by_token`, insignias `status_*`, orden por `responded_at` (`dashboard-screen.jsx` ~2737), casillas `EventKpiTile` (`event-detail-view.jsx` ~2617) |
| 3 | **Cuentas claras** | compartir | `#caracteristicas` | Izquierda, «Finanzas del evento» de Marta: botón «Añadir gasto» → se abre el formulario: «Compra supermercado» · 84 · «Pagado por» cambia a Laura → «Añadir gasto» → **en un solo paso**: aviso «Gasto añadido al evento.», fila en «Gastos registrados», casillas «Total gastado 84,00 €» · «Personas para dividir 4» · «Tocáis a: 21,00 € / persona» y «Liquidación recomendada» con tres filas («Ana 💸 21,00 € → Laura», «Pau…», «Leo…») → «Enviar por WhatsApp», la píldora viaja → derecha, un **borrador** de WhatsApp (sin destinatario) con el texto real de la plantilla. Ver §5.4.1 | `event-finance-module-card.jsx` (botón ~462, filas ~554), participantes y `splitSettlementShareText` (`event-detail-view.jsx` ~687–777), `calculateDebts` (~306) |
| 4 | **El planner piensa contigo** | conocimiento, modernidad, facilidad | `#alternativas` | Una sola tarjeta, «Tu plan de anfitrión con IA», pestaña «Menú» activa con platos de ejemplo → se pulsa «Regenerar con IA», el botón dice «Regenerando plan...» y la capa del cargador cubre la tarjeta: «Generando plan con IA», **un** texto que rota («Preparando menú...» → «Calculando ingredientes...») y la línea fija «Estamos refinando sugerencias personalizadas para tu evento.» → la capa se va y el menú muestra otros platos de ejemplo → se pulsa la pestaña «Lista de compras»: «24 ingredientes · estimado ~70€-100€», «Items: 0/24» → se marcan tres artículos: «Items: 3/24», la barra avanza y los filtros pasan a «Pendientes (21)» y «Completados (3)». Ver §5.4.1 | `components/ai-loader.jsx` (montado en `dashboard-modals.jsx` ~151), `host-plan-view.jsx` (botón ~192, pestañas, menú, lista de compras con progreso y filtros), rango de coste (`dashboard-screen.jsx` ~3171) |
| 5 | **El brindis** | gusto por lo placentero | RSVP, bloque de éxito (`public-rsvp-screen.jsx`, `rsvp_success_title`) | Al confirmar: el icono de check se convierte en dos copas que chocan, con un destello breve. **Una sola vez**, unos 1,2 s, sin bucle | Confirmación de RSVP real |

**Escena 1 (referencia):** el prototipo fija su coreografía (pasos 1100 / 900 / 250 / 1000 / 1300 / 1300 / 3600 ms), la composición (dos tarjetas; conector horizontal de 7 rem en `md` y 11 rem en `lg`, vertical en móvil) y la píldora centrada en los extremos del conector, con la opacidad transicionando a 150 ms por separado. La versión real cambia el texto fijo por `t()`.

**Personajes:** los nombres de ejemplo (Laura, Marta…) también son claves i18n, para que cada idioma use nombres naturales.

#### 5.4.1 Correcciones de la fase 2 (auditoría, 2026-12-11)

Antes de planificar las escenas 2–4 se recorrió el dato de cada paso. La versión anterior de la tabla tenía estos errores, ya corregidos arriba:

**Escena 2**
- No existe un contador «X/14». Quien organiza ve cuatro casillas: «Invitaciones totales:», «Sí», «Pendiente» y «No» (no hay casilla de «Tal vez»).
- La insignia dice «Sí», no «Confirmado». El avatar no cambia; cambia la insignia, y la lista se ordena por respuesta más reciente.
- **No hay tiempo real** (ni suscripción ni sondeo): el panel ve las respuestas al volver a cargar los datos. Por eso la marca «Más tarde» va **antes** de cualquier cambio en la tarjeta de quien organiza, y la fila y las casillas cambian a la vez, en un solo paso. No se muestran insignias cambiando una tras otra en directo.
- En el RSVP, tocar «Sí» solo elige: la respuesta se guarda al pulsar «Confirmar RSVP». La pantalla que ve el invitado después es `RsvpSuccessView` («¡Asistencia confirmada!» + «Quien organiza ya ha recibido tu respuesta…»); el texto «¡Tu respuesta ha quedado registrada! Gracias.» (`rsvp_saved`) nunca llega a verse.
- Las casillas cuentan «Tal vez» en el total pero no tienen casilla propia: la escena no usa respuestas «Tal vez», para que «Sí + Pendiente + No» sume 14.
- Regla común: la píldora viajera significa «la respuesta queda guardada en el evento», no «quien organiza lo ve en directo». La escena 1 (píldora → «8 de 8 han respondido») se queda como está: cambia una línea de estado, no una pantalla que se esté mirando. En la escena 2 la pantalla de quien organiza es la protagonista, por eso lleva la marca explícita.
- Cada invitado tiene su propio enlace. No existe un enlace común del evento, ni recordatorios automáticos (el interruptor «Recordatorios automáticos» se guarda pero nada lo envía). La escena no muestra ninguna de las dos cosas.

**Escena 3**
- No se fotografía ningún ticket: el gasto se escribe en un formulario («Descripción del gasto», «Importe (€)», «Pagado por»).
- Los importes llevan siempre dos decimales («21,00 € / persona»). El reparto es el total entre los invitados que han dicho «Sí» (más sus acompañantes).
- «Pagado por» solo ofrece invitados confirmados: quien organiza no aparece si no se ha invitado a sí mismo. Por eso paga **Laura** (invitada) y Marta (quien organiza, como en la escena 1) solo apunta el gasto. La escena usa 4 confirmados sin acompañantes (Laura, Ana, Pau, Leo) y nombres de una palabra.
- El formulario está detrás del botón «Añadir gasto» (`event_expenses_add_cta`); el envío usa `event_expenses_add_action`, con el mismo texto.
- «Pagado por» viene marcado con el primer participante, que es quien respondió más tarde. Por eso la escena enseña el cambio a Laura en el selector.
- Al añadir el gasto, la fila, las casillas y la liquidación cambian **a la vez** (un solo guardado). La escena no los escalona. Cada deuda es una fila propia, en el orden de respuesta.
- Los nombres reales llevan apellido abreviado en la liquidación («Laura G.») y completo en el mensaje. La escena usa nombres de una palabra, que son un caso real (invitado sin apellido).
- El formato del importe depende del idioma (`formatMoneyAmount` con `LOCALE_BY_LANGUAGE`, `event-detail-view.jsx` ~241): «21,00» en español, «21.00» en inglés. La escena formatea igual.
- El algoritmo es voraz: no se puede decir «el menor número de pagos».
- «Generar mensaje», «Copiar» y el campo Bizum no existen en pantalla (son claves sin uso). El botón real es «Enviar por WhatsApp», que abre `wa.me/?text=` **sin destinatario** con un texto de plantilla (sin IA). Por eso el destino de la píldora es un borrador de WhatsApp, no un chat con una persona ni una vista previa dentro de LGA.
- El borrador usa las claves reales `event_expenses_settlement_share_template` y `event_expenses_settlement_share_row` con el texto **completo** (título del evento de ejemplo, p. ej. «Cena en casa», clave `motion_*`), en letra pequeña. La plantilla escribe «21,00 €/persona» sin espacios; se respeta. Su texto incluye «Deudas (Bizums a hacer)»: es el mensaje real y se deja.
- El borrador es una burbuja de redacción neutra con la etiqueta «WhatsApp» y el texto; no imita la interfaz de WhatsApp. Lo que no aparece es ningún estado de pago («pagado», «Bizum ✓»).
- Solo quien organiza (y coanfitriones) ve las finanzas; los invitados se enteran por el mensaje.

**Escena 4**
- Los pasos de `AILoader` **no son etapas reales**: son cuatro textos que rotan cada 2,4 s durante una sola llamada a la IA. La escena enseña un solo texto a la vez, sin marcas de completado, sin barra de progreso y sin que «se unan» en nada.
- El resultado no es una tarjeta: es una vista con 7 pestañas («Resumen», «Menú», «Lista de compras», «Ambiente», «Timings», «Comunicación», «Riesgos»).
- Los platos y artículos los escribe la IA, así que su contenido en la escena es de ejemplo (claves i18n propias); los títulos, las pestañas, la línea de resumen y el contador «Items» son textos fijos del producto.
- Ya hay un plan antes de generar (un plan local por heurística), así que la escena empieza con la vista del plan llena y la regenera con el botón de cabecera «Regenerar con IA» (mismo efecto que «Generar plan completo» del modal «Contexto IA»). Generar no cambia de pestaña: la activa es la que tenía quien organiza (por defecto «Resumen»). La escena parte de «Menú» y el paso a «Lista de compras» es un clic visible.
- El cargador real es una capa a pantalla completa (fondo oscuro con desenfoque) con una tarjeta de tres líneas: título, paso que rota cada 2,4 s y la pista fija. En la escena la capa se limita a la tarjeta de la escena, con el mismo aspecto.
- La pestaña «Menú» lleva también el botón «Regenerar pestaña»; la escena lo muestra.
- Tras generar, el producto enseña «Sugerencias regeneradas con IA (versión N)» hasta el siguiente cambio de pestaña. La escena lo omite a propósito: el producto lo enseña aunque la IA falle, y en la escena no aportaría nada.
- El rango de coste es `round(0,82·e)`–`round(1,18·e)`: el ejemplo usa e = 85 → «~70€-100€».
- Generar pone los artículos marcados a 0 y el filtro en «Todos»; por eso la escena empieza la lista en «Items: 0/24».
- «24 ingredientes» y «Items: 0/24» salen del mismo número (`selectedEventShoppingTotalIngredients = selectedEventShoppingItems.length`).
- La escena no toca alergias, para no repetir la escena 1. Tampoco muestra «Señales de invitados» (bloque roto, tarea aparte) ni el mensaje «Sugerencias regeneradas con IA», que aparece aunque la IA falle.
- Marcar artículos de la lista de compras es una acción real de quien organiza (`selectedEventShoppingCheckedSet`, barra «Progreso de compra»).

**Composición.** Las escenas 2 y 3 conectan a dos personas con la píldora viajera, como la escena 1. La escena 4 es una sola tarjeta (quien organiza y el planner), sin píldora. Ninguna lleva inclinación.

**Colores.** Las escenas copian los colores del producto tal cual (la casilla «No» y el botón «No» son rojos en el producto). La regla de §5.2 «no se usan rojos» se aplica a las señales propias de las escenas (píldora, marcas, resaltados), no a la interfaz que reproducen.

**Reparto (todas las escenas).** Marta es siempre quien organiza. Laura es la invitada de la escena 1 y quien paga en la escena 3; Pau responde en la escena 2. Los nombres son claves i18n (§5.4).

**Claves.** Cada texto que es interfaz del producto reutiliza su clave real escrita de forma literal (`t("status_yes")`, `t("event_planner_tab_menu")`…), así el divisor de diccionarios la incluye en la landing y el texto no se separa del producto. Las claves nuevas `motion_*` son solo narración o contenido de ejemplo: la marca «Más tarde», nombres, platos, artículos, descripción del gasto y los `aria-label`.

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
- Fase 2: tras la auditoría (§5.4.1) se corrigen las escenas 2 y 3 y se **replantea** la escena 4 (decisión del usuario, frente a quitarla de la fase): de «los pasos del cargador se unen en una tarjeta» a «regenerar el plan → recorrerlo → marcar la lista de compras».
- Escena 3: 4 personas y 21,00 € por persona, para que la liquidación quepa en tres filas *(decisión del autor del documento)*.
- Reparto fijo: Marta organiza; Laura y Pau son invitados *(decisión del autor del documento)*.
