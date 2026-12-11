# Motion UI de marca — Fase 2 — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar en la landing las escenas 2 («Nadie persigue a nadie»), 3 («Cuentas claras») y 4 («El planner piensa contigo») en los 5 idiomas, fieles al producto tal como fija la spec tras la auditoría.

**Architecture:** Igual que la escena 1. Cada escena es un componente React con interfaz real de LGA, se mueve con transiciones CSS (`ease-lga`) y la controla `useScenePlayer`. Primero se extraen de `AllergyScene` dos piezas comunes (marco de escena y conector con píldora) sin cambiar su HTML. Después cada escena se monta al final de su sección. Los textos que son interfaz del producto reutilizan sus claves reales; las claves nuevas `motion_*` son solo narración y contenido de ejemplo.

**Tech Stack:** React 18, Vite (Rolldown), Tailwind v4. Ninguna dependencia nueva.

**Spec:** `docs/superpowers/specs/2026-12-11-motion-ui-marca-design.md`: §5.4 (tabla, filas 2–4) y **§5.4.1**, que es la referencia de veracidad de esta fase. La fase 3 (el brindis) tendrá su propio plan.

## Global Constraints

- Todo el código vive en `frontend/`. No hay framework de tests. La verificación es `npm run lint`, `npm run i18n:check`, `npm run build` (incluye el prerender) y comprobaciones en el navegador con `javascript_tool` (spec §8).
- **Tokens de movimiento:** clase `ease-lga`. Rápido 150–200 ms, medio 300–500 ms, viaje 900–1100 ms, pausa de lectura ≥ 3 s. Sin rebotes.
- **Colores:** las señales propias de la escena (píldora, marca «Más tarde», resaltados) usan ámbar para «alguien necesita algo» y esmeralda para «resuelto», nunca rojo. La interfaz que se reproduce copia los colores del producto, rojo incluido (spec §5.4.1, «Colores»).
- **Sin JS no se pierde nada:** el primer render (SSR/prerender) es el fotograma de reposo, que es el **último** paso de cada escena. Nada de `window` fuera de efectos.
- **Nada de framer-motion** en `landing-screen-*.js` ni en `index-*.js`. Ningún elemento de escena usa `position: fixed`.
- **Textos y `aria-label`:** siempre `t("clave")` con la clave como cadena literal (`scripts/locale-split.mjs`). Las claves de producto se reutilizan tal cual (lista en cada tarea). Cada clave `motion_*` nueva entra en los 5 diccionarios `src/i18n/{es,ca,en,fr,it}.json`, con nombres naturales en cada idioma.
- **Reparto:** Marta organiza; Laura, Pau, Ana y Leo son invitados (spec §5.4.1). Las claves compartidas son `motion_cast_*` (tarea 2).
- **Veracidad:** cada componente abre con un comentario de cabecera que enumera sus pasos y la base real de cada uno (archivo y línea), como `AllergyScene`. Prohibido: tiempo real, enlace común del evento, recordatorios, foto de ticket, «mínimo de pagos», estados de pago, IA en el mensaje de gastos, etapas del cargador que se completan.
- **Peso:** cada escena añade como mucho unos 4 KB comprimidos a `landing-screen-*.js` (spec §8). `index-*.js` no crece más de 1 KB.
- **Commits:** estilo del repo (`feat(motion): …`, en castellano), **sin** `Co-Authored-By` ni atribución de IA. Antes de cada commit, `git status --porcelain | grep " 2"` no devuelve nada; si devuelve algo, hay que parar y avisar.
- **Rama:** `feature/motion-fase-2`, ya creada desde `main` (8ba9c41).

## Review Focus

