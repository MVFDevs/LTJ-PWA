# LTJ APP · Decisiones de stack (propuesta $0)

> Fecha: 06/12/2026 · Estado: **decidido** (SPA Vite; Next.js queda como alternativa si aparece una necesidad real de servidor).
> Sustituye la sección 5 de `context.md`.
> Reglas y diseño del EDP en `docs/especificacion-edp.md`.

---

## 1. Restricciones confirmadas

- **2 usuarios** (ambos admin hoy), con modelo de roles extensible.
- **Presupuesto $0/mes**; Google Drive de 2 TB ya pagado por el usuario.
- **Borrador local** y sincronización al recuperar internet.
- **Salida PDF** con diseño profesional, no Excel.
- **N° de report desde talonario físico** (manual, único). El EDP **no lleva número**: se identifica por obra + período.
- **Solo admin** registra pagos; el resto de roles podrá existir a futuro.
- **EDP primero, HES después**: el EDP se envía el último día del mes; la HES es la aprobación del cliente y requiere **número + fecha de recepción**, sin archivos.
- **El plazo de pago corre desde el envío del EDP**; la HES se marca aparte para medir cuánto demora la aprobación.
- **Pagos parciales:** el cliente puede pagar menos y completar después. Se registra cada abono y se calcula el saldo. Se permite sobrepago; el saldo pendiente se gestiona fuera de la app.
- **Valores netos** en los reports; el IVA 19 % se agrega en el EDP.
- **Orden del EDP:** por fecha del report ascendente; empate por N° de report.
- **Plazo y ventana de aviso por obra.**
- **Firma configurable** en ajustes.
- **Todo movimiento debe quedar auditado** (quién, qué, cuándo y valores antes/después).
- **Dominio propio:** `leontribujuda.cl`.

---

## 2. Stack propuesto

| Capa | Elección | Alternativa descartada |
|---|---|---|
| Frontend | **Vite 8 + React 19 + TypeScript strict** | Next.js 16 |
| Ruteo | **React Router 8** (SPA) | Next App Router |
| UI | **Tailwind 4 + shadcn/ui adaptado a tokens LTJ + Phosphor** | `@material/web`, MUI |
| Formularios | **react-hook-form + Zod 4** | Server Actions |
| Datos | **supabase-js + TanStack Query 5 (persistencia IndexedDB)** | SWR, fetch manual |
| Offline | **Dexie (borradores + outbox) + vite-plugin-pwa** | Offline-first completo (CRDT/sync engine) |
| Backend | **Supabase Free** (Postgres + Auth + RLS + Storage) | Firebase, PocketBase, D1/Workers |
| PDF | **@react-pdf/renderer en cliente + Supabase Storage** | ExcelJS, Puppeteer, pdf-lib |
| Hosting | **Cloudflare Pages Free + `app.leontribujuda.cl`** | Vercel (Hobby prohíbe uso comercial) |
| Backups | **GitHub Actions diario + rclone → Google Drive (2 TB)** | Supabase Pro |
| Tests | **Vitest (15 unitarios) + Playwright (suite creada, sin ejecutar)** | — |
| Costo | **US$0/mes** | ~US$45/mes con Vercel Pro + Supabase Pro |

**Cambio principal:** el entregable es **PDF**, no `.xlsx`. Eso elimina ExcelJS y la necesidad de un runtime Node en servidor. La app vive como SPA estática + Supabase, sin servidor propio.

---

## 3. Por qué SPA y no Next.js

Next.js se justificaba para generar Excel en servidor y para SSR. Con PDF en cliente y una app 100 % autenticada:

- No hay SEO ni rutas públicas que renderizar.
- El offline es más simple sin RSC: el shell y los datos se cachean sin pelear con el service worker ni con cookies de auth.
- No hay servidor que mantener, parchear ni pagar.
- El bundle de PDF se carga con `import()` dinámico solo al generar el documento.

Next.js sigue siendo válido si más adelante aparece una necesidad real de servidor (correos automáticos, integraciones, API pública). Migrar una SPA pequeña a Next es mucho menos costoso que mantener complejidad que hoy no se usa.

---

## 4. Presupuesto: $0/mes

