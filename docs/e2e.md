# Tests E2E · Playwright

> Estado (07/12/2026): suite creada y cargando; el test de humo del login pasa. Los tests
> autenticados **no se ejecutaron contra Supabase en esta sesión**: requieren credenciales en
> `.env.e2e`.

## Qué cubre

| Archivo | Flujo |
|---|---|
| `e2e/login.spec.ts` | Formulario de acceso, login válido, clave incorrecta y logout |
| `e2e/report.spec.ts` | Crear, editar y anular report; borrador local al recargar |
| `e2e/offline.spec.ts` | Encolar sin conexión y sincronizar al reconectar |
| `e2e/edp.spec.ts` | EDP + PDF, HES y pago parcial (destructivo, condicionado a `E2E_EDP`) |

## Preparación (una vez)

```powershell
npm.cmd install
npx.cmd playwright install chromium
```

Crear `.env.e2e` en la raíz (ignorado por Git; no commitear):

```text
E2E_EMAIL=martin@example.com
E2E_PASSWORD=<contraseña de prueba>
# E2E_EDP=1  # solo contra un proyecto u obra de prueba
```

## Ejecutar

```powershell
npm.cmd run test:e2e
npx.cmd playwright test e2e/report.spec.ts
npx.cmd playwright test --headed
```

Playwright levanta `vite dev` en `127.0.0.1:5173` (reusa uno existente). Traces y capturas
quedan en `test-results/` y `playwright-report/` (ignorados por Git).

## Datos y advertencias

- Los tests corren contra **la base real** de Supabase, no contra un mock ni un proyecto local.
- `report.spec.ts` y `offline.spec.ts` crean reports reales con N° en el rango `900000+`; el
  test de CRUD los deja **anulados**. No se borran: `audit_log` conserva el historial.
- `edp.spec.ts` crea un EDP permanente, bloquea sus reports y sube un PDF a Storage. Solo corre
  con `E2E_EDP=1`; el cliente no puede borrar EDP.
- Sin `E2E_EMAIL`/`E2E_PASSWORD` los tests autenticados se saltan (el de humo sí corre).
- `retries: 0`: un reintento volvería a crear datos duplicados.
- CI no ejecuta E2E: no hay credenciales en GitHub y no conviene escribir en la base de
  producción desde cada push.
