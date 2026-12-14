# Capability Map: LTJ APP

| Module ID | Responsibility | Depends on |
|---|---|---|
| `auth-config` | Sesión (2 admins), firma configurable y preferencias (Modo Terreno) | — |
| `obras` | Catálogo de obras, constructoras, plazo de pago y ventana de aviso | `auth-config` |
| `reports` | Registro de reports (talonario físico), borrador offline (Dexie) y sync | `obras` |
| `edp-pdf` | Emisión mensual de EDP, snapshot `edp_items`, PDF A4 y versionado | `reports` |
| `cobranza` | Registro de HES (N° + fecha), abonos/pagos parciales y auditoría | `edp-pdf` |
| `dashboard` | Alertas de vencimiento, resumen de cobranza y acceso rápido (`FAB`) | `cobranza` |

**Build order:** `auth-config` → `obras` → `reports` → `edp-pdf` → `cobranza` → `dashboard`