| Servicio | Plan | Límite / costo | Uso estimado LTJ |
|---|---|---|---|
| Cloudflare Pages | Free | Ancho de banda y requests sin cobro; 500 builds/mes; uso comercial permitido | < 10 builds/mes |
| Supabase | Free | 500 MB DB, 1 GB Storage, 50.000 MAU; pausa tras ~1 semana sin uso; sin backups | < 20 MB DB, < 200 MB Storage |
| GitHub Actions | Free | 2.000 min/mes en repo privado | ~90 min/mes (backup diario) |
| Google Drive | Plan personal ya pagado | 2 TB | < 1 GB de respaldos |
| Dominio | Ya pagado | `leontribujuda.cl` | renovación anual existente |
| rclone + age | Open source | $0 | backup cifrado |
| Resend (opcional) | Free | 3.000 correos/mes | 0 en MVP |

**Costo real: US$0/mes.** El único upgrade que tendría sentido más adelante es **Supabase Pro (US$25/mes)** por backups gestionados y para eliminar la pausa; no el hosting.

### Backups en Google Drive

- **Frecuencia diaria** (03:00 America/Santiago). Los datos son de cobranza; una ventana de 7 días es demasiado.
- **Contenido:** dump SQL (`supabase db dump` o `pg_dump` vía session pooler), export JSON/CSV de las tablas de negocio, PDFs del bucket `edp/` y un `manifest.json` con conteos, tamaños y SHA-256.
- **Cifrado:** el paquete se cifra con `age` antes de subirlo. La clave privada queda fuera del repo y de GitHub; la pública puede vivir en el repo. Alternativa: `gpg --symmetric` con passphrase en un gestor de contraseñas.
- **Destino:** `gdrive:LTJ-APP/backups/daily/YYYY-MM-DD/` (y `monthly/YYYY-MM/` el día 1) vía rclone. El token de rclone va en un GitHub Secret; la cuenta de Google debe tener 2FA.
- **Retención:** 90 copias diarias + 12 mensuales; el workflow elimina las más antiguas.
- **Restauración:** prueba trimestral en un Supabase local o en un proyecto de prueba. Un backup no verificado no cuenta.
- **Usuarios de Auth:** son 2 y se recrean manualmente; si se quiere un respaldo completo, incluir el esquema `auth` en el dump.

GitHub Actions ejecuta el job aunque el PC esté apagado, y 3 minutos diarios caben de sobra en el plan gratis. Detalle operativo, secretos y restauración en `docs/backup.md`.

---

## 5. Salida PDF (no Excel)

El flujo actual es Excel → PDF para que el cliente no modifique los datos. La app genera el documento final directamente:

1. Al **emitir** un EDP se congela su contenido en `edp_items` (snapshot de reports).
2. Se genera el PDF en el navegador con `@react-pdf/renderer`.
3. Se sube a Supabase Storage (bucket privado `edp/`) y se registra la versión en `edp_pdf` (ruta, SHA-256, usuario, fecha y versión de plantilla).
4. El botón "Descargar" entrega **la última versión guardada**, no una regeneración. Si hay una corrección, se reemite y sube una nueva versión.
5. En Android, "Compartir" usa `navigator.share({ files })` para enviar el PDF por WhatsApp o correo.
6. "Generar todos" descarga un `.zip` (con `fflate`) en vez de abrir una descarga por obra.

La propuesta visual está en `docs/mockups/edp-propuesta.pdf`: A4 vertical, cabecera de marca, tabla de 6 columnas, totales con IVA y pie con usuario, fecha/hora y página. Reemplaza el Excel angosto y **elimina el número de EDP**; el documento se identifica por obra + período (ej. `Estado de Pago · Noviembre 2026`).

Detalle completo en `docs/especificacion-edp.md`.

---

## 6. Ciclo EDP → HES → pagos

```
Borrador → Emitido → Enviado → HES recibida → Pagos parciales → Pagado
             │           │            │              │
          PDF +       fecha_envio   hes_fecha     edp_pagos
          snapshot
```

