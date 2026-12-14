import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const envRaw = readFileSync('.env.local', 'utf8');
const env = Object.fromEntries(
  envRaw
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => {
      const idx = l.indexOf('=');
      return [l.slice(0, idx).trim(), l.slice(idx + 1).trim()];
    }),
);

const url = env.VITE_SUPABASE_URL;
const anonKey = env.VITE_SUPABASE_ANON_KEY;
if (!url || !anonKey) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env.local');
}

const adminClient = createClient(url, anonKey, { auth: { persistSession: false } });
const fakeEmail = `test-e2e-${Date.now()}@example.com`;
const fakePass = 'TestPass123!';

console.log('1. Iniciando sesión como admin (martin@example.com)...');
const { error: loginErr } = await adminClient.auth.signInWithPassword({
  email: 'martin@example.com',
  password: '159753',
});
if (loginErr) throw new Error(`Login admin falló: ${loginErr.message}`);

console.log(`2. Creando usuario falso (${fakeEmail}) vía Edge Function admin-create-user...`);
const { data: fnData, error: fnErr } = await adminClient.functions.invoke('admin-create-user', {
  body: {
    correo: fakeEmail,
    password: fakePass,
    nombre: 'Usuario',
    apellido: 'Prueba',
    rolCodigo: 'admin',
  },
});

if (fnErr) {
  let detail = fnErr.message;
  try {
    const body = await fnErr.context?.json();
    if (body?.error) detail = body.error;
  } catch {
    // ignore
  }
  throw new Error(`admin-create-user falló: ${detail}`);
}
if (!fnData?.id) throw new Error(`Respuesta inesperada: ${JSON.stringify(fnData)}`);
console.log(`   Usuario creado con ID: ${fnData.id}`);

console.log('3. Probando login con el usuario recién creado...');
const userClient = createClient(url, anonKey, { auth: { persistSession: false } });
const { data: userLogin, error: userLoginErr } = await userClient.auth.signInWithPassword({
  email: fakeEmail,
  password: fakePass,
});
if (userLoginErr || !userLogin.user) {
  throw new Error(`Login del usuario nuevo falló: ${userLoginErr?.message}`);
}
console.log(`   Login exitoso como ${userLogin.user.email} (${userLogin.user.user_metadata?.nombre})`);
console.log('TEST E2E COMPLETADO OK');
