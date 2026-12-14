# Tasks · LTJ APP

## Task 1: Base visual M3, Modo Terreno y Shell móvil/escritorio
**Description:** Configurar el shell principal de la app con tema oscuro M3, conmutador rápido a Modo Terreno (alto contraste claro), tipografía Roboto con `tabular-nums` y navegación adaptada a una mano.
**Acceptance criteria:**
- [ ] Conmutador Oscuro M3 / Modo Terreno persiste en `localStorage` y cambia tokens al instante.
- [ ] Indicador de estado de red (En línea / Offline).
- [ ] Navegación inferior en móvil y lateral/superior en escritorio.
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
**Dependencies:** None
**Files likely touched:** `src/index.css`, `src/App.tsx`, `src/components/AppShell.tsx`

## Task 2: Dashboard de Cobranza con alertas y FAB
**Description:** Implementar la pantalla inicial de Dashboard enfocada en alertas de EDPs vencidos/por vencer, resumen de EDPs sin HES y saldos pendientes, con botón flotante `+ Nuevo Report` en el tercio inferior.
**Acceptance criteria:**
- [ ] Alertas ordenadas por urgencia (vencidos primero, luego por vencer según ventana de aviso).
- [ ] Montos en CLP sin decimales (`$916.300`) con `tabular-nums` e identificación por `Obra · Período`.
- [ ] FAB `+ Nuevo Report` fijo en zona del pulgar.
- [ ] Estado vacío cuando no hay alertas.
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
- [ ] Manual check: legibilidad en móvil (375px) y escritorio (1280px) en ambos modos.
**Dependencies:** Task 1
**Files likely touched:** `src/pages/DashboardPage.tsx`, `src/data/mockCobranza.ts`

## Task 3: Catálogo de Obras
**Description:** CRUD de obras con constructora, plazo de pago (días) y ventana de aviso (días).
**Acceptance criteria:**
- [ ] Crear, editar y listar obras activas.
- [ ] Validación con Zod de plazo y ventana de aviso.
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
**Dependencies:** Task 1
**Files likely touched:** `src/pages/ObrasPage.tsx`

## Task 4: Registro de Reports y borrador offline (Dexie)
**Description:** Formulario de report con N° manual de talonario físico, valor neto en CLP y auto-guardado tecla a tecla en Dexie.
**Acceptance criteria:**
- [ ] Auto-guardado en IndexedDB sin botón "Guardar borrador".
- [ ] Validación de N° de report único.
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
**Dependencies:** Task 3
**Files likely touched:** `src/pages/NuevoReportPage.tsx`, `src/db/dexie.ts`

## Task 5: Emisión de EDP y generación de PDF A4
**Description:** Agrupar reports del mes por obra, congelar snapshot `edp_items` y generar PDF A4 claro con `@react-pdf/renderer`.
**Acceptance criteria:**
- [ ] PDF A4 con cabecera, tabla dinámica (sin filas vacías), IVA 19 % y firma.
- [ ] Descarga individual y masiva en `.zip`.
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
**Dependencies:** Task 4
**Files likely touched:** `src/pages/EdpPage.tsx`, `src/pdf/EdpDocument.tsx`

## Task 6: Cobranza (HES, Pagos parciales y Auditoría)
**Description:** Registrar número y fecha de HES, abonos parciales/sobrepagos con cálculo de saldo y registro en `audit_log`.
**Acceptance criteria:**
- [ ] HES requiere número y fecha de recepción (sin archivos).
- [ ] Cada abono recalcula saldo y registra entrada en `audit_log`.
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
**Dependencies:** Task 5
**Files likely touched:** `src/pages/CobranzaPage.tsx`

## Task 7: Auth Supabase (2 admins), firma configurable y sync
**Description:** Conectar autenticación Supabase, RLS, firma en ajustes y sincronización de outbox offline.
**Acceptance criteria:**
- [ ] Login funcional y cierre de sesión.
- [ ] Firma editable en ajustes reflejada en nuevos PDFs.
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
**Dependencies:** Task 6
**Files likely touched:** `src/lib/supabase.ts`, `src/pages/AjustesPage.tsx`

## Task 8: Ajustar focus-visible en inputs para no tapar labels
**Description:** Reducir/suavizar el outline/ring de `:focus-visible` en `src/index.css` y agregar `focus:outline-none focus:border-[var(--primary)]` en inputs para evitar que el borde se sobreponga al texto del label.
**Acceptance criteria:**
- [ ] Al enfocar cualquier input o select, el borde queda contenido en el campo sin invadir el label superior.
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
**Dependencies:** None
**Files likely touched:** `src/index.css`

## Task 9: Pantalla de Login dedicada (sin login en Ajustes)
**Description:** Crear `LoginPage.tsx` (estilo Figma `M3-01` / `D3-01`) como puerta de entrada cuando no hay sesión activa en Supabase, y dejar en `AjustesPage.tsx` solo la firma del PDF y el botón de Cerrar sesión. Verificar que `.env.local` esté en `.gitignore` y no haya credenciales expuestas en código.
**Acceptance criteria:**
- [ ] Si no hay sesión activa (y Supabase está configurado), se muestra `LoginPage` en lugar del shell principal.
- [ ] `AjustesPage` ya no contiene formulario de login.
- [ ] `.env.local` ignorado en `.gitignore`.
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
**Dependencies:** Task 8
**Files likely touched:** `src/pages/LoginPage.tsx`, `src/pages/AjustesPage.tsx`, `src/App.tsx`, `.gitignore`

## Task 10: Mantenedores de Constructoras (1-N con Obras), Camiones y Conductores
**Description:** Agregar pestaña/sección de Gestión con sub-tabs para Constructoras, Obras (asociadas 1-N a Constructora), Camiones y Conductores, conectados a Supabase (`constructoras`, `obras`, `camiones`, `conductores`).
**Acceptance criteria:**
- [ ] Crear y listar Constructoras, Camiones y Conductores.
- [ ] Al crear/editar una Obra, seleccionar Constructora desde el catálogo (relación 1-N).
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
**Dependencies:** Task 9
**Files likely touched:** `src/pages/GestionPage.tsx`, `src/pages/ObrasPage.tsx`, `src/lib/supabaseData.ts`

## Task 11: Tabla de Reports registrados con filtros por campo
**Description:** Reemplazar la lista simple en `ReportsPage.tsx` por una tabla con filtros en tiempo real por Obra, Fecha, N° de report, Desde y Hasta.
**Acceptance criteria:**
- [ ] Filtros por obra, fecha, N° de report, desde y hasta funcionan de forma combinada.
- [ ] Botón para limpiar filtros.
**Verification:**
- [ ] Build succeeds: `npm.cmd run build`
**Dependencies:** Task 10
**Files likely touched:** `src/pages/ReportsPage.tsx`
