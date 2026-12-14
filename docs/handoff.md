# Handoff de sesión — LTJ APP

> Fecha: **07/12/2026**. Documento de traspaso para retomar en una sesión nueva.
> Leer junto con `AGENTS.md`, `context.md`, `docs/stack.md`, `docs/especificacion-edp.md` y `docs/backup.md`.

## 0. Prompt para una sesión nueva

```text
Proyecto LTJ APP en C:\LTJ APP (Vite + React 19 + TS + Tailwind 4 + PWA + Supabase).
Lee AGENTS.md y docs/handoff.md, luego context.md.
Estado: auth, catálogos, reports CRUD, EDP/PDF con HES y pagos, alertas, auditoría,
borrador/outbox offline y cierre por inactividad implementados y probados.
El backup diario está implementado; faltan los 5 secretos de GitHub, la primera
copia y la prueba de restauración.
El código de instalación PWA y confirmaciones nativas se incorporó en 1423d95.
El handoff y los docs se commitearon después; el working tree queda limpio.
Usa npm.cmd / npx.cmd. No guardes contraseñas, tokens ni service_role en el repo.
El repositorio es público: no subir secretos. No commitees sin confirmación.
Siguiente tarea: <indicar aquí>.
```

---

## 1. Resumen

La app es un **MVP funcional** de la PWA de León Tribu Judá:

- Auth real con Supabase, sesión persistente, guard de rutas y logout.
- Catálogos de constructoras, obras, camiones y conductores (lectura).
- Reports CRUD con borrador local y outbox offline.
- EDP por obra/período con snapshot, IVA 19 %, PDF en Storage, HES y pagos parciales.
- Alertas derivadas de vencimiento, HES y saldo.
- Auditoría global y por registro, solo admin.
- Cierre de sesión por inactividad y access token de 120 s.
- Workflow de backup diario cifrado a Google Drive.
- PWA instalable, service worker y tests unitarios/CI.
- Suite E2E de Playwright (login, reports, offline, EDP/HES/pagos), pendiente de ejecutar con credenciales.

**Repositorio:** `MVFDevs/LTJ-APP` (público), rama `main`.
**Último commit de código:** `1423d95 feat: instalacion PWA y confirmaciones nativas`.
**Working tree:** limpio tras el commit de docs posterior. El detalle de los cambios está en la sección 6.

---

## 2. Cómo retomar

### Entorno

- Windows + PowerShell.
- Node `v26.14.0`, npm `11.21.3`, Git `2.56.1`.
- Usar **`npm.cmd`** y **`npx.cmd`** (los `.ps1` pueden estar bloqueados).

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run test:e2e
npm.cmd run build
npm.cmd run preview
```

- Dev: `http://127.0.0.1:5173`.
- Build/PWA: `npm.cmd run build` y `npm.cmd run preview`.
- `.env.local` ya existe con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`; está ignorado por Git.
- `.env.example` es la plantilla. **No guardar `service_role` en el cliente.**
- El repositorio es **público**. No commitear secretos ni archivos `.env.local`.
- `.agents/`, `.opencode/` e `.impeccable/` están en `.gitignore` (tooling local).

### Usuarios

| Correo | Nombre | Rol | Estado |
|---|---|---|---|
| `martin@example.com` | Martín Vallejos | `admin` | Confirmado y activo |
| `cesar@example.com` | César Palma Alvarez | `admin` | Confirmado y activo |

La contraseña **no está guardada** en el repo ni en la documentación. No pedirla ni escribirla en archivos.

### Supabase y MCP

- **Project ref:** `curjpslvcgmlnojainxa`
- **URL:** `https://curjpslvcgmlnojainxa.supabase.co`
- **MCP Supabase:** autenticado en OpenCode; configurado en `C:\Users\Martin\.config\opencode\opencode.json`.
  - Si vuelve a pedir auth: `/mcps` → `supabase`.
  - No ejecutar `opencode mcp auth` desde la shell.
- **Skills:** `.agents/skills/supabase` y `.agents/skills/supabase-postgres-best-practices`.
  - Cargar `supabase-postgres-best-practices` antes de tocar esquema/RLS.
  - Cargar `supabase` para Auth, Storage o MCP.
- **Figma MCP:** limitado por cupo del plan Starter. No crear páginas nuevas.

### Auth

- **Signup público:** cerrado (`disable_signup=true`).
- **Auto-confirmación:** off (`mailer_autoconfirm=false`).
- **Access token:** **120 s**.
- **Refresh token rotation:** activa, reuse interval **10 s**.
- **Time-box / Inactivity timeout:** solo plan Pro; **no disponibles en Free**.
- **Cierre por inactividad:** `IdleLogout` a los **15 min** en el cliente.
- **Sesión:** `signIn` actualiza `ltj-last-activity`; `signOut` la limpia; al reabrir después de 15 min se cierra la sesión.
- El dashboard de Supabase puede mantener su cookie de sesión: cerrar sesión al terminar si no se usa.