1. **Textos largos (fr/it) a 375 px y en el tramo `md` (768–1023 px):** sin scroll horizontal y sin texto cortado, salvo los elementos con `truncate`. Los más arriesgados son el subtítulo de éxito del RSVP, «Personas para dividir», los filtros de la lista de compras y la fila de pestañas del plan. → Pasos de verificación de las tareas 2, 3 y 4.
2. **Importes por idioma:** «21,00 €» en es/ca/fr/it y «21.00 €» en en, en la casilla, en las filas y en el borrador. El prerender y el cliente formatean igual, sin aviso de hidratación. → Tarea 3.
3. **Cargador de la escena 4 contenido en la tarjeta:** cubre solo la tarjeta de la escena, nunca la página, y no captura el foco ni el scroll. → Tarea 4.
4. **Varias escenas en pantalla a la vez:** cada una se reproduce solo con el 40 % visible. Con dos visibles en un monitor alto, las dos avanzan sin saltos; al salir de pantalla se detienen. → Tarea 5.
5. **Movimiento reducido:** las tres escenas nuevas muestran su fotograma final estable, sin botón de pausa, también si la preferencia cambia con la página abierta. → Tarea 5.

---

### Task 1: Piezas comunes `SceneFrame` y `SceneConnector`

**Files:**
- Create: `frontend/src/components/motion/SceneFrame.jsx`
- Create: `frontend/src/components/motion/SceneConnector.jsx`
- Modify: `frontend/src/components/motion/AllergyScene.jsx`

**Interfaces:**
- Consumes: `useScenePlayer` (devuelve `containerRef`, `step`, `userPaused`, `canPlay`, `togglePause`) y `ScenePauseButton({ t, paused, onToggle })`, de la fase 1.
- Produces:
  - `SceneFrame({ t, containerRef, eyebrow, caption, ariaLabel, canPlay, userPaused, onTogglePause, eyebrowClassName, canvasClassName, children })`. Renderiza `<figure ref>` con `figcaption` (antetítulo y pie), el lienzo `<div role="img" aria-label className={canvasClassName}>{children}</div>` y, si `canPlay`, el `ScenePauseButton` centrado debajo. `eyebrow`, `caption` y `ariaLabel` llegan ya traducidos, porque la clave debe ser literal en cada escena. `eyebrowClassName` permite el color del antetítulo (en la escena 1, ámbar).
  - `SceneConnector({ pillVisible, pillArrived, lineFilled, pillClassName, lineClassName, children })`. Es el conector de `AllergyScene` (líneas ~131–152): vertical en móvil y horizontal desde `md`. La píldora viaja de un extremo al otro en 1000 ms (`top`/`left`) y su opacidad cambia en 150 ms. `children` es el contenido de la píldora. `pillClassName` y `lineClassName` dan el color (en la escena 1, `bg-amber-500` y `bg-amber-400 dark:bg-amber-500`).

- [ ] **Step 1: Guardar la línea base.** Ejecuta `npm run build` en `frontend/`. Copia en `/tmp/lga-scene1-before.html` el `<figure>` de la escena 1 extraído de `dist/index.html` (desde el `<figure` que contiene `motion_allergy` o el antetítulo en castellano, «Lo que uno cuida», hasta su `</figure>`).
- [ ] **Step 2: Extraer las dos piezas y usarlas en `AllergyScene`**, con las mismas clases, el mismo orden de atributos y los mismos estilos inline.
- [ ] **Step 3: Comprobar que no cambia nada.** Ejecuta `npm run build`, extrae otra vez el `<figure>` y compáralo con `diff`. Expected: **sin diferencias**. Si las hay, ajusta las piezas hasta que no las haya.
- [ ] **Step 4:** `npm run lint`. Expected: sin errores.
- [ ] **Step 5: Commit**: `refactor(motion): marco y conector comunes para las escenas`.

### Task 2: Escena 2 «Nadie persigue a nadie» en `#como-funciona`

**Files:**
- Create: `frontend/src/components/motion/RsvpScene.jsx`
- Modify: `frontend/src/screens/landing-screen.jsx`: importar la escena y montarla al final de `#como-funciona`, después del `<ol>` de `HOW_ITEMS` (~línea 1028).
- Modify: `frontend/src/i18n/{es,ca,en,fr,it}.json`

