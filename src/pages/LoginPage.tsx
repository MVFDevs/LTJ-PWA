import { useState, type FormEvent } from 'react';
import { DownloadSimple, SignIn } from '@phosphor-icons/react';
import { supabase } from '../lib/supabase';

interface LoginPageProps {
  onLoginSuccess: (user: { id?: string; email: string; nombre?: string }) => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

export function LoginPage({
  onLoginSuccess,
  canInstallPwa,
  onInstallPwa,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setLoading(true);
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        setError(authError.message);
        return;
      }
      const metaNombre =
        typeof data.user?.user_metadata?.nombre === 'string'
          ? data.user.user_metadata.nombre
          : undefined;
      onLoginSuccess({
        id: data.user?.id,
        email: data.user?.email ?? email.trim(),
        nombre: metaNombre,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] px-4 py-8">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-6 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <img
            src="/lion-mark.svg"
            alt="Logo León Tribu de Judá"
            className="h-16 w-16 object-contain"
          />
          <h1 className="mt-3 text-xl font-bold tracking-tight text-[var(--on-surface)]">
            León Tribu Juda
          </h1>
          <p className="mt-0.5 text-xs text-[var(--on-surface-variant)]">
            Servicio de Transportes
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[var(--danger-container)] px-3 py-2 text-xs font-medium text-[var(--danger)]"
            >
              {error}
            </p>
          )}

          <label className="block space-y-1 text-xs font-medium text-[var(--on-surface-variant)]">
            <span>Correo electrónico</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@leontribujuda.cl"
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)]"
            />
          </label>

          <label className="block space-y-1 text-xs font-medium text-[var(--on-surface-variant)]">
            <span>Contraseña</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)]"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-bold text-[var(--on-primary)] hover:opacity-90 disabled:opacity-50"
          >
            <SignIn size={18} weight="bold" />
            {loading ? 'Ingresando...' : 'Ingresar a LTJ APP'}
          </button>
        </form>

        {canInstallPwa && (
          <div className="border-t border-[var(--outline-variant)] pt-4">
            <button
              type="button"
              onClick={onInstallPwa}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-4 py-2 text-xs font-bold text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
            >
              <DownloadSimple size={16} weight="bold" />
              Instalar aplicación (PWA)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