---

## 3. Estado de la app

### Rutas

| Ruta | Pantalla |
|---|---|
| `/login` | Login real con Supabase |
| `/` | Inicio: KPIs, alertas y accesos rápidos |
| `/alertas` | Todas las alertas |
| `/auditoria` | Historial global y por registro (solo admin) |
| `/reports` | Historial de reports, filtro por mes y outbox |
| `/reports/nuevo` | Nuevo report con borrador local |
| `/reports/:id/editar` | Edición de report |
| `/pagos` | EDP por período, PDF, HES y pagos |
| `/gestion` | Catálogos reales (solo lectura) |

### Archivos clave

- `src/App.tsx` — rutas, `RequireAuth`, `LoginRoute`, lazy loading.
- `src/components/auth/AuthProvider.tsx` — sesión, perfil, signIn/out.
- `src/components/IdleLogout.tsx` + `src/lib/idle.ts` — cierre por inactividad.
- `src/lib/db.ts` — Dexie: `reportDrafts` y `outbox`.
- `src/lib/offline.ts` — borrador, enqueue, sync, detección de red.
- `src/components/OutboxSync.tsx` — sync al montar, `online` y `focus`.
- `src/features/reports/ReportForm.tsx` — formulario, borrador, offline.
- `src/features/catalogs/use-catalogs.ts` — catálogos compartidos.
- `src/features/edp/service.ts` — EDP, PDF, HES, pagos, descarga.
- `src/features/edp/pdf/EdpDocument.tsx` — PDF A4 (12 filas/página).
- `src/features/alerts/use-alerts.ts` — alertas derivadas de `v_edp_estado`.
- `src/features/audit/service.ts` + `src/pages/AuditPage.tsx` — auditoría.
- `src/pages/*` — Home, Alerts, Reports, EditReport, NewReport, Payments, Management, Audit, Login, NotFound.
- `src/components/layout/*` — shell responsive, sidebar, bottom nav, top bar.
- `supabase/migrations/*` — esquema y funciones.
- `.github/workflows/ci.yml` y `backup.yml` — CI y backup.
- `scripts/export-json.mjs`, `export-storage.mjs`, `backup-manifest.mjs` — backup.
- `e2e/*.spec.ts` + `e2e/helpers.ts` + `playwright.config.ts` — suite E2E (ver `docs/e2e.md`).

### Detalles de implementación

- **Reports:** `client_id` UUID para idempotencia; N° de boleta único del talonario. Si está en un EDP, la lista lo marca **En EDP** y el trigger bloquea la edición. La lista se filtra por mes y carga hasta 1000 filas del período.
- **Draft:** autosave con debounce de 500 ms; se restaura al reabrir; se borra al guardar o encolar.
- **Outbox:** estados `pending`/`syncing`/`error`/`conflict`; **Corregir N°** para conflictos; sync con lock global al montar, `online` y `focus`.
- **Catálogos offline:** TanStack Query Persist guarda solo `['catalogs']` en `localStorage` por 7 días.
- **EDP:** `generar_edp(obra, periodo)` inserta la cabecera, el snapshot de items y calcula neto/IVA/total **desde `edp_items`**, no desde reports vivos. `fecha_envio` se fija al generar.
- **PDF:** A4 vertical, 12 filas por página, totales y firma en la última, pie con usuario/fecha/página. Ruta única por intento; si falla el insert de `edp_pdf`, el reintento no se bloquea (puede quedar un PDF huérfano en Storage).
- **HES:** número + fecha obligatorios; validación en formulario y check en DB.
- **Pagos:** múltiples abonos; saldo = total − suma(pagos); sobrepago permitido; solo admin. `client_id` generado en el formulario para que un reintento no duplique el pago.
- **Alertas:** derivadas, no persistidas. Vencido, por vencer, HES pendiente (según `dias_alerta_hes`) y saldo parcial. `fetchActiveEdps` filtra `saldo_clp > 0`.
- **Auditoría:** `/auditoria` solo admin; filtros por entidad, acción, fecha e ID; detalle antes/después/metadata; paginación de 50; enlaces “Historial” desde EDP y reports.
- **Sesión:** access token 120 s; refresh rotation; `IdleLogout` a los 15 min; en Free no hay timeout del servidor.
- **PWA:** `vite-plugin-pwa`; `devOptions.enabled=false`; service worker en el build de producción. `vite.config.ts` incluye `manifest.id: '/'` y `preview.allowedHosts: ['.trycloudflare.com']` para probar con túnel.
- **Backup:** workflow diario (06:00 UTC) + JSON/Storage/manifest + `age` + `rclone`; retención diaria/mensual. Ver `docs/backup.md`.