**Interfaces:**
- Consumes: `SceneFrame`, `SceneConnector` (tarea 1); `useScenePlayer`.
- Produces: `RsvpScene({ t })` y las claves `motion_cast_*`, que reutilizan las tareas 3 y 4.

- [ ] **Step 1: Claves nuevas** (valores en castellano; el resto de idiomas con nombres naturales):
  - Reparto compartido: `motion_cast_host` («Marta»), `motion_cast_laura` («Laura»), `motion_cast_pau` («Pau»), `motion_cast_ana` («Ana»), `motion_cast_leo` («Leo»), `motion_cast_ines` («Inés»), `motion_cast_julia` («Júlia»), `motion_cast_alex` («Álex»), `motion_cast_event` («Cena en casa»), `motion_cast_event_meta` («Cena en casa · sáb 20»).
  - Escena: `motion_rsvp_eyebrow` («Nadie persigue a nadie»), `motion_rsvp_caption` («Cada invitado responde desde su propio enlace. Cuando vuelves al panel, la lista ya está al día.»), `motion_rsvp_aria` («Pau confirma su asistencia desde su enlace. Más tarde, la lista de Marta ya muestra su respuesta arriba y casi todos han contestado: 9 sí, 3 pendientes y 2 no.»), `motion_rsvp_later` («Más tarde»).
- [ ] **Step 2: Claves de producto que se reutilizan:** `rsvp_question`, `status_yes`, `status_maybe`, `status_no`, `status_pending`, `submit_rsvp`, `rsvp_success_title`, `rsvp_success_subtitle`, `event_detail_guest_list_title`, `event_detail_total_invites`.
- [ ] **Step 3: Componente.** La composición es la de la escena 1: a la izquierda la tarjeta del RSVP de Pau, en el centro el conector y a la derecha la tarjeta «Lista de invitados» de Marta. Pasos y duraciones:

  | Paso | Duración | Izquierda (Pau) | Conector | Derecha (Marta) |
  |---|---|---|---|---|
  | 0 | 1100 | `motion_cast_event_meta`, «¿Asistirás?» con «Sí» / «Tal vez» / «No» sin elegir | vacío | Filas en orden: Júlia «Sí», Álex «Sí», Pau «Pendiente», Inés «Pendiente». Casillas: «Invitaciones totales:» 14 · «Sí» 3 · «Pendiente» 11 · «No» 0 |
  | 1 | 900 | «Sí» elegido (efecto de toque) | — | igual |
  | 2 | 600 | «Confirmar RSVP» pulsado | — | igual |
  | 3 | 250 | `RsvpSuccessView` en miniatura: «¡Asistencia confirmada!» y el subtítulo (`line-clamp-2`) | aparece la píldora «✓ Sí» (esmeralda) | igual |
  | 4 | 1000 | igual | la píldora viaja | igual |
  | 5 | 1200 | igual | píldora oculta | aparece la marca ámbar «Más tarde» en la cabecera de la tarjeta |
  | 6 | 3600 (reposo) | igual | — | **en un solo paso:** filas Pau «Sí», Inés «No», Júlia «Sí», Álex «Sí»; casillas 14 · 9 · 3 · 2; la marca sigue visible |

  - Las insignias y los botones copian los colores del producto (`event-detail-view.jsx` ~2617–2620 y `public-rsvp-screen.jsx` ~337–361).
  - Las filas se mueven con una transición de `transform` (orden nuevo en el paso 6). Si eso complica el SSR, basta un fundido cruzado entre las dos listas.
  - Cabecera de veracidad: enumera los 7 pasos con su base en el producto, tal como recoge la fila 2 de §5.4 y §5.4.1, y la regla de la marca «Más tarde».
- [ ] **Step 4: Montar** `<RsvpScene t={t} />` al final de `#como-funciona`.
- [ ] **Step 5: Verificar.**
  - `npm run lint`, `npm run i18n:check` y `npm run build`. Expected: OK.
  - `grep -c "Más tarde" dist/index.html` → ≥ 1. El fotograma final está en el prerender.
  - `grep -rl framer dist/assets/landing-screen-*.js` → nada.
