
'use client';

import { useState, type FormEvent } from 'react';

interface LoginFormProps {
  email: string;
  password: string;
  busy: boolean;
  onEmailChange: (email: string) => void;
  onPasswordChange: (password: string) => void;
  onSubmit: (event: FormEvent) => void;
  onSignup: (name: string, event: FormEvent) => void;
}

export default function LoginForm({
  email,
  password,
  busy,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onSignup,
}: LoginFormProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');

    if (mode === 'signup') {
      if (password.length < 8) {
        setFormError('Password must be at least 8 characters.');
        return;
      }

      if (password !== confirmPassword) {
        setFormError('Passwords do not match.');
        return;
      }

      if (!name.trim()) {
        setFormError('Please enter your name.');
        return;
      }

      onSignup(name.trim(), event);
      return;
    }

    onSubmit(event);
  }

  return (
    <section
      id="login-section"
      className="mx-auto mt-7 max-w-lg rounded-2xl border border-white/10 bg-[#101827] p-6"
    >
      <p className="text-xs font-bold tracking-widest text-emerald-400">
        JOIN THE ACTION
      </p>

      <h3 className="mt-1 text-xl font-extrabold">
        {mode === 'login' ? 'Login to Krikbuzz' : 'Create your account'}
      </h3>

      <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-[#080d19] p-1">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setFormError('');
          }}
          className={`rounded-lg py-2 text-sm font-bold ${
            mode === 'login'
              ? 'bg-emerald-400 text-slate-950'
              : 'text-slate-400'
          }`}
        >
          Login
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('signup');
            setFormError('');
          }}
          className={`rounded-lg py-2 text-sm font-bold ${
            mode === 'signup'
              ? 'bg-emerald-400 text-slate-950'
              : 'text-slate-400'
          }`}
        >
          Create Account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        {mode === 'signup' && (
          <input
            type="text"
            required
            maxLength={100}
            value={name}
            onChange={event => setName(event.target.value)}
            placeholder="Full name"
            className="w-full rounded-xl border border-white/10 bg-[#080d19] px-4 py-3 text-sm outline-none focus:border-emerald-400/60"
          />
        )}

        <input
          type="email"
          required
          value={email}
          onChange={event => onEmailChange(event.target.value)}
          placeholder="Email address"
          className="w-full rounded-xl border border-white/10 bg-[#080d19] px-4 py-3 text-sm outline-none focus:border-emerald-400/60"
        />

        <input
          type="password"
          required
          minLength={mode === 'signup' ? 8 : undefined}
          value={password}
          onChange={event => onPasswordChange(event.target.value)}
          placeholder="Password"
          className="w-full rounded-xl border border-white/10 bg-[#080d19] px-4 py-3 text-sm outline-none focus:border-emerald-400/60"
        />

        {mode === 'signup' && (
          <input
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={event => setConfirmPassword(event.target.value)}
            placeholder="Confirm password"
            className="w-full rounded-xl border border-white/10 bg-[#080d19] px-4 py-3 text-sm outline-none focus:border-emerald-400/60"
          />
        )}

        {formError && (
          <p className="text-xs text-red-400">{formError}</p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-emerald-400 py-3 font-extrabold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
        >
          {busy
            ? 'Please wait...'
            : mode === 'login'
              ? 'Login'
              : 'Create Account'}
        </button>
      </form>

      <p className="mt-3 text-center text-xs text-slate-500">
        {mode === 'login'
          ? 'Use your existing Krikbuzz account.'
          : 'Join Krikbuzz Live and connect with cricket fans.'}
      </p>
    </section>
  );
}
