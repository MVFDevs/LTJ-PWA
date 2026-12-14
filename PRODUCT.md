# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + shadcn/ui + Supabase Free (Postgres, Auth, RLS, Storage) + Cloudflare Pages Free

## Users

2 administradores (hoy ambos con rol admin; modelo extensible a otros roles en el futuro), operando en terreno y oficina para registrar reports, emitir Estados de Pago (EDP) y controlar cobranza.

## Product Purpose

Digitalizar el flujo operativo y de cobranza de LTJ (León Tribu de Judá): registrar reports provenientes de talonario físico, emitir mensualmente Estados de Pago (EDP) en PDF profesional, registrar la aprobación del cliente (HES) y controlar pagos parciales o totales, manteniendo respaldo y auditoría completa a costo $0/mes.

## Positioning

Elimina errores manuales de Excel al congelar snapshots auditados por cada emisión de EDP y generar PDFs profesionales listos para enviar desde terreno o escritorio, con borradores offline y trazabilidad completa sin costo mensual de infraestructura.

## Operating Context

- **Terreno / móvil (PWA):** carga de reports con borrador local offline (Dexie) y sincronización al recuperar conexión; compartir PDF por WhatsApp o correo vía `navigator.share`.
- **Cierre mensual:** emisión de EDP el último día del mes (agrupando reports no anulados ni facturados por obra y período), descarga individual o masiva en `.zip`.
- **Seguimiento administrativo:** registro posterior de HES (número + fecha de recepción, sin archivos) y registro de abonos/pagos parciales (solo admin) con cálculo de saldo.
- **Respaldos:** exportación diaria cifrada a Google Drive (2 TB) vía GitHub Actions + `rclone` + `age`.

## Capabilities and Constraints

- **Presupuesto:** US$0/mes (Cloudflare Pages Free, Supabase Free, GitHub Actions Free, Google Drive ya pagado).
- **Dominio:** `leontribujuda.cl` (`app.leontribujuda.cl`).
- **Reports:** numeración manual única desde talonario físico; valores netos en CLP (sin decimales, con puntos de miles); orden en EDP por fecha ascendente y desempate por N° de report.
- **EDP:** sin número propio (se identifica por obra + período); IVA 19 % agregado en el EDP (guardando tasa usada); snapshot inmutable en `edp_items` y versionado de PDF en `edp_pdf` (nunca sobrescribe históricos).
- **Cobranza:** plazo de pago corre desde el envío del EDP; plazo y ventana de aviso configurables por obra; pagos parciales y sobrepago permitidos (saldo gestionado fuera de la app).
- **Auditoría:** todo movimiento queda registrado en `audit_log` (quién, qué, cuándo, valores antes/después).
- **Firma:** configurable en ajustes.

## Brand Commitments

- **Nombre:** LTJ APP / León Tribu de Judá (`leontribujuda.cl`).
- **Identidad impresa (PDF EDP):** documento claro e imprimible (A4 vertical) con logo `assets/brand/logo-edp.png` (fuente `assets/brand/logo-leon-tribu-juda.svg`), verde `#074015` / `#385623`, dorado `#B78644` y tipografía Roboto.
- **Interfaz app:** tema oscuro M3 (distinto del documento imprimible).

## Evidence on Hand

- `docs/stack.md`: decisiones de arquitectura, restricciones y presupuesto $0/mes.
- `docs/especificacion-edp.md`: reglas de negocio y diseño aprobado del PDF EDP.
- `docs/mockups/edp-propuesta.pdf` y `docs/mockups/edp-propuesta.png`: prototipo visual aprobado del EDP.
- `docs/pwa.md`, `docs/backup.md`, `docs/e2e.md`, `docs/handoff.md`, `docs/analisis-pantallas-figma.md`.
- Pendiente de código fuente en el repositorio (proyecto en etapa inicial antes de scaffolding).

## Product Principles

1. **Integridad financiera y auditoría:** cada emisión congela su snapshot y todo cambio deja rastro verificable.
2. **Operación resiliente desde terreno:** borradores locales offline y flujos móviles directos (compartir PDF sin fricción).
3. **Costo cero sostenible:** arquitectura estática + servicios gratuitos sin servidores que mantener ni pagar.
4. **Claridad documental:** el PDF entregado al cliente refleja la marca con precisión y nunca expone pagos internos ni filas vacías.