---

## 4. Estado de Supabase

### Migraciones

| Versión remota | Nombre |
|---|---|
| `20261207013320` | `initial_schema` |
| `20261207013458` | `revoke_anon_grants` |
| `20261207013620` | `security_hardening` |
| `20261207022757` | `fix_report_lock_trigger` |
| `20261207023238` | `generar_edp` |

> Aplicadas vía MCP y no registradas en el historial de la CLI:
> `20261207060000_generar_edp_totals_from_items.sql` y `20261207070000_protect_edp_delete.sql`.
> Antes de usar la CLI, ejecutar `supabase db pull`.

### Esquema

13 tablas en `public`:

`roles`, `profiles`, `constructoras`, `obras`, `obra_representantes`, `camiones`, `conductores`, `reports`, `edp`, `edp_items`, `edp_pagos`, `edp_pdf`, `audit_log`.

- 13/13 con RLS.
- **41 políticas**.
- **19 triggers en `public`** (+1 en `auth.users`).
- Vista `v_edp_estado` con plazo, cobro y saldo.
- Bucket privado `edp` con políticas.
- `anon` sin grants de tablas; `authenticated` con grants y RLS.
- `edp_admin_delete` fue eliminado: el cliente no puede borrar EDPs ni arrastrar pagos/items/PDFs.

### Seguridad

- `reports_lock_if_emitted` devuelve `NEW` en UPDATE y `OLD` en DELETE.
- `security_hardening` separó políticas de escritura, agregó `(select auth.uid())`, fijó `search_path` y revocó funciones trigger.
- `get_issues` deja **3 warnings intencionales** (`es_admin`, `es_activo`, `registrar_descarga`).
- `generar_edp` es security invoker, con check de admin.
- Signup público cerrado y auto-confirmación off.
- Access token 120 s; refresh rotation activa.
- Repositorio público: no hay `service_role`, tokens ni contraseñas.

### Datos actuales

- **Usuarios:** 2 admin.
- **Catálogos:** 4 constructoras, 4 obras, 2 camiones, 2 conductores; 0 representantes.
- **Reports:** 0.
- **EDP / items / pagos / PDFs:** 0.
- **audit_log:** 50 movimientos (incluye pruebas y limpiezas).
- **Storage `edp`:** vacío.
- **Secretos:** `.env.local` solo URL + publishable key; no `service_role`.

---

## 5. Pruebas realizadas

| Flujo | Resultado |
|---|---|
| Login real | OK |
| Crear/editar/anular report | OK |
| Generar EDP + PDF + HES + pago parcial | OK |
| Totales del EDP desde items | OK; probado con rollback ($12.345 neto, $2.346 IVA, $14.691 total) |
| Alertas y enlace al período | OK |
| Borrador y outbox offline | OK |
| Sync al reconectar | OK |
| Auditoría global | OK; 50 movimientos, filtros y detalle |
| Auditoría por registro | OK; deep link con 2 movimientos y “Limpiar” |
| Backup manifest | OK localmente |
| Workflow de backup | No ejecutado; faltan secretos |
| PWA por túnel | Preview/túnel respondieron 200; falta confirmar instalación en el teléfono |
| `lint` / `typecheck` / `build` | OK |
| Tests | **15 tests en 5 archivos** |
| E2E Playwright | Suite creada; humo de login OK. Autenticados **sin ejecutar**: faltan `E2E_EMAIL`/`E2E_PASSWORD` en `.env.e2e` |

Archivos de test: `offline.test.ts`, `service.test.ts`, `idle.test.ts`, `InstallAppButton.test.tsx`, `confirm.test.ts`.

---

## 6. Cambios incorporados en `1423d95`

El código de PWA install/confirmaciones ya está commiteado:

- `src/components/InstallAppButton.tsx` + `.test.tsx` — instalación PWA con `beforeinstallprompt` / `navigator.install`; integrado en `LoginPage`.
- `src/lib/confirm.ts` + `.test.ts` — confirmaciones con `<dialog>` nativo; usado en `ReportsPage` para anular/descartar.
- `src/index.css` — estilos de `dialog::backdrop` y `dialog:modal`.
- `src/pages/LoginPage.tsx` — botón de instalación, `autoComplete="username"`, se quitó `noValidate`, texto “León Tribu Juda” (sin tilde; revisar si es intencional).
- `src/pages/ReportsPage.tsx` — usa `confirmDialog`.
- `package.json` / `package-lock.json` — `jsdom` como dev dependency.
- `vite.config.ts` — `manifest.id: '/'` y `preview.allowedHosts: ['.trycloudflare.com']`.
- `.mwgrc` queda **ignorado** en `.gitignore` (config local de tooling).

