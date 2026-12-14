# Especificación · PDF Estado de Pago (EDP)

> Basado en el EDP original #21 de Obra Los Militares, emitido el 30/11/2026 a Constructora EBCO.
> Archivo original: `assets/ejemplos/EDP-21-Los-Militares-2026-11.pdf`.
> Propuesta visual: `docs/mockups/edp-propuesta.pdf` (y `.png`).
> **Estado:** implementado con `@react-pdf/renderer`; generación, Storage, descarga, HES y pagos parciales probados end-to-end.

---

## 1. Formato

- **A4 vertical** (210 × 297 mm / 595 × 842 pt), márgenes de 40 pt (~14 mm).
- **Paginación automática:** se imprimen solo las filas con datos. Máximo 15 filas por página; si hay más reports, se agrega otra página con la cabecera repetida y la numeración continúa.
  > **Implementación actual:** usa 12 filas por página para reservar espacio a totales y firma en la última página. 15 sigue siendo el máximo teórico con filas de una línea.
- Documento **claro e imprimible**: no usa el tema oscuro de la app.
- **Sin número de EDP.** El documento se identifica por **obra + período** (`Estado de Pago · Noviembre 2026`). El antiguo `#21` era solo un contador histórico y no aporta información.
- Nombre del archivo: `EDP-<obra>-<periodo>.pdf` (ej. `EDP-Los-Militares-2026-11.pdf`).

---

## 2. Diseño aprobado

El diseño aprobado está en `docs/mockups/edp-propuesta.pdf` y `docs/mockups/edp-propuesta.png`. Reemplaza el layout angosto del Excel por un documento A4 vertical completo:

1. **Cabecera:** logo de marca (82 × 82 pt), título `ESTADO DE PAGO` en verde, período como subtítulo y bajada de marca. Línea dorada de separación.
2. **Datos:** dos columnas con `SEÑORES` (constructora), `OBRA`, `FECHA DE EMISIÓN` y `REPORTS DEL PERÍODO`.
3. **Tabla:** cabecera verde, filas alternadas, 6 columnas (`Item`, `Fecha`, `N° de report`, `Desde`, `Hasta`, `Valor Neto`) y **solo las filas con datos** (máximo 15 por página); sin filas vacías.
4. **Totales:** tarjeta a la derecha con `TOTAL NETO`, `IVA 19%` y una barra verde para `TOTAL`.
5. **Firma:** nombre del emisor (configurable en ajustes) y razón de la empresa.
6. **Pie:** `Documento generado por LTJ APP · <usuario> · dd/mm/aaaa HH:mm · Página X de Y`.

El mockup fue generado con `pdfkit` solo como prototipo visual; la implementación productiva usa `@react-pdf/renderer` con el mismo layout. El objetivo es que el documento se vea profesional y consistente con la marca, no que replique el Excel.

---

## 3. Reglas de contenido

- **Items:** reports del mes seleccionado, no anulados y aún no incluidos en otro EDP.
- **Orden:** por fecha ascendente; en caso de empate, por `N° de report`.
- **Valor Neto por fila:** monto neto del report. El EDP agrega el IVA, no lo incluye en cada fila.
- **TOTAL NETO** = suma de los valores netos.
- **IVA** = 19 % del neto (guardar el porcentaje usado en el EDP por si cambia la tasa).
- **TOTAL** = neto + IVA.
- **CLP** con puntos de miles, sin decimales (`$916.300`).
- **Filas dinámicas:** solo se imprimen los reports del período; no se rellenan filas vacías. Si superan 15, se agrega otra página con la cabecera repetida y la numeración continúa.
- **Altura variable:** si un `Desde`/`Hasta` largo necesita dos líneas, la fila crece y se pagina por altura real; 15 es el máximo con filas de una línea.
- **Totales** solo en la última página.
- **El PDF no muestra pagos parciales ni saldos.** Es el documento emitido al cliente; los pagos se gestionan en la app. El sobrepago se permite y el saldo se negocia fuera de la app.
- **Snapshot:** el PDF se genera desde `edp_items`, no desde los reports vivos. Cada emisión crea una fila en `edp_pdf` (versión, ruta, SHA-256, usuario y fecha); el PDF histórico no se sobrescribe. Si se corrige un report después de emitir, se reemite el EDP y se sube una nueva versión; los cambios de items quedan registrados en `audit_log`.

---

## 4. Diseño

### Colores

| Elemento | Hex |
|---|---|
| Verde de marca (logo y títulos) | `#074015` |
| Verde de cabecera de tabla y barra de total | `#385623` |
| Dorado de acento (línea) | `#B78644` |
| Texto principal | `#17211B` |
| Texto secundario / labels | `#68776D` |
| Bordes | `#DCE5D9` |
| Fondo de filas alternadas | `#F5F8F3` |
| Texto sobre verde | `#FFFFFF` |

El verde es del **documento**, no de la interfaz. La app mantiene su tema oscuro M3; el PDF usa la identidad impresa de la marca.

### Tipografía

- **Roboto** (coherente con `DESIGN.md`; licencia Apache 2.0, incluir `assets/fonts/LICENSE-Roboto.txt`).
- Título: 21 pt bold. Subtítulo: 10 pt. Labels: 7,2 pt bold con tracking. Cuerpo de tabla: 8,6 pt. Totales: 9–11 pt.
- Incluir `Roboto-Regular.ttf`, `Roboto-Medium.ttf` y `Roboto-Bold.ttf` en `public/fonts/` (servidos en `/fonts/`) para el PDF; no cargar fuentes desde Google en runtime.
- Los mínimos de 12 px de `DESIGN.md` aplican a pantalla, no a impresión.

