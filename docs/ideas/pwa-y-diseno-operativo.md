# PWA y Diseño Operativo · LTJ APP

## Problem Statement

¿Cómo lograr que una PWA con estética M3 oscura sea más rápida, legible bajo sol en terreno y confiable que anotar en papel o WhatsApp, manteniendo costo $0/mes y cero fricción para 2 administradores?

## Recommended Direction

1. **Dashboard primero + FAB para el pulgar:** La app abre en el Dashboard de Cobranza (alertas de vencimiento arriba, lectura rápida), mientras que la acción de `+ Nuevo Report` vive fija en el tercio inferior (botón flotante alcanzable con una mano).
2. **Tema oscuro M3 + Modo Terreno:** Oscuro M3 de alto contraste como base para oficina/noche, con un conmutador rápido a **Modo Terreno** (alto contraste claro) para legibilidad bajo sol directo.
3. **Ergonomía de una mano:** Lectura y alertas en la zona superior; acciones primarias (nuevo report, registrar HES, abono) en el tercio inferior.
4. **Cero pérdida de datos (auto-guardado):** Borradores guardados tecla a tecla en almacenamiento local (Dexie) sin botón "Guardar borrador", con indicador discreto de sincronización.
5. **PWA liviana y predecible:** Service worker mínimo (solo app shell) + Dexie para datos offline, evitando caché agresivo de API que cause versiones desactualizadas en iOS/Android.

## Key Assumptions

- El usuario en terreno usará la app con una mano mientras sostiene el talonario físico o revisa la obra.
- El tema oscuro puro pierde legibilidad bajo luz solar directa; un conmutador rápido a Modo Terreno resuelve esto sin sacrificar la identidad M3.
- Mantener el Dashboard como pantalla inicial no frena la carga de reports si el botón flotante `+ Nuevo Report` está siempre a un toque.

## MVP Scope

- Tema oscuro M3 con `Roboto` y `tabular-nums` + conmutador rápido **Modo Terreno** (claro alto contraste).
- Dashboard de Cobranza con alertas de vencimiento arriba y acciones en el tercio inferior.
- Botón flotante (`+ Nuevo Report`) fijo en zona del pulgar.
- Base de tokens preparada para auto-guardado offline e indicador de estado de red.

## Not Doing (Descartado)

- Abrir la app directamente en el formulario de Nuevo Report (se mantiene el Dashboard como inicio).
- Botones o flujos dedicados de copiado/envío rápido a WhatsApp desde el flujo de reports.
- Caché agresivo de respuestas de API en el Service Worker.