- [ ] **Step 6: Comprobar en el navegador** (`npm run preview`, con `/` y `/fr/` usando barra final).
  - En `#como-funciona`, el texto de la tarjeta de Marta cambia en este orden: casillas «3» → marca «Más tarde» → casillas «9». La fila de Pau dice «Pendiente» antes de la marca y «Sí» solo después.
  - Review Focus 1 a 375 px y a 900 px en `/fr/` e `/it/`: `document.documentElement.scrollWidth` es igual al ancho de la ventana, y ningún hijo de la escena tiene `scrollWidth > clientWidth`, salvo los que llevan `truncate` o `line-clamp`.
- [ ] **Step 7: Commit**: `feat(motion): escena «Nadie persigue a nadie» en la landing (5 idiomas)`.

### Task 3: Escena 3 «Cuentas claras» en `#caracteristicas`

**Files:**
- Create: `frontend/src/components/motion/ExpensesScene.jsx`
- Create: `frontend/src/components/motion/scene-money.js`
- Modify: `frontend/src/screens/landing-screen.jsx`: importar la escena y montarla al final de `#caracteristicas`, antes de su `</section>` (~línea 944), como `<ExpensesScene t={t} language={language} />`.
- Modify: `frontend/src/i18n/{es,ca,en,fr,it}.json`

**Interfaces:**
- Consumes: `SceneFrame`, `SceneConnector`, `useScenePlayer`; las claves `motion_cast_*` (tarea 2); `interpolateText(template, values)` de `src/lib/formatters.js`.
- Produces:
  - `formatSceneMoney(value: number, language: string): string`. Usa el mismo mapa de locales que el producto (`es-ES`, `ca-ES`, `en-GB`, `fr-FR`, `it-IT`; por defecto `es-ES`; ver `event-detail-view.jsx` ~148) e `Intl.NumberFormat` con 2 decimales. Devuelve el número sin «€», igual que `formatMoneyAmount`.
  - `ExpensesScene({ t, language })`.

- [ ] **Step 1: Comprobar `formatSceneMoney`.** En `node --input-type=module`, importa la función y comprueba:
  - `formatSceneMoney(21, "es") === "21,00"`;
  - `formatSceneMoney(84, "en") === "84.00"`;
  - `formatSceneMoney(21, "xx") === "21,00"`.

  Expected antes de implementarla: falla, porque el módulo no existe. Después: las tres comprobaciones son ciertas.
- [ ] **Step 2: Claves nuevas.** `motion_expenses_eyebrow` («Cuentas claras»), `motion_expenses_caption` («Apuntas lo que pagó cada uno y LGA calcula quién debe a quién. El mensaje para el grupo sale hecho.»), `motion_expenses_aria` («Marta apunta una compra de 84 euros pagada por Laura. Entre cuatro personas tocan a 21 euros: Ana, Pau y Leo deben 21 euros a Laura, y el resumen se envía por WhatsApp.»), `motion_expenses_description` («Compra supermercado»), `motion_expenses_whatsapp_label` («WhatsApp»).
- [ ] **Step 3: Claves de producto que se reutilizan:**
  - Tarjeta: `event_finance_title`, `event_expenses_add_cta`, `event_expenses_list_empty`, `event_expenses_settlement_empty`.
  - Formulario: `event_expenses_description_label`, `event_expenses_amount_label`, `event_expenses_paid_by_label`, `event_expenses_add_action`, `event_expenses_add_success`.
  - Lista y resumen: `event_expenses_list_title`, `event_expenses_paid_by_value`, `event_expenses_total_spent_label`, `event_expenses_people_count_label`, `event_expenses_per_person_label`, `event_expenses_per_person_value`.
  - Liquidación y mensaje: `event_expenses_settlement_title`, `event_expenses_whatsapp_action`, `event_expenses_settlement_share_template`, `event_expenses_settlement_share_row`.
