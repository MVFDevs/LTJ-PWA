# Estado Actual y Contexto · LTJ APP

> Última actualización: 17-12-2026 · Último commit en `main`: `4a5ecd1`

## 1. Infraestructura y Despliegue
- **Repositorio GitHub:** `https://github.com/MVFDevs/LTJ-PWA.git` (rama `main`).
- **Cloudflare:** Conectado a `main` (`npm run build` → `dist/`). Dominio activo: `https://app.leontribujuda.cl`.
- **Variables en Cloudflare (Build Secrets):** `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- **Supabase (`curjpslvcgmlnojainxa`):**
  - RLS habilitado en todas las tablas.
  - Migraciones recientes aplicadas: `add_guias_and_comentarios_to_reports` (`public.reports`), `add_email_contacto_to_obras` (`public.obras`), `add_firma_data_url_to_profiles` (`public.profiles`).
  - Edge Function **`admin-create-user` (v3 `ACTIVE`)** para creación segura de usuarios por administradores.
  - Edge Function **`send-report-email` (v1 `ACTIVE`)** para envío de Reporte Diario en PDF vía **Resend** (dominio verificado `leontribujuda.cl`, secrets `RESEND_API_KEY` y `RESEND_FROM` configurados).
  - Permisos `service_role` otorgados sobre `public.profiles` y `public.roles`.
- **CI/CD (`.github/workflows/ci.yml`):** En cada `push`/`PR` a `main` ejecuta `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` y `npm audit --audit-level=high`.
- **Regla de flujo:** Ejecutar siempre `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build` y un **test guiado/E2E real** cuando se agreguen campos nuevos antes de hacer `git push` a producción.

## 2. Funcionalidades Completadas
- **Auth & PWA:**
  - Login dedicado (`LoginPage.tsx`) con botón directo de instalar PWA; al iniciar o cerrar sesión reinicia siempre a **Cobranza**.
  - Auto-cierre de sesión tras 15 min de inactividad.
  - Auto-actualización de PWA instalada (`src/main.tsx` con `virtual:pwa-register` + recarga automática en `controllerchange`).
  - Favicon `public/favicon.ico` + `public/lion-mark.svg` en cabecera de todas las pestañas móviles y sidebar.
  - Tema dual **Oscuro Corporativo (`#0B1018` + `#DFB459`) / Modo Terreno** claro.
- **Cobranza (`DashboardCorporatePage.tsx`):**
  - 4 KPIs, barra de distribución de cartera, filtros (`Todos`, `Urgentes` en rojo, `Al día`, `Pagados`), buscador, tabla ejecutiva en escritorio y tarjetas en móvil.
  - Modales **Untitled UI** (`max-h-[90dvh]`, centrados con scroll interno) para **HES**, **Abonos** (con historial de pagos) y generación directa de **PDF** (bundle estático en `src/pdf/openEdpPdf.tsx`, CSP con `'wasm-unsafe-eval'` y `data: blob:` en `public/_headers`).
  - Tabla de **Auditoría reciente** (`dd-mm-yyyy HH:mm:ss`, mostrando el **nombre completo** del usuario).
- **Reports (`ReportsPage.tsx` + `ReportDocument.tsx` + `openReportPdf.tsx`):**
  - Tabla filtrable por Obra, Conductor, Camión, Fecha y N° Report, con columnas `Guías`, `Comentarios` y botón directo para ver/descargar el PDF.
  - Modal síncrono de creación/edición con auto-guardado offline en Dexie, múltiples `N° de guía(s)` opcionales, `Comentarios del viaje` opcionales y lienzo táctil (`SignaturePad.tsx`) para la **firma del cliente que recibe** (lado derecho del PDF).
  - Reseteo correcto de `openCreateSignal` al consumirlo para evitar que el modal se abra al cambiar desde la tab bar (`App.tsx`).
  - Generación automática de PDF A4 estilo talonario físico con paleta corporativa EDP (`#074015`, `#385623`, `#B78644`, `#DCE5D9`, `#F5F8F3`), firma del **conductor/usuario** a la izquierda y firma del **cliente** a la derecha, enviado por correo vía `send-report-email` al `emailContacto` de la obra (fallback `palmacesa@leontribujuda.cl`).
- **Ajustes (`AjustesPage.tsx`):**
  - Sección **"Mi firma manuscrita"** con `SignaturePad.tsx` guardada por usuario en `public.profiles.firma_data_url` y Dexie (se adjunta automáticamente en el lado izquierdo del PDF).
  - Configuración de firma de emisor para EDP (`emisorNombre`).
- **EDP (`EdpPage.tsx` + `EdpDocument.tsx`):** Tabla de reports asociados (excluye inactivos), advertencia modal al reemitir, fechas `dd-mm-yyyy` y PDF A4 con logo y firma (`Atentamente,`).
- **Mantenedores (`GestionPage.tsx` + `ObrasPage.tsx`):** Orden `Constructoras → Obras → Conductores → Camiones → Usuarios` con modales Untitled UI, campo `Email de contacto` en Obras (`email_contacto`), desactivación con confirmación y validaciones de integridad.
- **Tests:**
  - Unitarios (`Vitest`): `src/lib/__tests__/usuariosSync.test.ts`, `src/lib/__tests__/dateFormat.test.ts` y `src/pdf/__tests__/ReportDocument.test.tsx` (`9/9` OK).
  - E2E real contra Supabase: `scripts/test-create-user-e2e.mjs`, más pruebas E2E verificadas de `public.reports` (`numeros_guia`, `comentarios`), `public.obras` (`email_contacto`), `public.profiles` (`firma_data_url`) y `send-report-email` (`200 OK` con PDF real).

## 3. Pendiente para Próxima Sesión
1. **Validación en producción (`https://app.leontribujuda.cl`):** Probar en terreno (teléfono + escritorio) la creación de un report con guías, comentarios, firma de conductor (Ajustes) + firma de cliente (Reports) y recepción del PDF por correo en el email de la obra.
2. **Snapshots `edp_items` y Storage `edp_pdf`:** Persistir los ítems congelados en `edp_items` y subir el PDF generado al bucket privado `edp/` de Supabase Storage.
3. **Backups automáticos a Google Drive:** Configurar el workflow diario de GitHub Actions con `rclone` + `age` (`docs/backup.md`).

## 4. Contexto Rápido para Retomar Mañana
- **Prompt inicial sugerido:** `lee docs/estado-actual.md para continuar con este proyecto`
- **Archivos clave:**
  - Navegación y estado global: `src/App.tsx`
  - Reports, guías, comentarios, firma cliente y envío PDF: `src/pages/ReportsPage.tsx`
  - PDF Reporte Diario (talonario físico + paleta EDP): `src/pdf/ReportDocument.tsx`, `src/pdf/openReportPdf.tsx`
  - Lienzo de firma táctil: `src/components/SignaturePad.tsx`
  - Firma del conductor/usuario logueado: `src/pages/AjustesPage.tsx`
  - Obras (`emailContacto`): `src/pages/ObrasPage.tsx`, `src/data/mockObras.ts`
  - Datos / Sync / Edge Functions: `src/lib/supabaseData.ts`, `src/db/dexie.ts`, `supabase/functions/send-report-email/index.ts`
- **Notas de entorno:** Workspace `C:\LTJ PWA` (Windows PowerShell, usar `npm.cmd` / `npx.cmd`; `git push origin main` ya autenticado con `credential.helper = store` en `~/.gitconfig` para uso por SSH/Termius).