- **EDP** se emite y envía el último día del mes con los viajes de ese mes.
- **HES** es la aprobación del cliente. No requiere archivo, pero sí **`hes_numero` + `hes_fecha`** al registrarla.
- **Plazo:** corre desde `fecha_envio`; vencimiento = `fecha_envio + plazo_pago_dias` de la obra. La HES no detiene el reloj, solo se registra para medir la demora de aprobación.
- **Pagos:** el cliente puede pagar menos del total y completar después. Cada abono se registra en `edp_pagos` con monto, fecha, nota y usuario. Solo un `admin` puede hacerlo.
- **Saldo:** `saldo_clp = total_clp - suma(edp_pagos.monto_clp)`. El EDP pasa a `Pagado` cuando el saldo es 0 o negativo. Se permite sobrepago; el saldo pendiente se gestiona fuera de la app.
- **Dos estados:** `estado_plazo` (`Sin enviar`, `Al día`, `Por vencer`, `Vencido`, `Pagado`) y `estado_cobro` (`Sin pago`, `Parcial`, `Pagado`). La UI muestra ambos; un pago parcial no oculta la mora.
- **Ejemplo:** EDP enviado el 30/11/2026, plazo 30 días. Si el 15/12 paga $500.000 de $916.300, queda **Al día · Parcial**, saldo $416.300. Si al 31/12 no llega el resto, pasa a **Vencido · Parcial**.

Detalle en `docs/especificacion-edp.md`.

---

## 7. Offline: alcance MVP

Alcance confirmado: **borrador local + sincronización al recuperar internet**. No se implementa offline-first completo.

- **Borrador:** cada formulario (Nuevo Report, HES, pago) autoguarda en IndexedDB con debounce. Si se cierra la app o se corta la señal, se recupera.
- **Envío sin conexión:** el registro se encola en `outbox` con un `client_id` UUID y se muestra como "pendiente de envío".
- **Sincronización:** al evento `online`, al volver a foco y con reintento manual. Reintentos con backoff; el error se muestra por registro.
- **Idempotencia:** `reports.client_id` y `edp_pagos.client_id` únicos + `on conflict do nothing` para no duplicar al reintentar.
- **Lectura offline:** TanStack Query persiste la última copia en IndexedDB (máx. 7 días) y muestra "datos sin actualizar".
- **Auth:** el borrador y la cola no dependen de una sesión válida; al reconectar se refresca el token antes de sincronizar.
- **N° de boleta:** viene del talonario, se ingresa manual. `unique` sobre reports no anulados. Si al sincronizar choca con otro usuario, el registro queda como `conflicto` en la cola local y se pide revisión; no se descarta.

Fuera del MVP: edición offline de datos existentes, resolución automática de conflictos, push notifications.

### PWA móvil + desktop

- Un solo código responsive: **bottom nav** en móvil y **sidebar** en desktop, con los mismos datos y permisos.
- Instalable en **Android Chrome** y **desktop Chrome/Edge** (`display: standalone`), servida desde `app.leontribujuda.cl`.
- Manifest con iconos 192/512/maskable y atajos a "Nuevo Report" y "Estados de Pago".
- Service worker: precache del shell, `NetworkFirst` para navegación, `StaleWhileRevalidate` para assets y **`NetworkOnly` para Supabase Auth/REST/Storage**. La capa offline de datos vive en IndexedDB, no en el service worker.
- Actualización con prompt ("Nueva versión disponible") para no romper una sesión a mitad de un registro.
- Pruebas en 390 × 844 y 1440 × 900; instalación y modo avión en Android.
- Detalle en `docs/pwa.md`.

---

## 8. Seguridad, roles y auditoría

### Roles

- **Auth:** Supabase email/contraseña, registro público deshabilitado. Los usuarios se crean desde el dashboard/Admin API.
- **Roles extensibles:** tabla `roles (codigo, nombre, descripcion)` + `profiles.rol_codigo`. Seed inicial: `admin`, `operador`. Agregar roles futuros (`consulta`, `chofer`) es insertar una fila.
- Ambos usuarios actuales son `admin`, pero las políticas ya distinguen roles.
- **RLS en todas las tablas**; el cliente usa solo `anon key`. `service_role` vive únicamente en el job de backup.
- **Pagos:** `insert/update/delete` de `edp_pagos` solo si el usuario es `admin`, aplicado en RLS.