- [ ] **Step 4: Componente.** Antes de escribirlo, lee el estado vacío y el estado con gastos del modo `split_tickets` en `frontend/src/screens/dashboard/modules/event-finance-module-card.jsx`: el botón ~462, la lista ~173–212 y la liquidación ~537–588. La escena reproduce ese orden y esas etiquetas. A la izquierda va la tarjeta «Finanzas del evento», en el centro el conector y a la derecha el borrador.

  | Paso | Duración | Izquierda (Marta) | Conector / derecha |
  |---|---|---|---|
  | 0 | 1100 | Estado vacío: botón «Añadir gasto», «Aún no has añadido gastos.» | borrador oculto |
  | 1 | 1300 | Formulario abierto: «Compra supermercado» · `84` · «Pagado por» = Ana (el primer participante) | — |
  | 2 | 900 | «Pagado por» cambia a Laura | — |
  | 3 | 500 | «Añadir gasto» pulsado | — |
  | 4 | 2400 | **En un solo paso:** aviso «Gasto añadido al evento.», fila «Compra supermercado · Pagado por Laura · 84,00 €», casillas «Total gastado» 84,00 € · «Personas para dividir» 4 · «Tocáis a:» «21,00 € / persona», «Liquidación recomendada» con tres filas en este orden: Ana 💸 21,00 € → Laura, Pau…, Leo… | — |
  | 5 | 250 | «Enviar por WhatsApp» pulsado | aparece la píldora (esmeralda, icono de enviar) |
  | 6 | 1000 | igual | la píldora viaja |
  | 7 | 3600 (reposo) | igual | burbuja neutra con la etiqueta «WhatsApp» y el texto **completo**: `interpolateText(t("event_expenses_settlement_share_template"), …)`, con `event = t("motion_cast_event")`, `total`/`perPerson` = `formatSceneMoney(…) + " €"` y `debts` = tres líneas `event_expenses_settlement_share_row`; `whitespace-pre-line`, letra pequeña |

  - Los importes salen todos de `formatSceneMoney`, sin cifras escritas a mano.
  - El aviso del paso 4 dura lo mismo que en el producto si allí desaparece; si allí se queda, también se queda aquí.
  - Cabecera de veracidad: los 8 pasos y su base (§5.4 fila 3 y §5.4.1).
- [ ] **Step 5: Montar** la escena en `#caracteristicas`, pasándole `language`.
- [ ] **Step 6: Verificar.**
  - `npm run lint`, `npm run i18n:check` y `npm run build`. Expected: OK.
  - `grep -c "Liquidación de gastos" dist/index.html` → ≥ 1.
  - El HTML de `/en/` contiene «84.00».
  - `grep -rl framer dist/assets/landing-screen-*.js` → nada.
- [ ] **Step 7: Comprobar en el navegador.**
  - En `/en/`, la escena enseña «84.00» en la casilla y en el borrador, y la consola no tiene avisos de hidratación (Review Focus 2).
  - Review Focus 1 en `/fr/` e `/it/` a 375 px y a 900 px, con la misma prueba que la tarea 2.
- [ ] **Step 8: Commit**: `feat(motion): escena «Cuentas claras» en la landing (5 idiomas)`.

### Task 4: Escena 4 «El planner piensa contigo» en `#alternativas`

**Files:**
- Create: `frontend/src/components/motion/PlannerScene.jsx`
- Modify: `frontend/src/screens/landing-screen.jsx`: importar la escena y montarla al final de `#alternativas`, antes de su `</section>` (~línea 1080).
- Modify: `frontend/src/i18n/{es,ca,en,fr,it}.json`

**Interfaces:**
- Consumes: `SceneFrame`, `useScenePlayer`, `interpolateText`. No usa `SceneConnector`: es una sola tarjeta, sin píldora.
- Produces: `PlannerScene({ t })`.

