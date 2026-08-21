import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import GoogleSignInButton from '@/components/GoogleSignInButton';

const googleEnabled = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

const inputClass =
  'w-full bg-void border border-white/15 rounded-md px-4 py-3 font-inter text-sm text-ghost placeholder:text-smoke focus:outline-none focus:border-blood/60 transition-colors';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block font-inter text-xs uppercase tracking-[0.15em] text-mist mb-2">{label}</span>
      {children}
    </label>
  );
}

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const { login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/account';

  const handleGoogle = async (credential: string) => {
    try {
      await loginWithGoogle(credential);
      toast.success('Welcome to VAMPGEN');
      navigate(redirectTo);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(name, email, password);
      toast.success(mode === 'login' ? 'Welcome back' : 'Welcome to VAMPGEN');
      navigate(redirectTo);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="relative min-h-screen bg-void flex items-center justify-center px-6 pt-24 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <h1 className="font-cinzel text-4xl text-ghost">
            {mode === 'login' ? 'Welcome Back' : 'Join the Coven'}
          </h1>
          <div className="mt-3 mx-auto h-px w-16 bg-blood/50" />
          <p className="mt-4 font-inter text-sm text-mist">
            {mode === 'login' ? 'Sign in to your VAMPGEN account.' : 'Create an account to begin.'}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4 bg-crypt border border-white/5 rounded-lg p-8">
          {mode === 'register' && (
            <Field label="Name">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className={inputClass}
                placeholder="Your name"
                autoComplete="name"
              />
            </Field>
          )}
          <Field label="Email">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={inputClass}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === 'register' ? 8 : 1}
              className={inputClass}
              placeholder="••••••••"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </Field>
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-blood text-white rounded-full py-3 font-inter text-sm uppercase tracking-[0.15em] hover:bg-dark-blood hover:shadow-[0_0_25px_rgba(220,38,38,0.4)] transition-all duration-300 disabled:opacity-50"
          >
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {googleEnabled && (
          <>
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="font-inter text-xs uppercase tracking-[0.2em] text-smoke">or</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <GoogleSignInButton onCredential={handleGoogle} />
          </>
        )}

        <p className="mt-6 text-center font-inter text-sm text-mist">
          {mode === 'login' ? "No account yet?" : 'Already have an account?'}{' '}
          <button
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="text-ember hover:text-blood transition-colors underline underline-offset-4"
          >
            {mode === 'login' ? 'Create one' : 'Sign in'}
          </button>
        </p>
        <p className="mt-4 text-center">
          <Link to="/" className="font-inter text-xs text-smoke hover:text-mist transition-colors">
            ← Back to home
          </Link>
        </p>
      </motion.div>
    </section>
  );
}
