# Estado Actual y Contexto · LTJ APP

> Última actualización: 14-12-2026

## 1. Infraestructura y Despliegue
- **Repositorio GitHub:** `https://github.com/MVFDevs/LTJ-PWA.git` (rama `main`, último commit `32310c4`).
- **Cloudflare:** Conectado a `main` con `npm run build` (`dist/`). `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` guardados en **Build → Variables and secrets**.
- **Supabase:** Proyecto `LTJ APP` (`curjpslvcgmlnojainxa`, `ACTIVE_HEALTHY`) con RLS habilitado.
- **Seguridad:** `.env.local` ignorado por `.gitignore`, CSP y cabeceras en `public/_headers`, cierre de sesión automático tras 15 min de inactividad.

## 2. Funcionalidades Completadas
- **Auth & PWA:** Login en `LoginPage.tsx` (con botón directo de instalar PWA), `vite-plugin-pwa` (app shell), `public/favicon.ico` generado desde `src/assets/Lion mark.svg`, y tema dual **Oscuro Corporativo (`#0B1018` + `#DFB459`) / Modo Terreno** claro.
- **Cobranza (`DashboardCorporatePage.tsx`):** 4 KPIs, barra de distribución de cartera, filtros (`Todos`, `Urgentes` en rojo, `Al día`, `Pagados`), buscador, modales **Untitled UI** para HES y Abonos (con historial de abonos), apertura directa de PDF y tabla de **Auditoría reciente** (`dd-mm-yyyy HH:mm:ss`).
- **Reports (`ReportsPage.tsx`):** Tabla filtrable por Obra, Conductor, Camión, Fecha y N° Report; creación/edición en modal con auto-guardado offline en Dexie, desactivación con confirmación (sin borrado físico) y sincronización automática al recuperar conexión.
- **EDP (`EdpPage.tsx` + `EdpDocument.tsx`):** Tabla de reports asociados (excluye inactivos), advertencia modal al reemitir, y PDF A4 con logo y firma (`Atentamente,`).
- **Mantenedores (`GestionPage.tsx` + `ObrasPage.tsx`):** Orden `Constructoras → Obras → Conductores → Camiones` con modales Untitled UI, desactivación con confirmación y bloqueo en Constructoras con obras / Obras con reports.
- **Sincronización Supabase (`supabaseData.ts`):** Lectura y escritura real conectada para `constructoras`, `obras`, `conductores`, `camiones`, `reports`, `edp`, `edp_pagos` y `audit_log`.

## 3. Pendiente para Continuar Mañana
1. **Validar sincronización en producción:** Probar en la URL de Cloudflare que los cambios en Mantenedores, Reports, EDP, HES y Abonos se reflejan en Supabase entre teléfono y escritorio (y verificar que las políticas RLS permitan todas las operaciones).
2. **Snapshots `edp_items` y Storage `edp_pdf`:** Persistir los ítems congelados en `edp_items` y subir el PDF generado al bucket privado `edp/` de Supabase Storage.
3. **Dominio propio:** Conectar `app.leontribujuda.cl` en Cloudflare Custom Domains y agregar la URL en **Supabase → Authentication → URL Configuration**.
4. **Backups automáticos:** Configurar el workflow diario de GitHub Actions con `rclone` + `age` hacia Google Drive (`docs/backup.md`).