- [ ] **Step 1: Claves nuevas.**
  - Cabecera de la escena: `motion_planner_eyebrow` («El planner piensa contigo»), `motion_planner_caption` («Pides el plan a la IA y lo recorres: el menú, y una lista de compras que vas marcando mientras compras.»), `motion_planner_aria` («Marta regenera su plan con IA. El menú cambia y, en la lista de compras, va marcando lo que ya ha comprado: 3 de 24.»).
  - Secciones del menú de ejemplo: `motion_planner_course_starter` («Entrantes»), `motion_planner_course_main` («Principal»), `motion_planner_course_dessert` («Postre»).
  - Platos antes de regenerar: `motion_planner_menu_a_starter` («Tabla de quesos»), `motion_planner_menu_a_main` («Pollo al horno»), `motion_planner_menu_a_dessert` («Flan casero»).
  - Platos después de regenerar: `motion_planner_menu_b_starter` («Hummus con crudités»), `motion_planner_menu_b_main` («Lasaña de verduras»), `motion_planner_menu_b_dessert` («Tiramisú»).
  - Lista de compras: `motion_planner_shopping_group` («Verdulería»), `motion_planner_item_1` … `motion_planner_item_5` («Calabacín», «Berenjena», «Garbanzos», «Zanahorias», «Albahaca»).
- [ ] **Step 2: Claves de producto que se reutilizan:**
  - Cabecera del plan: `event_planner_title`, `event_planner_action_regenerate`, `event_planner_generating_all`, `event_planner_action_regenerate_tab`.
  - Pestañas: `event_planner_tab_overview`, `event_planner_tab_menu`, `event_planner_tab_shopping`, `event_planner_tab_ambience`, `event_planner_tab_timings`, `event_planner_tab_communication`, `event_planner_tab_risks`.
  - Cargador: `ai_loader_title`, `ai_loader_step_preparing_menu`, `ai_loader_step_calculating_ingredients`, `ai_loader_hint`.
  - Lista de compras: `event_planner_summary_line`, `event_planner_shopping_items`, `event_planner_shopping_progress_label`, `event_planner_shopping_filter_all`, `event_planner_shopping_filter_pending`, `event_planner_shopping_filter_done`.
- [ ] **Step 3: Componente.** Antes de escribirlo, lee `frontend/src/screens/dashboard/components/host-plan-view.jsx`: cabecera ~180–200, pestañas ~62–70, menú ~391–408 y lista de compras ~411–470 con sus grupos. Lee también `frontend/src/components/ai-loader.jsx` para copiar su aspecto. La fila de pestañas no se parte en varias líneas: desborda con `overflow-hidden` y una máscara de degradado, y «Menú» y «Lista de compras» quedan siempre visibles a 375 px.

  | Paso | Duración | Tarjeta |
  |---|---|---|
  | 0 | 1600 | «Tu plan de anfitrión con IA», pestaña «Menú» activa con el botón «Regenerar pestaña», menú A (3 columnas desde `md`, apiladas en móvil) |
  | 1 | 2400 | botón principal con «Regenerando plan...»; capa del cargador **dentro de la tarjeta** (`absolute inset-0`, fondo oscuro con desenfoque y la tarjeta del cargador): «Generando plan con IA», «Preparando menú...» y la pista fija |
  | 2 | 2400 | el texto que rota pasa a «Calculando ingredientes...» (fundido, nunca dos a la vez y sin marcas de completado) |
  | 3 | 1600 | la capa se va; el botón vuelve a «Regenerar con IA»; menú B |
  | 4 | 1400 | pestaña «Lista de compras» activa: `interpolateText(t("event_planner_summary_line"), { ingredients: 24, min: 70, max: 100 })`, «Items: 0/24», barra al 0 %, filtros «Todos (24)» (activo), «Pendientes (24)» y «Completados (0)», grupo «Verdulería» con 5 artículos sin marcar |
  | 5 | 500 | se marca el artículo 1: «Items: 1/24», barra al 4 %, «Pendientes (23)» y «Completados (1)» |
  | 6 | 500 | se marca el artículo 2: «Items: 2/24», barra al 8 % |
  | 7 | 3600 (reposo) | se marca el artículo 3: «Items: 3/24», barra al 13 %, «Pendientes (21)» y «Completados (3)» |

  - El rango 70–100 corresponde a `e = 85` en `round(0,82·e)`–`round(1,18·e)` (`dashboard-screen.jsx` ~3171). Escríbelo así en la cabecera de veracidad.
  - No se muestra «Sugerencias regeneradas con IA» (§5.4.1).
  - La capa nunca lleva `fixed`, no recibe el foco y tiene `aria-hidden`, porque el lienzo ya es `role="img"`.
  - Cabecera de veracidad: los 8 pasos y su base (§5.4 fila 4 y §5.4.1), incluido que los textos del cargador rotan cada 2,4 s durante una sola llamada.
