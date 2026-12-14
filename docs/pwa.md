# PWA móvil + desktop

> Un solo código responsive, instalable en Android y en PC. No es una app nativa ni requiere tiendas.
> Stack: Vite + React + `vite-plugin-pwa` (Workbox) + Supabase.

---

## 1. Objetivo

- **Móvil (Android, uso en terreno):** registrar reports rápido, ver alertas, borradores offline.
- **Desktop (administración):** cierre de mes, EDP, pagos parciales, auditoría y PDF.
- **Misma app, mismo deploy:** `app.leontribujuda.cl` en Cloudflare Pages.
- **Instalable** desde el navegador en ambos dispositivos, con ventana propia (`standalone`).

---

## 2. Manifest

```json
{
  "id": "/",
  "name": "LTJ APP — León Tribu Judá",
  "short_name": "LTJ APP",
  "description": "Gestión de transporte, reports y estados de pago",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#0B0F14",
  "theme_color": "#0B0F14",
  "lang": "es-CL",
  "orientation": "any",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "shortcuts": [
    { "name": "Nuevo Report", "url": "/reports/nuevo" },
    { "name": "Estados de Pago", "url": "/pagos" }
  ]
}
```

- Iconos: 192, 512 y maskable 512; `apple-touch-icon` 180 para iOS.
- `theme_color` y `background_color` alineados al tema oscuro `#0B0F14`.

---

## 3. Service worker

Configuración con `vite-plugin-pwa`:

- `registerType: 'prompt'`: mostrar "Nueva versión disponible" y actualizar solo cuando el usuario acepte.
- **Precache:** todo lo que matchea `globPatterns` (`js`, `css`, `html`, iconos, `svg`, `woff2`, `ttf`), incluidos los chunks lazy y el PDF.
- **Navegación:** `navigateFallback: '/index.html'`; no hay una página offline separada, se sirve el shell cacheado.
- **Supabase Auth/REST/Storage: `NetworkOnly`.** No cachear tokens ni respuestas sensibles en el service worker.
- **No cachear** `POST/PATCH/DELETE`.
- La capa offline de datos vive en **IndexedDB (Dexie + TanStack Query)**, no en el service worker.
- `devOptions.enabled=false`: el service worker **no** se registra en `npm run dev`; para probar PWA usar `build` + `preview`.

---

## 4. Responsive

| Breakpoint | Layout |
|---|---|
| `< 768 px` | Bottom nav, cards, formularios a una columna, touch targets ≥ 48 px |
| `768–1023 px` | Bottom nav o rail compacto; cards; tablas con scroll horizontal |
| `≥ 1024 px` | Sidebar 240 px, contenido hasta 1200 px, tablas y dashboard en dos columnas |

- Respetar `env(safe-area-inset-*)` en móvil.
- Desktop: hover, atajos de teclado y tablas densas.
- Móvil: nada depende de hover; botones y campos de 48 px mínimo.

---

## 5. Instalación

- **Android Chrome:** `beforeinstallprompt` → botón "Instalar app"; fallback con instrucciones del menú.
- **Desktop Chrome/Edge:** icono de instalar en la barra de direcciones; botón propio en la app.
- **iOS Safari:** "Agregar a pantalla de inicio"; no hay `beforeinstallprompt` y las notificaciones push son limitadas.
- Implementación actual: `InstallAppButton` en el login usa `navigator.install()` si existe y, si no, `beforeinstallprompt`; se oculta si el navegador no ofrece instalación.
- Detectar modo instalado con `matchMedia('(display-mode: standalone)')`.

---

## 6. Offline

- Borradores de formularios en IndexedDB con debounce.
- Cola `outbox` con `client_id` UUID e idempotencia.
- Sincronización al evento `online`, al volver a foco y con reintento manual.
- Banner "Sin conexión" y "datos sin actualizar".
- La sesión de Auth no bloquea el borrador; al reconectar se refresca el token antes de sincronizar.

Detalle en `docs/stack.md` §7.

---

## 7. Pruebas

- **Lighthouse:** PWA instalable, manifest e iconos válidos.
- **Playwright:** 390 × 844 (móvil) y 1440 × 900 (desktop); flujo de instalación y offline.
- **Manual Android:** instalar, modo avión, crear borrador, reconectar, verificar sincronización.
- **Manual desktop:** instalar en Chrome/Edge, abrir en ventana propia, generar un PDF.
- Verificar que el service worker **no** cachee llamadas a Supabase.
- Probar actualización de versión: el prompt aparece y no rompe la sesión.

### 7.1 Probar en teléfono sin ADB (túnel HTTPS)

El service worker necesita HTTPS o `localhost`. Para probar desde el teléfono sin ADB:

```powershell
cd "C:\LTJ APP"
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173
```

En otra terminal:

```powershell
& "$env:TEMP\cloudflared.exe" tunnel --url http://127.0.0.1:4173
```

Abrir en el teléfono la URL `https://...trycloudflare.com` que imprime `cloudflared`.

- `vite.config.ts` debe incluir `preview.allowedHosts: ['.trycloudflare.com']`; sin eso Vite responde **403 “Blocked request”**.
- La URL es temporal y pública mientras el túnel esté abierto; cerrarla al terminar.
- La PWA instalada queda atada a ese origen; para uso real hace falta el deploy con URL fija.
- Si el preview se reinicia, el túnel sigue apuntando a `127.0.0.1:4173`; no hay que reiniciar `cloudflared`.

### 7.2 Android con ADB (sin exponer nada)

```powershell
adb reverse tcp:4173 tcp:4173
```

Abrir `http://localhost:4173` en Chrome. `localhost` es contexto seguro, así que el service worker y la instalación funcionan sin túnel.

### 7.3 Prueba offline

1. Abrir la URL online.
2. Entrar a **Nuevo Report** una vez para que se persistan los catálogos.
3. Esperar el aviso **“App lista sin conexión”**.
4. Activar modo avión y abrir la app instalada.
5. Verificar borrador, outbox y posterior sync al reconectar.

---

## 8. Límites conocidos

- iOS: instalación manual y push limitado; el MVP apunta a Android + desktop.
- El navegador puede desalojar IndexedDB bajo presión de almacenamiento; opcional `navigator.storage.persist()`.
- HTTPS es obligatorio para service worker e instalación (Cloudflare lo entrega).
- No se cachean datos sensibles de Supabase en el service worker.
- El túnel `trycloudflare.com` es solo para pruebas; no es un deploy y la URL cambia.
- La sesión tiene access token de 120 s y cierre por inactividad a los 15 min; para probar offline, hacerlo dentro de esa ventana.
