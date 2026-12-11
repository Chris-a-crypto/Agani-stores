'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useCart } from '@/context/CartContext';

export default function Navbar() {
  const pathname = usePathname();
  const { totalItems } = useCart();
  const [user, setUser] = useState(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener?.subscription?.unsubscribe();
  }, []);

  const navLinkClass = (href) =>
    `px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-150 active:scale-95 ${
      pathname === href
        ? 'bg-blue-600 text-white shadow-sm'
        : 'text-blue-900 hover:bg-blue-100 active:bg-blue-600 active:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-white/85 border-b border-blue-100">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="flex items-center gap-2 group active:scale-95 transition-transform"
        >
          <span className="w-9 h-9 rounded-2xl animate-blue-hero text-white font-extrabold flex items-center justify-center shadow-sm">
            A
          </span>
          <div>
            <p className="font-extrabold text-blue-950 text-base leading-tight">
              Agani Stores
            </p>
            <p className="text-[11px] text-blue-600 font-medium">
              Skincare & Wellness
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          <Link href="/" className={navLinkClass('/')}>
            Catalogue
          </Link>

          <Link href="/checkout" className={`${navLinkClass('/checkout')} relative`}>
            Checkout
            {totalItems > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-sky-500 text-white">
                {totalItems}
              </span>
            )}
          </Link>

          <Link href="/login" className={navLinkClass('/login')}>
            {user ? 'Account' : 'Login'}
          </Link>
        </nav>
      </div>
    </header>
  );
            }