- [ ] **Step 4: Montar** `<PlannerScene t={t} />` al final de `#alternativas`.
- [ ] **Step 5: Verificar.**
  - `npm run lint`, `npm run i18n:check` y `npm run build`. Expected: OK.
  - `grep -c "Items: 3/24" dist/index.html` → ≥ 1.
  - `grep -rl framer dist/assets/landing-screen-*.js` → nada.
- [ ] **Step 6: Comprobar en el navegador.**
  - Review Focus 3: durante el paso 1, `getComputedStyle(capa).position === "absolute"`, la capa queda dentro del rectángulo de la tarjeta (`getBoundingClientRect`) y `document.activeElement` no cambia.
  - Nunca hay dos textos de paso del cargador con opacidad > 0,5 a la vez: muestrea cada 60 ms durante los pasos 1 y 2.
  - Review Focus 1 en `/fr/` e `/it/` a 375 px y a 900 px, incluida la fila de pestañas.
- [ ] **Step 7: Commit**: `feat(motion): escena «El planner piensa contigo» en la landing (5 idiomas)`.

### Task 5: `design.md` y verificación final de la fase

**Files:**
- Modify: `design.md` (`## 14) Motion`)

- [ ] **Step 1: Ampliar §14** con lo que la fase 2 deja como regla. Es un resumen de §5.4.1, sin copiarla:
  - la lista de escenas y su sección;
  - qué significa la píldora («queda guardado», no «se ve en directo») y cuándo hace falta la marca «Más tarde»;
  - copiar los colores del producto, con el veto al rojo solo para las señales propias;
  - reutilizar las claves de producto, con `motion_*` solo para narración y ejemplo;
  - el reparto fijo;
  - `SceneFrame` y `SceneConnector`.
- [ ] **Step 2: Medir tamaños** con `npm run build` frente a `main`: `landing-screen-*.js` comprimido crece ≤ 13 KB en total (tres escenas y las piezas comunes) e `index-*.js` ≤ 1 KB.
- [ ] **Step 3: Medir el LCP** en móvil con Lighthouse sobre `npm run preview`, con el mismo comando que en la fase 1, en `main` y en la rama. Expected: no empeora más de 100 ms. Si empeora, para e informa.
- [ ] **Step 4: Comprobar hidratación y movimiento reducido** (Review Focus 4 y 5).
  - Con `/`, `/en/` y `/fr/` (con barra final), `read_console_messages` no contiene «hydrat» ni «did not match».
  - Con dos escenas visibles a la vez (ventana alta), las dos avanzan. Al hacer scroll fuera, ninguna avanza durante 3 s.
  - Con movimiento reducido simulado y las escenas vueltas a montar (navega a Blog y vuelve), las tres escenas nuevas están en su fotograma final, quietas y sin botón de pausa.
- [ ] **Step 5: Capturas** de las tres escenas en su fotograma final: escritorio en oscuro y móvil en claro. Envíaselas al usuario.
- [ ] **Step 6: Commit**: `docs(design): reglas de motion de la fase 2`, con las cifras de tamaño y LCP en el cuerpo.