### Logo

- Fuente: `assets/brand/logo-leon-tribu-juda.svg` (fondo verde `#074015`, león y texto dorados).
- Para el PDF se usa `assets/brand/logo-edp.png` (900 × 900), generado desde el SVG. `@react-pdf/renderer` soporta SVG de forma parcial; el PNG asegura fidelidad.

### Tabla

| Columna | Ancho | Alineación |
|---|---|---|
| Item | 30 pt | Centro |
| Fecha | 64 pt | Centro |
| N° de report | 60 pt | Centro |
| Desde | 135 pt | Izquierda |
| Hasta | 135 pt | Izquierda |
| Valor Neto | 91 pt | Derecha |

- Cabecera `#385623` con texto blanco en mayúsculas.
- Filas de 24,5 pt; alternancia `#F5F8F3` / blanco; borde inferior `#DCE5D9`.
- Filas 12–15 vacías se muestran solo con el número, en gris claro.

### Pie y trazabilidad

- El pie incluye **usuario**, fecha/hora de generación y número de página.
- La versión del documento, el usuario y el SHA-256 se guardan en `edp_pdf` y en `audit_log`. El PDF no necesita exponer el hash.

---

## 5. Ciclo de vida, HES y pagos

```
Borrador → Emitido → Enviado → HES recibida → Pagos parciales → Pagado
             │           │            │              │
          PDF +       fecha_envio   hes_fecha     edp_pagos
          snapshot
```

- **EDP primero:** se emite y envía el último día del mes con los viajes de ese mes.
- **HES después:** es la aprobación del cliente. No requiere archivo, pero sí **número de HES y fecha de recepción** (`hes_numero` y `hes_fecha` obligatorios al registrarla).
- **El plazo de pago corre desde `fecha_envio`**, no desde la HES. La HES se registra para medir cuánto tarda el cliente en aprobar.
- **Pagos parciales:** el cliente puede pagar menos del total y completar días después. Cada pago se registra con monto, fecha, nota y usuario en `edp_pagos`.
- **Saldo:** `saldo_clp = total_clp - suma(edp_pagos.monto_clp)`. El EDP queda `Pagado` cuando el saldo es 0 (o negativo). Se permite sobrepago; un saldo negativo se muestra como saldo a favor. Si queda saldo pendiente, se gestiona fuera de la app.
- **Solo un `admin`** puede registrar pagos.
- **Firma configurable:** el nombre del emisor se define en ajustes; por defecto César Palma Alvarez.

### Relojes y estados

| Métrica | Cálculo |
|---|---|
| Días EDP → HES | `hes_fecha - fecha_envio` (o hoy si falta) |
| Días desde envío | `hoy - fecha_envio` |
| Vencimiento | `fecha_envio + plazo_pago_dias` de la obra |
| Días desde HES | `hoy - hes_fecha` (si existe) |
| Pagado | `suma(edp_pagos.monto_clp)` |
| Saldo | `total_clp - pagado` |

Estados derivados (no columnas editables):

| Condición | `estado_plazo` | `estado_cobro` |
|---|---|---|
| Sin `fecha_envio` | `Sin enviar` | `Sin pago` |
| Saldo ≤ 0 | `Pagado` | `Pagado` |
| Hoy > vencimiento | `Vencido` | `Sin pago` / `Parcial` |
| Faltan ≤ `dias_aviso_vencimiento` | `Por vencer` | `Sin pago` / `Parcial` |
| Resto | `Al día` | `Sin pago` / `Parcial` |

Ejemplo: EDP enviado el 30/11/2026, plazo 30 días (vence 30/12/2026). Si el 15/12/2026 el cliente paga $500.000 de $916.300, el EDP queda **Al día · Parcial**, con saldo $416.300. Si al 31/12/2026 no llega el resto, pasa a **Vencido · Parcial**. La fecha de HES se muestra aparte (`HES recibida el 12/12`, 12 días después del envío).

La UI debe mostrar **dos dimensiones**: plazo y cobro. No se debe ocultar un pago parcial detrás de un estado único.

---

## 6. Datos del ejemplo

| Campo | Valor |
|---|---|
| N° EDP original | 21 (contador histórico; no se usa en la app) |
| Constructora | Constructora EBCO |
| Obra | Los Militares |
| Período | Noviembre 2026 |
| Fecha de emisión | 30/11/2026 |
| Reports | 11 |
| Valor neto unitario | $70.000 |
| TOTAL NETO | $770.000 |
| IVA (19 %) | $146.300 |
| TOTAL | $916.300 |
| Emisor | César Palma Alvarez |

Observaciones:

- El pie `_x000D_#626469 General` del PDF original es un artefacto de Excel (color + formato de celda). **No se reproduce.**
- El documento original usa 15 filas fijas (11 con datos y 4 vacías); la app imprime solo las filas con datos.
- No incluye RUT, dirección ni datos de contacto. No inventarlos; si se agregan, confirmar con el negocio.
- El monto del report es **neto**; el IVA se agrega en el EDP.

---

## 7. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Formato | A4 vertical (aprobado) |
| Filas | Solo las necesarias; máximo 15 por página; paginación automática |
| Orden | Por fecha ascendente; empate por N° de report |
| N° EDP | Sin número; obra + período |
| Plazo | Desde `fecha_envio`; la HES no detiene el reloj |
| HES | Número + fecha de recepción obligatorios |
| Pagos | Parciales; sobrepago permitido; saldo se gestiona fuera de la app |
| Firma | Configurable en ajustes |
| PDF | No muestra pagos ni saldos |

Pendiente: ¿se necesita un segundo PDF de "estado de cuenta" con pagos y saldo, o basta la vista en la app?