### Auditoría

- **Tabla `audit_log`** con `user_id`, `user_email`, `user_nombre`, `accion` (`INSERT`/`UPDATE`/`DELETE`), `entidad`, `entidad_id`, `antes jsonb`, `despues jsonb`, `metadata jsonb`, `created_at`.
- **Triggers en todas las tablas de negocio** (reports, edp, edp_items, edp_pagos, edp_pdf, obras, etc.) usando `auth.uid()`. Función genérica `audit_row()` `security definer` con `search_path` fijo. Así se registra cualquier cambio aunque venga de la app, un script o el dashboard.
- **Documentos:** cada fila de `edp_pdf` registra versión, SHA-256, usuario y fecha; el trigger deja el evento. El PDF muestra usuario, fecha/hora y página; las descargas se registran con una RPC `registrar_descarga(pdf_id)`.
- **Inmutabilidad:** `audit_log` no tiene políticas de update/delete para usuarios autenticados; solo el trigger (security definer) inserta. Así el log no se puede alterar desde la app.
- **Login/logout:** se consultan en los logs de Supabase Auth; no se duplican en `audit_log` para no capturar eventos falsificables desde el cliente.
- **UI:** vista global `/auditoria` solo para `admin`, con filtros y enlaces de historial por EDP/report.
- **Borrado controlado:** `activo` en catálogos, `anulado` en reports. Los pagos solo los corrige un `admin` y el trigger guarda el antes/después; se prefiere un registro de ajuste a un delete.

---

## 9. Modelo de datos mínimo

```
roles                (codigo PK, nombre, descripcion)
profiles             (id uuid PK -> auth.users, nombre, rol_codigo FK, activo)
constructoras        (id, nombre, activo)
obras                (id, constructora_id, nombre, plazo_pago_dias,
                      dias_aviso_vencimiento int default 5,
                      dias_alerta_hes int default 10, activo)
obra_representantes  (id, obra_id, nombre, email, telefono)
camiones             (id, patente, tonelaje, activo)
conductores          (id, nombre, telefono, activo)
reports              (id, client_id uuid, numero int, fecha date, origen, destino,
                      monto_neto_clp int, obra_id, camion_id, conductor_id,
                      anulado bool, created_by, created_at, updated_at)
edp                  (id, obra_id, periodo date, fecha_emision date, fecha_envio date,
                      hes_fecha date, hes_numero text null,
                      iva_pct numeric(5,2) default 19.00,
                      total_neto_clp int, iva_clp int, total_clp int,
                      emitido_at timestamptz)
edp_items            (id, edp_id, report_id, numero int, fecha date, origen, destino,
                      monto_neto_clp int, camion text, conductor text)  -- snapshot
edp_pagos            (id, client_id uuid, edp_id, monto_clp int, fecha_pago date,
                      nota text, created_by, created_at)
edp_pdf              (id, edp_id, version int, path text, sha256 text,
                      template_version text, generated_by uuid, created_at timestamptz)
audit_log            (id, user_id, user_email, user_nombre, accion, entidad,
                      entidad_id, antes jsonb, despues jsonb, metadata jsonb, created_at)
```

Reglas:

- **HES:** `(hes_fecha is null and hes_numero is null) or (hes_fecha is not null and hes_numero is not null)`.
- **Orden del EDP:** `order by fecha asc, numero asc`.
- `unique (numero)` en reports; un report anulado conserva su número.
- `unique (obra_id, periodo)` en `edp`; **no hay número de EDP**.
- `unique (edp_id, report_id)` en `edp_items`; un report pertenece a un solo EDP no anulado.
- `unique (edp_id, version)` en `edp_pdf`.
- `unique (client_id)` en `edp_pagos` y `reports` para idempotencia offline.
- `periodo` es el primer día del mes (check constraint).
- `reports` incluido en un EDP emitido queda bloqueado para edición.
- Montos en **CLP netos enteros** (`integer`); el IVA se agrega en el EDP. Nada de floats.
- Fechas de negocio como `date`; solo `created_at`/`emitido_at` como `timestamptz`.
- Vista SQL `v_edp_estado` con `fecha_vencimiento`, `dias_desde_envio`, `dias_hasta_hes`, `dias_desde_hes`, `pagado_clp`, `saldo_clp`, `estado_plazo` y `estado_cobro`.
- Formateo con `Intl.NumberFormat('es-CL')`.
- Triggers de auditoría en todas las tablas de negocio; `audit_log` es solo lectura para admin.

