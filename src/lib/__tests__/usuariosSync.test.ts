import { describe, expect, it, vi, beforeEach } from 'vitest';

const invokeMock = vi.fn();

vi.mock('../supabase', () => ({
  supabase: {
    functions: {
      invoke: (...args: unknown[]) => invokeMock(...args),
    },
  },
}));

import { createAuthUsuarioInSupabase, ensureUuid } from '../supabaseData';

describe('createAuthUsuarioInSupabase', () => {
  beforeEach(() => {
    invokeMock.mockReset();
  });

  it('invoca la Edge Function admin-create-user y retorna el id creado', async () => {
    invokeMock.mockResolvedValue({
      data: { id: '11111111-2222-4333-8444-555555555555' },
      error: null,
    });

    const res = await createAuthUsuarioInSupabase({
      correo: 'cesar@leontribujuda.cl',
      password: 'password123',
      nombre: 'Cesar',
      apellido: 'Palma',
      rolCodigo: 'admin',
    });

    expect(invokeMock).toHaveBeenCalledWith('admin-create-user', {
      body: {
        correo: 'cesar@leontribujuda.cl',
        password: 'password123',
        nombre: 'Cesar',
        apellido: 'Palma',
        rolCodigo: 'admin',
      },
    });
    expect(res).toEqual({ id: '11111111-2222-4333-8444-555555555555' });
  });

  it('retorna el error de la Edge Function cuando falla', async () => {
    invokeMock.mockResolvedValue({
      data: { error: 'Solo administradores pueden crear usuarios' },
      error: null,
    });

    const res = await createAuthUsuarioInSupabase({
      correo: 'otro@leontribujuda.cl',
      password: 'password123',
      nombre: 'Otro',
      apellido: 'Usuario',
      rolCodigo: 'admin',
    });

    expect(res).toEqual({
      id: null,
      error: 'Solo administradores pueden crear usuarios',
    });
  });

  it('retorna el error de transporte si invoke falla', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: { message: 'FunctionsHttpError' },
    });

    const res = await createAuthUsuarioInSupabase({
      correo: 'test@leontribujuda.cl',
      password: 'password123',
      nombre: 'Test',
      apellido: 'User',
      rolCodigo: 'admin',
    });

    expect(res).toEqual({ id: null, error: 'FunctionsHttpError' });
  });
});

describe('ensureUuid', () => {
  it('mantiene un UUID válido sin modificarlo', () => {
    const valid = '11111111-2222-4333-8444-555555555555';
    expect(ensureUuid(valid)).toBe(valid);
  });

  it('genera un UUID válido cuando recibe un id temporal o undefined', () => {
    const generated = ensureUuid('local-123');
    expect(generated).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });
});
