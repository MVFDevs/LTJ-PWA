# Estado Actual y Contexto · LTJ APP

> Última actualización: 14-12-2026 · Último commit en `main`: `53f404a`

## 1. Infraestructura y Despliegue
- **Repositorio GitHub:** `https://github.com/MVFDevs/LTJ-PWA.git` (rama `main`).
- **Cloudflare:** Conectado a `main` (`npm run build` → `dist/`). Dominio activo: `https://app.leontribujuda.cl`.
- **Variables en Cloudflare (Build Secrets):** `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- **Supabase (`curjpslvcgmlnojainxa`):**
  - RLS habilitado en todas las tablas.
  - Edge Function **`admin-create-user` (v3 `ACTIVE`)** para creación segura de usuarios por administradores.
  - Permisos `service_role` otorgados sobre `public.profiles` y `public.roles`.
- **CI/CD (`.github/workflows/ci.yml`):** En cada `push`/`PR` a `main` ejecuta `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` y `npm audit --audit-level=high`.
- **Regla de flujo:** Ejecutar siempre `npm.cmd test` + `npm.cmd run build` antes de hacer `git push` a producción.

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
- **Reports (`ReportsPage.tsx`):** Tabla filtrable por Obra, Conductor, Camión, Fecha y N° Report; modal síncrono de creación/edición con auto-guardado offline en Dexie, desactivación con confirmación y sync automático al recuperar conexión.
- **EDP (`EdpPage.tsx` + `EdpDocument.tsx`):** Tabla de reports asociados (excluye inactivos), advertencia modal al reemitir, fechas `dd-mm-yyyy` y PDF A4 con logo y firma (`Atentamente,`).
- **Mantenedores (`GestionPage.tsx` + `ObrasPage.tsx`):** Orden `Constructoras → Obras → Conductores → Camiones → Usuarios` con modales Untitled UI, desactivación con confirmación y validaciones de integridad.
- **Tests:**
  - Unitarios (`Vitest`): `src/lib/__tests__/usuariosSync.test.ts` y `src/lib/__tests__/dateFormat.test.ts` (`8/8` OK).
  - E2E real contra Supabase: `scripts/test-create-user-e2e.mjs` (crea usuario vía `admin-create-user` y verifica login real).

## 3. Pendiente para Próxima Sesión
1. **Snapshots `edp_items` y Storage `edp_pdf`:** Persistir los ítems congelados en `edp_items` y subir el PDF generado al bucket privado `edp/` de Supabase Storage.
2. **Validación multi-dispositivo completa en producción:** Probar flujo completo en `https://app.leontribujuda.cl` entre teléfono y escritorio (creación de usuarios, reports, EDP, HES, abonos).
3. **Backups automáticos a Google Drive:** Configurar el workflow diario de GitHub Actions con `rclone` + `age` (`docs/backup.md`).