Este handoff y los docs actualizados (`context.md`, `AGENTS.md`, `README.md`, `docs/stack.md`, `docs/pwa.md`, `docs/backup.md`, `supabase/README.md`, `DESIGN.md`) se commitearon en el commit de docs inmediatamente posterior a `1423d95`.

**Estado:** `lint`, `typecheck`, `test` (15) y `build` pasan.

---

## 7. Limitaciones y riesgos conocidos

- **Backup implementado, no ejecutado:** faltan los 5 secretos de GitHub, la primera copia y la restauración.
- **Sesión en Free:** no hay time-box ni inactivity timeout de Supabase. El cierre por inactividad es del cliente (15 min); si la app queda cerrada, el refresh token sigue en `localStorage` hasta que se reabra y el chequeo lo revoque.
- **PWA:** `npm run dev` no registra service worker. Para instalar/probar offline usar `build` + `preview` + HTTPS (túnel) o `adb reverse`.
- **Túnel:** la URL de `trycloudflare.com` es temporal y pública mientras esté abierta. `preview.allowedHosts` es necesario o Vite devuelve 403. Cerrar el túnel al terminar.
- **PDF multi-página:** 12 filas/página; no se probó con 15+ filas ni textos de dos líneas.
- **Reports:** filtro por mes con tope de 1000 filas; si un mes lo supera, paginar.
- **Outbox:** el sync inserta con la sesión actual; si otro usuario inicia sesión en el mismo dispositivo, el report se atribuye a esa sesión.
- **PDF huérfano:** si la subida funciona y falla el insert de `edp_pdf`, queda un objeto sin fila; el reintento ya no se bloquea, pero hay que limpiar Storage si se acumula.
- **Borrado de EDP:** el cliente ya no puede borrar; `service_role`/SQL Editor sí, pero no borra el PDF de Storage.
- **Figma:** MCP bloqueado por cupo del plan Starter. No crear páginas nuevas.
- **E2E:** suite Playwright creada (`docs/e2e.md`) pero **sin ejecutar** contra Supabase: requiere credenciales en `.env.e2e`. Crear/editar/anular report, outbox offline y EDP/HES/pago quedan por validar en un run real. Los tests escriben en la base real y `edp.spec.ts` es destructivo (`E2E_EDP=1`).
- **Repo público:** cualquier secreto se expone; `.env.local` y tooling están ignorados.
- **`.mwgrc`:** está ignorado; es config local de tooling.

---

## 8. Próximos pasos recomendados

1. **Probar la instalación PWA en el teléfono** (commit `1423d95`) y revisar si el texto “Juda” sin tilde es intencional o debe volver a “Judá”.
2. **Configurar el backup:** crear los 5 secretos (`SUPABASE_DB_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RCLONE_CONFIG`, `AGE_PUBLIC_KEY`), ejecutar `workflow_dispatch`, verificar el `.age` en Drive y probar restauración.
3. **Ejecutar y estabilizar la suite E2E:** completar `.env.e2e`, correr `npm.cmd run test:e2e`, ajustar selectores si fallan y decidir si `edp.spec.ts` va contra un proyecto de prueba.
4. **Deploy a Cloudflare Pages** con `app.leontribujuda.cl`.
5. **Datos reales:** representantes, reports y cierre de mes.
6. **Figma:** cuando se restablezca el cupo, migrar cards/fields/sidebar/tabla/filtros in place.
7. **Opcional:** editar `fecha_envio`, ajustes de firma/emisor, “Generar todos” con ZIP, reemisión de EDP, notificaciones.

---

## 9. Reglas para la próxima sesión

- Leer `AGENTS.md`, `docs/handoff.md`, `context.md`, `docs/stack.md` y `docs/especificacion-edp.md` antes de tocar código.
- Mantener el stack: **Vite + React + TypeScript + Tailwind 4 + Supabase + @react-pdf/renderer**. No introducir Next.js/ExcelJS.
- No guardar contraseñas, `service_role` ni tokens en el repo.
- No editar `.agents/` ni crear páginas nuevas en Figma.
- Usar `npm.cmd` / `npx.cmd`.
- Antes de esquema/RLS: cargar `supabase-postgres-best-practices`, revisar tablas y correr `get_issues`.
- Revisar `git status` antes de commitear. **No commitear sin confirmación.**
- Si se limpian datos de prueba, `audit_log` es inmutable y conserva el historial.
- Cerrar túneles/preview y la sesión del dashboard de Supabase al terminar.
- Mantener el working tree limpio y sin secretos; no commitear sin confirmación.
