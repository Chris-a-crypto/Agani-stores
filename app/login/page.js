'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';

export default function LoginRegisterPage() {
  const router = useRouter();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUser(data?.user ?? null);
    });
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setErrorMsg('');

    if (mode === 'register') {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setMessage('Account created! You can now browse and place orders.');
        setTimeout(() => router.push('/'), 1000);
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setMessage('Welcome back! Redirecting to catalogue...');
        setTimeout(() => router.push('/'), 800);
      }
    }

    setLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setMessage('You have been signed out.');
  }

  return (
    <div className="max-w-md mx-auto py-6 animate-fade-up">
      <div className="rounded-3xl bg-white border border-blue-100 p-6 sm:p-8 shadow-md space-y-6">
        <div className="text-center space-y-1">
          <span className="inline-block px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
            Agani Stores Account
          </span>
          <h1 className="text-2xl font-extrabold text-blue-950">
            {currentUser
              ? 'Your Account'
              : mode === 'login'
              ? 'Welcome Back'
              : 'Create an Account'}
          </h1>
          <p className="text-xs text-slate-500">
            {currentUser
              ? `Signed in as ${currentUser.email}`
              : 'Sign in or register for faster checkout and order updates'}
          </p>
        </div>

        {currentUser ? (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-100 text-sm space-y-1">
              <p className="font-bold text-blue-950">
                {currentUser.user_metadata?.full_name || 'Customer'}
              </p>
              <p className="text-xs text-blue-700">{currentUser.email}</p>
              {currentUser.user_metadata?.phone && (
                <p className="text-xs text-slate-600">
                  Phone: {currentUser.user_metadata.phone}
                </p>
              )}
            </div>

            <Link
              href="/"
              className="block w-full text-center py-3 rounded-2xl btn-blue-press font-bold text-sm"
            >
              Go to Products Catalogue
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-3 rounded-2xl btn-blue-outline font-bold text-sm"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <>
            {/* Mode Switch Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-blue-50 border border-blue-100">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                  setMessage('');
                }}
                className={`py-2.5 rounded-xl text-xs font-extrabold transition-all active:scale-95 ${
                  mode === 'login'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-blue-800 hover:bg-blue-100'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                  setMessage('');
                }}
                className={`py-2.5 rounded-xl text-xs font-extrabold transition-all active:scale-95 ${
                  mode === 'register'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-blue-800 hover:bg-blue-100'
                }`}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-blue-950 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Chris Kobia"
                      className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-blue-950 mb-1">
                      Phone / WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 0748875338"
                      className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-blue-950 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-950 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-3 rounded-xl">
                  {errorMsg}
                </p>
              )}

              {message && (
                <p className="text-xs font-semibold text-blue-700 bg-blue-50 p-3 rounded-xl">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl btn-blue-press font-extrabold text-sm"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
  