---

## 10. Impacto en la UI

Las pantallas actuales de Figma deben ajustarse:

- **Nuevo Report:** etiquetar el monto como **neto** y mostrar el IVA 19 % y el total estimado como ayuda, para evitar confusiones con el valor que paga la obra.
- **Estados de Pago / EDP:** reemplazar "Marcar Pagado" por **"Registrar pago"** (monto, fecha, nota). Mostrar dos chips: plazo y cobro, más `Pagado $X de $Y · Saldo $Z`.
- **HES:** mostrar fecha de recepción y días desde el envío; estado pendiente/recibida.
- **Historial:** pestaña de auditoría por EDP/report y vista global para admin.
- **Inicio / desktop:** el "saldo por constructora" debe sumar `saldo_clp`, no el total emitido. Las obras pagadas no suman.
- **Alertas:** EDP vencido, saldo parcial y HES pendiente hace más de `dias_alerta_hes`.

Esto se migra en Figma cuando el cupo MCP se restablezca; el código puede avanzar con los componentes existentes.

---

## 11. Herramientas de desarrollo

- **TypeScript strict**, tipos de Supabase generados con `supabase gen types`.
- **Migraciones SQL** versionadas en `supabase/migrations`; nada de cambios solo por dashboard.
- **Oxlint** (template Vite 8); Prettier opcional.
- **GitHub Actions:** typecheck, lint, unit tests, build y backup diario.
- **Supabase local** (Docker) para desarrollo y tests de integración.
- **Cloudflare Pages:** fallback SPA `/* /index.html 200`.
- **Sentry Free** (opcional).

---

## 12. Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Next.js + ExcelJS | Servidor y complejidad que el PDF en cliente elimina; Vercel Hobby prohíbe uso comercial |
| Firebase | NoSQL, agregados y reportes relacionales incómodos; lock-in |
| PocketBase / Appwrite self-host | Ahorra Supabase pero agrega servidor que mantener |
| Cloudflare Workers + D1 | $0 y sin pausa, pero hay que construir auth, sesiones, reset y RLS a mano |
| Google Sheets como backend | Frágil, sin integridad ni auditoría |
| Excel como entregable | El cliente ya recibe PDF; ExcelJS añade peso sin beneficio |
| Supabase Pro ahora | US$25/mes evitable: el backup diario a Drive cubre la necesidad |

---

## 13. Plan de arranque

1. ✅ Scaffold Vite + TS + Tailwind 4 + shadcn con los tokens de `DESIGN.md`.
2. ✅ Proyecto Supabase Free; migraciones del modelo; RLS; roles; triggers de auditoría; bucket `edp`; usuarios admin creados.
3. ✅ Login real con Supabase, sesión persistente, guard de rutas y layout móvil/desktop.
4. ✅ Reports CRUD + borrador/outbox offline con IndexedDB y sincronización automática.
5. ✅ EDP: snapshot, PDF, Storage, HES y pagos parciales, probado end-to-end.
6. ✅ Alertas de vencimiento, HES y saldo; auditoría global y por registro.
7. PWA ✅; backup diario implementado (faltan secretos y restauración); deploy a Cloudflare Pages pendiente con `app.leontribujuda.cl`.

**Estado 07/12/2026:** pasos 1–6 completados. Login real, catálogos, Reports CRUD, borrador/outbox offline, EDP/PDF, HES, pagos, alertas y auditoría probados contra Supabase. Hay **15 tests unitarios (Vitest)** y CI; backup implementado, faltan secretos/restauración y ejecutar la suite E2E de Playwright. La instalación PWA y las confirmaciones nativas se incorporaron en el commit `1423d95`.

---

## 14. Decisiones abiertas

1. ¿Se necesita un segundo PDF de "estado de cuenta" con pagos y saldo? (default: no por ahora)
2. ¿La app vive en `app.leontribujuda.cl` o en el dominio raíz? (default: `app.`)
