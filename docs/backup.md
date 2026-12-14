# Respaldo diario · Supabase → Google Drive

> Objetivo: RPO ≤ 24 h y RTO < 1 h sin pagar Supabase Pro.
> El plan de Google Drive (2 TB) ya está pagado; el costo incremental es US$0.
>
> **Estado (07/12/2026):** workflow y scripts implementados. Falta configurar los secretos, ejecutar la primera copia y probar una restauración.

---

## 1. Qué se respalda

| Elemento | Método | Nota |
|---|---|---|
| Esquema y datos de negocio | `supabase db dump` o `pg_dump` vía session pooler | Incluye `audit_log` |
| Tablas en JSON | `scripts/export-json.mjs` con `service_role` | Legible y fácil de restaurar por tabla |
| PDFs emitidos | Descarga del bucket `edp/` | También se pueden regenerar desde `edp_items`, pero se respalda el original |
| Manifest | `manifest.json` | Fecha, conteos, tamaños, SHA-256 y versión de la app |
| Usuarios de Auth | Manual (son 2) o dump del esquema `auth` | Se recrean si es necesario |

No se respaldan logs de Supabase Auth ni configuración del proyecto; se documentan aparte.

---

## 2. Cifrado

- El paquete se cifra con **`age`** antes de subirlo:
  ```bash
  tar -czf backup.tar.gz backup/
  age -r "$AGE_PUBLIC_KEY" -o backup.tar.gz.age backup.tar.gz
  ```
- La **clave privada** de `age` queda en el gestor de contraseñas del usuario, nunca en el repo ni en GitHub.
- La clave pública puede estar en el repo o en un secreto.
- Alternativa: `gpg --symmetric --cipher-algo AES256` con passphrase en el gestor de contraseñas.

---

## 3. Flujo diario (GitHub Actions)

Programado a las **03:00 America/Santiago** (06:00 UTC, ajustar por horario de verano).

1. Checkout del repo.
2. Instalar Supabase CLI (`supabase/setup-cli`) y `rclone`, `age`.
3. `supabase db dump --db-url "$SUPABASE_DB_URL" -f backup/backup.sql`.
4. Script `scripts/export-json.mjs`: exporta las tablas de negocio a JSON.
5. Script `scripts/export-storage.mjs`: descarga el bucket `edp/`.
6. Generar `manifest.json` con conteos, tamaños y SHA-256.
7. `tar` + `age`.
8. `rclone copy` a `gdrive:LTJ-APP/backups/daily/YYYY-MM-DD/`.
9. Limpieza de retención.
10. Si algo falla, el workflow falla y GitHub notifica por correo.

Consumo estimado: **3–5 minutos diarios** (~150 min/mes), dentro de los 2.000 min gratis.

### Implementación en el repo

- `.github/workflows/backup.yml` — cron `0 6 * * *` (06:00 UTC; 03:00 en Chile con horario de verano) y ejecución manual `workflow_dispatch`.
- `scripts/export-json.mjs` — tablas de negocio a `backup/json/`, con paginación de 1000.
- `scripts/export-storage.mjs` — descarga recursiva del bucket `edp/` a `backup/storage/`.
- `scripts/backup-manifest.mjs` — conteos, tamaños y SHA-256 de cada archivo.
- El paquete se cifra con `age`; el `backup.tar.gz` sin cifrar se borra en el runner.
- `backup/`, `backup.tar.gz` y `backup.tar.gz.age` están en `.gitignore`.

### Primera puesta en marcha

1. Generar el par de claves: `age-keygen -o age.txt`. Guardar la clave privada en el gestor de contraseñas y copiar la pública a `AGE_PUBLIC_KEY`.
2. Configurar `rclone` con el remote `gdrive` y copiar `rclone.conf` completo a `RCLONE_CONFIG`.
3. Crear los 5 secretos en GitHub Actions (tabla de la sección 4). Mientras falten, el run programado falla en el paso **Verificar secretos**; configurarlos o desactivar el workflow hasta terminar.
4. Ejecutar el workflow con **Run workflow**.
5. Verificar que aparezca `gdrive:LTJ-APP/backups/daily/YYYY-MM-DD/backup.tar.gz.age`.
6. Descargar el archivo, descifrarlo con la clave privada y revisar `manifest.json`.
7. Programar la prueba de restauración de la sección 6.

---

## 4. Secretos de GitHub

| Secreto | Contenido |
|---|---|
| `SUPABASE_DB_URL` | Connection string del **session pooler** (IPv4), no la conexión directa IPv6 |
| `SUPABASE_URL` | `https://<proyecto>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo para el job de backup; nunca en el cliente |
| `RCLONE_CONFIG` | Contenido de `rclone.conf` con el token de Google Drive |
| `AGE_PUBLIC_KEY` | Clave pública de cifrado |

La clave privada de `age` **no va en GitHub**: se guarda en el gestor de contraseñas y se usa solo para restaurar.

### Configurar rclone (una vez)

1. En el PC: `rclone config` → nuevo remote `gdrive` → Google Drive.
2. Autorizar con la cuenta dueña de los 2 TB.
3. Verificar: `rclone lsd gdrive:`.
4. Copiar el contenido de `rclone.conf` al secreto `RCLONE_CONFIG`.

Usar el client ID propio de rclone evita el problema de refresh tokens que expiran en apps OAuth en modo “testing”. Si se crea un client ID propio, publicar la app o usar una cuenta de servicio con una carpeta compartida.

---

## 5. Retención

- **90 copias diarias**.
- **12 copias mensuales** (día 1 de cada mes).
- El workflow borra `daily/` con `rclone delete --min-age 90d` y `monthly/` con `--min-age 365d`.
- El espacio usado será < 1 GB, muy por debajo de los 2 TB.

---

## 6. Restauración (trimestral)

1. Crear un proyecto Supabase de prueba (o usar Supabase local).
2. Restaurar `backup.sql` con `psql`. Si el dump quedó solo con el esquema, importar los JSON de `backup/json/` como fuente de datos.
3. Recrear los usuarios de Auth (son 2) y subir los PDFs al bucket `edp/`. Si los creas manualmente, conserva los mismos UUID; si cambian, ajusta `profiles.id` y las FKs `created_by` de reports/EDP.
4. Verificar:
   - Conteo de `reports`, `edp`, `edp_pagos`, `audit_log`.
   - Que los totales de un EDP conocido coincidan.
   - Que el SHA-256 de un PDF coincida con `edp_pdf.sha256`.
5. Registrar la prueba en `docs/backup.md` o en un issue.

Un backup que no se ha restaurado no se considera válido.

---

## 7. Seguridad

- 2FA en la cuenta de Google.
- El token de rclone se guarda solo en GitHub Secrets; rotarlo si se filtra.
- El backup va cifrado; no subir claves privadas al repo.
- El job usa `service_role` solo para exportar; no se expone en la app.
- Revisar los permisos del bucket `edp/`: privado, acceso por signed URL.

---

## 8. Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Supabase Pro (US$25/mes) | Se puede pagar más adelante; el backup a Drive cubre el MVP |
| Backup manual desde el dashboard | Depende de que alguien se acuerde; no es diario ni verificable |
| Google Drive Desktop + carpeta local | Requiere un PC encendido; GitHub Actions es más confiable |
| Servicio de backup externo | Costo adicional innecesario con Drive ya pagado |
