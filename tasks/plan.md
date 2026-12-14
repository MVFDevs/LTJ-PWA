# Plan de Implementación · LTJ APP

## Objetivo
Construir la PWA operativa de cobranza y reports de LTJ (`leontribujuda.cl`) mediante cortes verticales verificables, priorizando la experiencia móvil en terreno (tema oscuro M3 + Modo Terreno, ergonomía de una mano, auto-guardado offline) y manteniendo costo US$0/mes.

## Grafo de dependencias
1. **Shell + Tokens M3 / Modo Terreno** (base visual)
2. **Dashboard de Cobranza (datos mock)** → valida jerarquía, alertas y FAB antes de conectar backend
3. **Obras** → define plazos y ventanas de aviso
4. **Reports + Dexie offline** → depende de Obras
5. **EDP + PDF A4** → depende de Reports
6. **Cobranza (HES + Pagos parciales + Auditoría)** → depende de EDP
7. **Auth Supabase + Sync real** → conecta todo a producción

## Riesgos conocidos
- Pausa de Supabase Free tras ~7 días sin uso (mitigado por cron diario de backup).
- Limpieza de IndexedDB en iOS Safari si la PWA no está instalada en pantalla de inicio.
- Compatibilidad de `@react-pdf/renderer` con React 19 / Vite 8 (cargar vía `import()` dinámico).
