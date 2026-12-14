# LTJ APP · Análisis de proyecto y plan de pantallas (Figma)

> Fecha: 06/12/2026 · Archivo Figma: [LTJ APP — Mockups PWA (Dark Mode)](https://www.figma.com/design/zmPk8h4NSbrlF678t9p7uv)
>
> **Nota de vigencia:** este documento es el análisis inicial y se conserva como registro histórico (menciona hojas y flujo Excel que ya cambiaron). El stack vigente está en `docs/stack.md` y la salida del EDP es PDF, según `docs/especificacion-edp.md`.

---

## 1. Resumen ejecutivo

LTJ APP es una **PWA mobile-first para gestión de transporte de carga**, orientada a dos perfiles:

| Perfil | Dispositivo | Necesidad principal |
|---|---|---|
| Socio operativo | Android / móvil | Registrar reports en terreno en < 20 s, ver alertas y cobrar |
| Administrativo | PC | Cerrar el mes, controlar HES/plazos y generar Excel por obra |

El repositorio **aún no contiene la aplicación**: solo existe documentación (`context.md`) y la carpeta de herramientas `.agents/`. El diseño ya está iniciado en Figma con **7 pantallas** (5 móvil + 2 desktop) y una base visual sólida en modo oscuro.

**Conclusión:** el proyecto está en fase de **definición + diseño**. Antes de programar conviene completar los flujos que hoy no tienen pantalla (historial de reports, HES, pagos, mantenedores y estados vacíos/carga/error) y corregir algunas inconsistencias de datos de los mockups.

---

## 2. Estado actual del repositorio

- Rama `main`, últimos commits solo de documentación.
- Archivos versionados: `context.md`.
- `.agents/` (ECC: agentes, reglas, skills, workflows) está **sin trackear**; no afecta al producto.
- No hay `package.json`, ni app Next.js, ni Supabase, ni componentes.
- Stack recomendado en `context.md` (por confirmar): Next.js App Router + Tailwind + shadcn/ui + Phosphor Icons + Supabase + ExcelJS.

**Implicancia:** cualquier pantalla nueva se diseña todavía sin restricciones de componentes implementados. Es el momento ideal para fijar design system, naming y flujos.

---

## 3. Estado actual de Figma

### Páginas y frames

| Página | Frame | Tamaño | Node ID |
|---|---|---|---|
| 📱 Mobile Android (PWA) | 01 · Login (Mobile Android) | 390 × 844 | `8:2` |
| 📱 Mobile Android (PWA) | 02 · Inicio y Alertas | 390 × 844 | `8:40` |
| 📱 Mobile Android (PWA) | 03 · Nuevo Report | 390 × 844 | `8:118` |
| 📱 Mobile Android (PWA) | 04 · Estados de Pago | 390 × 844 | `8:216` |
| 📱 Mobile Android (PWA) | 05 · Gestión | 390 × 844 | `8:311` |
| 💻 Desktop PC (Admin & Excel) | 01 · Desktop PC — Login | 1440 × 900 | `9:2` |
| 💻 Desktop PC (Admin & Excel) | 02 · Desktop PC — Cierre de Mes y Estados de Pago | 1440 × 900 | `9:29` |

### Acceso

Desde esta sesión el archivo abre en **modo Solo ver** y aparece **"Solicitud enviada" / "Obtener acceso de admin"**. No es posible crear ni editar frames directamente.

Para trabajar dentro del archivo se necesita una de estas opciones:

1. **Acceso de edición** al archivo actual.
2. **Duplicar el archivo** a una cuenta con permisos de edición.
3. Trabajar en un **archivo nuevo** y luego integrar/duplicar los frames.

---

## 4. Inventario detallado de pantallas

### 01 · Login móvil

- Marca: emblema `LTJ`, “León Tribu Judá”, “Servicio de Transportes · Carga 1.8T”.
- Formulario: correo (`martin@transportes.cl`), contraseña, “¿Olvidaste tu clave?”, CTA “Ingresar a LTJ APP”.
- Footer: “PWA instalable en Android y PC · Acceso exclusivo socios y administración”.
- **Falta:** error de credenciales, recuperación de contraseña, estado de carga, instalación PWA.

### 02 · Inicio y Alertas

- Header “02 · Inicio y Alertas / Panel Operativo · Socios” + campana con badge 3.
- KPI “POR COBRAR TOTAL” $4.850.000, “3 Obras activas”.
- Barra apilada: Vencido $1,62M (rojo) · Por vencer $1,98M (dorado) · Al día $1,25M (verde).
- Contexto: “24 viajes este mes · 2 camiones 1.8T activos”.
- CTA “+ Registrar Nuevo Report”.
- “Alertas de Cobranza y HES” + “Ver todas”.
- Tarjetas: Edificio Mirador (VENCIDO +4 días · Sin HES), Parque Norte (Vence en 3d · HES #4812), Puente Maipo (Pendiente emitir EDP Nov).
- Bottom nav: Inicio (activo), Report, Pagos, Gestión.
- **Falta:** pantalla de todas las alertas, detalle de alerta, estados vacíos.

### 03 · Nuevo Report

- Header “03 · Nuevo Report / Registro rápido en terreno”.
- Chip “Sugerido hoy: Pacífico · Ed. Mirador · ABCD-12”.
- Campos: N° Boleta/Report `#1049` + “N° disponible” (check verde), fecha `06/12/2026`.
- Selectores: Constructora, Obra destino (plazo 30 días), Inicio de ruta, Destino, Camión 1.8T, Conductor.
- Valor del viaje (CLP): `$95.000`.
- CTA “Guardar Report #1049”; bottom nav con Report activo.
- **Falta:** error de número duplicado, validaciones inline, guardado exitoso, “Report creado” + siguiente, edición de un report existente.

### 04 · Estados de Pago

- Header “04 · Estados de Pago / Plazos, HES y Excel”.
- Selector de mes “‹ Noviembre 2026 ›” + badge “4 Obras”.
- Filtros: Todos (4), Vencidos (1), Por vencer (2) y un cuarto filtro cortado (probablemente Pagados).
- Tarjeta Edificio Mirador: $1.620.000, `34/30 días (VENCIDO)`, HES pendiente, botones Excel / Registrar HES, “Copiar mensaje de cobro”.
- Tarjeta Parque Norte: $1.980.000, `27/30 días (POR VENCER)`, HES #4812, botones Excel / Marcar Pagado.
- Tarjeta Costanera Sur: $1.120.000, `Pagado 28/11 (27 días)`, HES #4701.
- Bottom nav Pagos activo.
- **Falta:** formulario de HES, confirmación de pago, detalle de EDP, estado “generando Excel”, error de descarga, vista móvil del Excel.

### 05 · Gestión

- Header “05 · Gestión / Constructoras, Obras y Flota”.
- Tabs: Obras (activo), Empresas, Camiones, Choferes.
- Tarjetas de obra: Edificio Mirador (Pacífico, 30 días, Juan Pérez), Costanera Sur (Pacífico, 45 días, María Soto), Parque Norte (Andes, 30 días, Rodrigo Díaz), todas “Activa”.
- “Flota Activa (1.8 Toneladas)”: Camión 1 ABCD-12 / Carlos Muñoz; Camión 2 EFGH-34 / Luis Rojas.
- CTA “+ Agregar Obra / Constructora”.
- Bottom nav Gestión activo.
- **Falta:** contenido de Empresas/Camiones/Choferes, formularios de alta/edición, acciones por tarjeta, desactivar obra/camión.

### Desktop 01 · Login

- Card central sobre fondo oscuro.
- “León Tribu Judá / Panel Administrativo y Cobranza”.
- Correo, contraseña, “¿Olvidaste tu clave?”, CTA “Ingresar a LTJ APP”.
- **Falta:** estado de error/carga y recuperación de clave.

### Desktop 02 · Cierre de Mes y Estados de Pago

- Sidebar: Dashboard y Alertas; Reports / Viajes; Estados de Pago (EDP) activo; Constructoras y Obras; Camiones y Choferes.
- Título + subtítulo del cierre de noviembre 2026.
- Selector de mes + CTA “Generar Todos los Excel (4 Obras)”.
- KPIs: Por cobrar $4.850.000 (3 obras); Vencido $1.620.000 (Mirador +4 días); Pendiente HES 2 obras; 41 viajes del mes.
- Tabla “Estados de Pago por Obra” con búsqueda y 4 filas (Mirador, Parque Norte, Puente Maipo, Costanera Sur).
- Gráfico “Saldo pendiente por Constructora”: Pacífico $2.740.000, Andes $1.980.000, Ing. del Sur $1.250.000.
- Panel “Vista previa Excel · Edificio Mirador”: representante, plazo, 4 reports de ejemplo, total $1.620.000, descarga `.xlsx` y copia de mensaje.
- **Falta:** pantallas de Dashboard, Reports/Viajes, Constructoras y Obras, Camiones y Choferes; progreso de generación de Excel; confirmaciones.

---

## 5. Sistema de diseño observado

### Tokens usados

| Rol | Valor |
|---|---|
| Fondo base | `#0B0F14` |
| Tarjetas | `#131922` |
| Inputs / elevado | `#1C2430` |
| Bordes | `#273244` |
| Acento principal | `#D4A853` |
| Acento claro | `#E5C17B` |
| Texto primario | `#F8FAFC` |
| Texto secundario | `#A8B6C8` |
| Texto muted | `#8494AA` |
| Éxito / pagado | verde (aprox. `#4ADE80`) |
| Peligro / vencido | rojo (aprox. `#F87171`) |

### Patrones ya definidos

- Header móvil con emblema, título/subtítulo y campana.
- Tarjetas con borde sutil y radios medianos.
- Badges de estado con icono + texto (no solo color).
- CTA dorado único por pantalla; acciones secundarias con outline.
- Bottom nav de 4 ítems con estado activo dorado.
- Desktop con sidebar fija + contenido en dos columnas.
- Formato CLP con puntos de miles y `$`.

### Observaciones de calidad visual

- La jerarquía y el contraste general son buenos.
- **Tipografía muy pequeña en móvil:** varias etiquetas se ven de 9–11 px reales. Para uso en terreno conviene un mínimo de 12 px (labels) y 14–16 px (cuerpo), con áreas táctiles ≥ 48 dp.
- Hay mucho contenido por pantalla; en móvil 04 la última tarjeta queda cortada y exige scroll. Es correcto, pero conviene definir un patrón de “card resumen + detalle”.
- El login desktop es muy sobrio; se puede mantener, pero evaluar un panel visual de marca para no dejarlo vacío.

---

## 6. Brechas funcionales: pantallas faltantes

Prioridad: **P0** = bloquea el flujo principal · **P1** = necesario para operar · **P2** = mejora.

| # | Pantalla | Plataforma | Prioridad | Motivo |
|---|---|---|---|---|
| M-06 | Reports / Viajes (historial) | Móvil | P0 | Hoy solo existe “Nuevo Report”; no se pueden consultar ni editar reports |
| M-07 | Detalle / edición de Report | Móvil | P0 | Corregir boleta, valor, conductor u obra |
| M-08 | Todas las alertas | Móvil | P1 | La campana y “Ver todas” no tienen destino |
| M-09 | Detalle de obra / EDP | Móvil | P1 | Ver reports del período y estado de cobro |
| M-10 | Registrar HES (bottom sheet/form) | Móvil | P0 | Botón existente sin flujo |
| M-11 | Confirmar pago | Móvil | P0 | “Marcar Pagado” necesita fecha/comprobante |
| M-12 | Nueva Obra / Constructora | Móvil | P1 | CTA existente sin formulario |
| M-13 | Empresas (listado + detalle) | Móvil | P1 | Tab sin contenido |
| M-14 | Camiones (listado + formulario) | Móvil | P1 | Tab sin contenido |
| M-15 | Choferes (listado + formulario) | Móvil | P1 | Tab sin contenido |
| M-16 | Notificaciones / alerta detalle | Móvil | P2 | Centro de alertas |
| M-17 | Recuperar contraseña | Móvil + Desktop | P1 | Enlace existente sin pantalla |
| M-18 | Instalar PWA / onboarding | Móvil | P2 | El footer lo promete pero no hay CTA |
| M-19 | Perfil / ajustes / cerrar sesión | Móvil + Desktop | P2 | Necesario para uso real |
| M-20 | Estados: vacío, carga, error, offline | Móvil + Desktop | P0 | PWA en terreno con conectividad variable |
| D-03 | Dashboard y Alertas | Desktop | P1 | Ítem de sidebar sin pantalla |
| D-04 | Reports / Viajes (tabla + filtros) | Desktop | P1 | Ítem de sidebar sin pantalla |
| D-05 | Detalle de Report | Desktop | P1 | Ver/editar reports desde PC |
| D-06 | Constructoras y Obras | Desktop | P1 | Ítem de sidebar sin pantalla |
| D-07 | Camiones y Choferes | Desktop | P1 | Ítem de sidebar sin pantalla |
| D-08 | Generación de Excel (progreso/éxito) | Desktop | P1 | El CTA “Generar Todos” no tiene feedback |
| D-09 | Detalle EDP / HES | Desktop | P1 | El panel de vista previa necesita profundidad |
| D-10 | Configuración / perfil | Desktop | P2 | Cerrar sesión y preferencias |

---

## 7. Inconsistencias y riesgos detectados

### Datos

1. **Saldo por constructora incluye una obra pagada.**
   - “Costanera Sur” está marcada como **Pagado 28/11**.
   - El gráfico desktop suma Pacífico **$2.740.000** = Mirador $1.620.000 + Costanera Sur $1.120.000.
   - Si está pagada, el saldo pendiente de Pacífico debería ser **$1.620.000**.
   - Además, la suma de barras da **$5.970.000**, mientras “Por cobrar total” es **$4.850.000**.
   - **Acción:** definir si “saldo” es deuda pendiente o facturación histórica; ajustar etiqueta/cálculo.

2. **Puente Maipo “Pendiente emitir EDP” vs. “Pendiente de HES 2 obras”.**
   - Si el EDP aún no se emite, no debería contar como HES pendiente. Revisar la regla de negocio y los contadores.

3. **Filtros de Estados de Pago.**
   - El cuarto chip queda fuera de la captura; confirmar que exista “Pagados (1)” y que los contadores sumen 4.

4. **“Al día $1.25M” en Inicio.**
   - Coincide con Puente Maipo, pero esa obra está “Pendiente emitir EDP”. Aclarar si “al día” significa “no vencida” o “cobrada”.

### UX / UI

5. **Tipografía mínima:** revisar tamaños reales; las etiquetas de 9–10 px no son legibles en Android a pleno sol.
6. **Estados ausentes:** no hay diseño de carga, vacío, error, sin conexión, duplicado, éxito ni confirmaciones.
7. **Navegación desktop incompleta:** 5 ítems de sidebar, solo 1 con pantalla.
8. **Botones sin destino:** “Ver todas”, “Registrar HES”, “Marcar Pagado”, “+ Agregar Obra / Constructora”, “Copiar mensaje”, “Descargar Excel” no tienen flujo/estado definido.
9. **Accesibilidad:** los badges usan color + texto (bien), pero falta verificar foco, contraste de textos muted y tamaño táctil.
10. **PWA:** no hay pantalla de instalación ni manejo de modo offline.
11. **Consistencia de nombres:** móvil usa “Pagos” en el bottom nav y “Estados de Pago” en el título; desktop usa “Estados de Pago (EDP)”. Unificar glosario.

---

## 8. Plan de trabajo propuesto en Figma

### Fase 0 · Preparación (antes de nuevas pantallas)

1. Obtener acceso de edición o duplicar el archivo.
2. Reorganizar páginas:
   - `00 · Cover & Design System`
   - `01 · Mobile Android`
   - `02 · Desktop PC`
   - `03 · Flows & Prototype`
   - `99 · Archive`
3. Crear componentes base con variantes:
   - Botones (primary/secondary/ghost/danger, default/hover/pressed/disabled/loading)
   - Inputs, selects, search, date picker
   - Badges de estado (Vencido, Por vencer, Pagado, Pendiente HES, Sin HES)
   - Cards de obra/EDP, KPI cards, alert rows
   - Header móvil, bottom nav, sidebar desktop
   - Bottom sheet / modal / confirm dialog
   - Toast y estados vacíos
4. Definir variables de color, tipografía, spacing y radios.
5. Fijar grillas: móvil 390×844 (safe areas), desktop 1440×900 (sidebar 240 px + contenido).

### Fase 1 · Flujos móviles P0

1. Reports / Viajes (lista con búsqueda, filtros y agrupación por fecha).
2. Detalle / edición de Report.
3. Registrar HES.
4. Confirmar pago.
5. Estados de carga/error/vacío/offline del registro de reports.
6. Prototipo: Login → Inicio → Nuevo Report → guardado → Inicio; Alertas → detalle; Pagos → HES → pago.

### Fase 2 · Administración móvil P1

1. Nueva Obra / Constructora.
2. Tabs Empresas, Camiones, Choferes con listados y formularios.
3. Alertas / notificaciones.
4. Recuperar contraseña.
5. Perfil / ajustes / cerrar sesión.

### Fase 3 · Desktop P1

1. Dashboard y Alertas.
2. Reports / Viajes (tabla, filtros, exportación).
3. Detalle de Report.
4. Constructoras y Obras.
5. Camiones y Choferes.
6. Generación de Excel: progreso, éxito y error.
7. Detalle EDP/HES y confirmación de pago.
8. Recuperar contraseña / perfil.

### Fase 4 · Prototipo y validación

1. Conectar flujos principales en Figma (Presentar).
2. Revisar con el socio operativo en Android y con administración en PC.
3. Pruebas de contraste y tamaños táctiles.
4. Handoff a desarrollo con tokens y componentes.

---

## 9. Convenciones sugeridas para Figma

- **Frames móvil:** `M-06 · Reports / Viajes`, `M-07 · Detalle Report`, etc.
- **Frames desktop:** `D-03 · Dashboard`, `D-04 · Reports / Viajes`, etc.
- **Componentes:** `Button/Primary`, `Badge/Estado=Vencido`, `Card/Obra`, `Nav/Bottom`, `Modal/Confirm`.
- **Estados:** `Default`, `Hover`, `Pressed`, `Disabled`, `Loading`, `Error`.
- **Contenido:** usar datos realistas del contexto (obras, constructoras, camiones y montos ya definidos).
- **Auto layout** en todas las cards y filas; evitar posicionamiento absoluto.
- **Variables** para color, tipografía y espaciado; no estilos sueltos.
- **Accesibilidad:** texto mínimo 12 px, touch targets ≥ 48 dp, foco visible, estados con icono + texto.

---

## 10. Próximos pasos y decisiones

Para comenzar a producir pantallas necesito confirmar:

1. **Acceso:** ¿me das permiso de edición en el archivo, lo duplicas o creo un archivo nuevo?
2. **Prioridad:** ¿empezamos por los flujos móviles P0 (Reports, HES, pago) o por completar desktop?
3. **Regla de negocio:** ¿el “saldo por constructora” debe excluir obras pagadas? ¿HES se registra antes o después del EDP?
4. **Tipografía:** ¿mantenemos la escala actual o subimos el mínimo a 12/14 px?
5. **Alcance del MVP:** ¿qué pantallas son imprescindibles para la primera versión y cuáles quedan para después?

---

## 11. Mapa de flujo actual vs. objetivo

### Hoy diseñado

```
Móvil:   Login → Inicio/Alertas → Nuevo Report
                          └──→ Estados de Pago (solo listado)
                          └──→ Gestión (solo Obras + resumen flota)

Desktop: Login → Cierre de Mes / EDP (vista previa Excel)
```

### Flujo objetivo mínimo

```
Móvil:
Login → Inicio/Alertas → Nuevo Report → Confirmación → Inicio
                    ├──→ Reports/Viajes → Detalle/Edición
                    ├──→ Alertas → Detalle de obra
                    └──→ Estados de Pago → Detalle EDP → Registrar HES → Confirmar pago
Gestión → Obras / Empresas / Camiones / Choferes → Alta/Edición

Desktop:
Login → Dashboard/Alertas → Reports/Viajes → Detalle
                         → Estados de Pago → Cierre de mes → Generar Excel → Confirmación
                         → Constructoras y Obras
                         → Camiones y Choferes
```

---

*Documento generado como base de trabajo para el diseño de nuevas pantallas en Figma.*
