'use client';

import React, { useState, useEffect, useCallback } from 'react';

const ALLOWED_ADMINS = ['chriskobia17@gmail.com'];

async function compressImage(file, maxWidth = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
                const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error('Image compression failed'));
            const cleanName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}.jpg`;
            resolve(new File([blob], cleanName, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
          }
function WelcomeCartoonBadge({ isNewUser, currentTimeLabel, userEmail }) {
  return (
    <div className="flex items-center gap-2 bg-gradient-to-r from-blue-50 to-sky-50 border border-blue-200/90 rounded-2xl px-2.5 py-1.5 shadow-xs">
      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-sky-400 flex items-center justify-center shrink-0 animate-bounce shadow-xs">
        <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
          <circle cx="18" cy="19" r="11" fill="#FEF3C7" />
          <circle cx="14.5" cy="17.5" r="1.6" fill="#0F172A" />
          <circle cx="21.5" cy="17.5" r="1.6" fill="#0F172A" />
          <circle cx="12.5" cy="20" r="1.4" fill="#FDA4AF" />
          <circle cx="23.5" cy="20" r="1.4" fill="#FDA4AF" />
          <path
            d="M14.5 22.2 Q18 25.5 21.5 22.2"
            fill="none"
            stroke="#0F172A"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M27 11 Q30 8 32 11"
            fill="none"
            stroke="#FDE047"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
                  <div className="leading-tight min-w-0">
        <p className="text-[11px] font-extrabold text-blue-950 truncate">
          {isNewUser ? 'Welcome!' : 'Welcome back!'}
        </p>
        <p className="text-[10px] font-semibold text-blue-700 tabular-nums">
          {currentTimeLabel}
        </p>
        {userEmail ? (
          <p className="text-[9px] text-slate-500 truncate max-w-[110px]">{userEmail}</p>
        ) : null}
      </div>
    </div>
  );
}
  export default function StorefrontPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Live clock & auth state
  const [now, setNow] = useState(() => new Date());
  const [session, setSession] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
      // Catalog & cart state
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [showCartDrawer, setShowCartDrawer] = useState(false);

  // Order history state for authenticated buyers
  const [myOrders, setMyOrders] = useState([]);
  const [loadingMyOrders, setLoadingMyOrders] = useState(false);
  const [showOrdersDrawer, setShowOrdersDrawer] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
      useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentTimeLabel = now.toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const user = session?.user || null;
  const userEmail = user?.email?.toLowerCase() || '';
  const isNewUser = Boolean(
    user?.created_at &&
      user?.last_sign_in_at &&
      Math.abs(new Date(user.last_sign_in_at) - new Date(user.created_at)) < 15000
  );

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 2600);
  }, []);
  const fetchProducts = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey) return;
    setLoadingProducts(true);
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/products?select=*&order=created_at.desc`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${session?.access_token || supabaseKey}`,
          },
        }
      );
      if (res.ok) {
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoadingProducts(false);
    }
  }, [supabaseUrl, supabaseKey, session]);
              const fetchMyOrders = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey || !session?.access_token || !user?.id) {
      setMyOrders([]);
      return;
    }
    setLoadingMyOrders(true);
    try {
      const encodedId = encodeURIComponent(user.id);
      const encodedEmail = encodeURIComponent(user.email || '');
      const filter = user.email
        ? `or=(user_id.eq.${encodedId},customer_email.ilike.${encodedEmail})`
        : `user_id.eq.${encodedId}`;

      const res = await fetch(
        `${supabaseUrl}/rest/v1/orders?${filter}&select=*&order=created_at.desc`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );
      if (res.ok) {
        const data = await res.json();
        setMyOrders(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load order history:', err);
    } finally {
      setLoadingMyOrders(false);
    }
  }, [supabaseUrl, supabaseKey, session, user]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (session?.access_token && user?.id) {
      fetchMyOrders();
    } else {
      setMyOrders([]);
    }
  }, [session, user, fetchMyOrders]);
          const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!supabaseUrl || !supabaseKey) {
      setAuthError('Missing Supabase configuration.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError('');

    try {
      const cleanEmail = authEmail.trim().toLowerCase();
      const endpoint =
        authMode === 'register'
          ? `${supabaseUrl}/auth/v1/signup`
          : `${supabaseUrl}/auth/v1/token?grant_type=password`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseKey,
        },
        body: JSON.stringify({
          email: cleanEmail,
          password: authPassword,
        }),
      });
            const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error_description || data.msg || 'Authentication failed.');
      }

      if (data.access_token && data.user) {
        setSession(data);
        setShowAuthModal(false);
        setAuthEmail('');
        setAuthPassword('');
        showToast(authMode === 'register' ? 'Account created! Welcome.' : 'Welcome back!');
      } else if (authMode === 'register') {
        setAuthError('Check your email to confirm your account, then sign in.');
      }
    } catch (err) {
      setAuthError(err.message || 'Could not complete request.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = () => {
    setSession(null);
    setMyOrders([]);
    setShowOrdersDrawer(false);
    showToast('Signed out');
  };
      const handleAddToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: (item.qty || 1) + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price || 0),
          image_url: product.image_url || '',
          qty: 1,
        },
      ];
    });
    showToast(`Added ${product.name} to cart`);
  };

  const cartCount = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + Number(item.price || 0) * (item.qty || 1),
    0
  );

  const filteredProducts = products.filter((prod) => {
    const matchesCat =
      selectedCategory === 'All' ||
      String(prod.category || '').toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch =
      !searchQuery.trim() ||
      String(prod.name || '').toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchesCat && matchesSearch;
  });
      const getOrderStatusBadge = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-blue-100 text-blue-800';
      case 'mpesa_submitted':
        return 'bg-amber-100 text-amber-800';
      case 'dispatched':
        return 'bg-orange-100 text-orange-800';
      case 'delivered':
        return 'bg-emerald-100 text-emerald-800';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/70 via-slate-50 to-white text-slate-900 font-sans pb-16">
      {toastMessage ? (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-blue-950 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-lg">
          {toastMessage}
        </div>
      ) : null}
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-blue-100 shadow-xs">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          <a href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-700 to-sky-500 text-white font-black text-base flex items-center justify-center shadow-xs">
              A
            </div>
            <div>
              <span className="text-sm sm:text-base font-black tracking-tight text-blue-950">
                AGANI <span className="text-blue-600">STORE</span>
              </span>
            </div>
          </a>

          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
            {user ? (
              <>
                <WelcomeCartoonBadge
                  isNewUser={isNewUser}
                  currentTimeLabel={currentTimeLabel}
                  userEmail={userEmail}
                />
                <button
                  onClick={() => {
                    fetchMyOrders();
                    setShowOrdersDrawer(true);
                  }}
                  className="text-[11px] sm:text-xs font-bold px-2.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition shrink-0"
                >
                  Orders ({myOrders.length})
                </button>
                <button
                  onClick={handleSignOut}
                  className="text-[11px] sm:text-xs font-bold px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition shrink-0"
                >
                  Log Out
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                  setShowAuthModal(true);
                }}
                className="text-xs font-bold px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition shrink-0"
              >
                Login / Register
              </button>
            )}
                <button
              onClick={() => setShowCartDrawer(true)}
              className="relative text-[11px] sm:text-xs font-extrabold px-3 py-2 rounded-xl bg-blue-950 hover:bg-blue-900 text-white transition shrink-0"
            >
              Cart ({cartCount})
            </button>
            {ALLOWED_ADMINS.includes(userEmail) ? (
              <a
                href="/admin"
                className="hidden sm:inline-block text-xs font-bold px-2.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition shrink-0"
              >
                Admin
              </a>
            ) : null}
          </div>
        </div>
      </header>
                  <section className="max-w-6xl mx-auto px-3 sm:px-6 pt-4 pb-2">
        <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 rounded-2xl p-4 sm:p-6 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <span className="inline-block bg-white/15 text-white text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1.5">
                Fast Hub Delivery • Nairobi & Thika
              </span>
              <h1 className="text-lg sm:text-2xl font-black tracking-tight">
                Authentic Skincare & Wellness Essentials
              </h1>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
                Browse side by side, add to cart, and track your orders anytime.
              </p>
            </div>
            <div className="w-full sm:w-64">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full rounded-xl bg-white text-slate-900 placeholder:text-slate-400 px-3.5 py-2 text-xs sm:text-sm font-medium shadow-xs focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pt-3.5 mt-3.5 border-t border-white/15">
            {['All', 'Skincare', 'Supplements', 'Gadgets'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>
                          <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm sm:text-base font-black text-blue-950">
            Featured Products ({filteredProducts.length})
          </h2>
          {user ? (
            <button
              onClick={() => {
                fetchMyOrders();
                setShowOrdersDrawer(true);
              }}
              className="text-xs font-bold text-blue-700 hover:text-blue-800 underline"
            >
              View Order History ({myOrders.length})
            </button>
          ) : null}
        </div>

        {loadingProducts && products.length === 0 ? (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-56 sm:h-64 rounded-xl bg-blue-100/60 animate-pulse border border-blue-100"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-500 border border-blue-100">
            No products found matching your filter.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-xl border border-blue-100 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition duration-200 overflow-hidden flex flex-col justify-between h-full"
              >
                <div>
                  <div className="relative w-full h-28 sm:h-40 bg-blue-50/50 flex items-center justify-center overflow-hidden">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] font-bold text-slate-400">No Photo</span>
                    )}
                    {product.badge ? (
                      <span className="absolute top-1.5 left-1.5 bg-blue-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-md uppercase shadow-2xs">
                        {product.badge}
                      </span>
                    ) : null}
                  </div>

                  <div className="p-2 sm:p-3">
                    <p className="text-[11px] sm:text-xs font-bold text-slate-900 line-clamp-2 min-h-[2rem] sm:min-h-[2.25rem] leading-snug">
                      {product.name}
                    </p>
                  </div>
                </div>

                <div className="px-2 pb-2.5 sm:px-3 sm:pb-3 pt-1.5 border-t border-slate-100 flex flex-col gap-1.5">
                  <div>
                    <p className="text-xs sm:text-sm font-black text-blue-700">
                      KES {Number(product.price || 0).toLocaleString()}
                    </p>
                    {product.old_price ? (
                      <p className="text-[10px] text-slate-400 line-through">
                        KES {Number(product.old_price).toLocaleString()}
                      </p>
                    ) : (
                      <p className="text-[10px] text-transparent select-none">0</p>
                    )}
                  </div>

                  <button
                    onClick={() => handleAddToCart(product)}
                    className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-[10px] sm:text-xs font-bold py-1.5 sm:py-2 rounded-lg shadow-2xs transition"
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      {user ? (
        <section className="max-w-6xl mx-auto px-3 sm:px-6 mt-8">
          <div className="bg-white rounded-2xl border border-blue-100 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-black text-blue-950">
                  Your Order History & Tracking
                </h2>
                <p className="text-xs text-slate-500">
                  Live status updates for orders placed under {userEmail}
                </p>
              </div>
              <button
                onClick={fetchMyOrders}
                className="text-xs font-bold px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition"
              >
                {loadingMyOrders ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>

            {loadingMyOrders && myOrders.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">Loading your orders...</p>
            ) : myOrders.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                You have no orders yet. Add items to your cart to place your first order.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {myOrders.map((ord) => {
                  const st = ord.payment_status || 'pending_mpesa';
                  const ordItems = Array.isArray(ord.items) ? ord.items : [];
                  return (
                    <div
                      key={ord.id}
                      className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-3.5 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-black text-slate-900">
                            KES {Number(ord.total_amount || 0).toLocaleString()}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {ord.delivery_area || 'Delivery'} • {ord.origin_hub || 'Hub'}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${getOrderStatusBadge(
                            st
                          )}`}
                        >
                          {st.replace('_', ' ')}
                        </span>
                      </div>
                      {ordItems.length > 0 ? (
                        <ul className="space-y-0.5 text-[11px] text-slate-700 border-t border-slate-200/70 pt-2">
                          {ordItems.map((it, idx) => (
                            <li key={idx} className="truncate">
                              <span className="font-bold">{it.qty || 1}x</span> {it.name}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      ) : null}
                                  {showOrdersDrawer ? (
        <div className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-2xs flex justify-end">
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-blue-950">My Order History</h3>
                <p className="text-xs text-slate-500">{userEmail}</p>
              </div>
              <button
                onClick={() => setShowOrdersDrawer(false)}
                className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                Close
              </button>
            </div>

            {myOrders.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No past orders found for your account yet.
              </p>
            ) : (
              <div className="space-y-3">
                {myOrders.map((ord) => {
                  const st = ord.payment_status || 'pending_mpesa';
                  return (
                    <div
                      key={ord.id}
                      className="border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-blue-950">
                          KES {Number(ord.total_amount || 0).toLocaleString()}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${getOrderStatusBadge(
                            st
                          )}`}
                        >
                          {st.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-slate-600">
                        Zone: <span className="font-semibold">{ord.delivery_area}</span>
                      </p>
                      <p className="text-slate-600">
                        Hub: <span className="font-semibold">{ord.origin_hub || 'Main Hub'}</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}
      {showCartDrawer ? (
        <div className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-2xs flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-5 shadow-2xl">
            <div className="overflow-y-auto space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-black text-blue-950">Shopping Cart ({cartCount})</h3>
                <button
                  onClick={() => setShowCartDrawer(false)}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  Close
                </button>
              </div>
              {cart.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">Your cart is empty.</p>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 border border-slate-100 rounded-xl p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{item.name}</p>
                      <p className="text-blue-700 font-semibold">
                        {item.qty}x • KES {Number(item.price * item.qty).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setCart((prev) => prev.filter((c) => c.id !== item.id))
                      }
                      className="text-[11px] font-bold text-red-600 hover:underline shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-slate-100 pt-3 space-y-2">
              <div className="flex items-center justify-between text-sm font-black text-blue-950">
                <span>Subtotal</span>
                <span>KES {cartSubtotal.toLocaleString()}</span>
              </div>
              {!user ? (
                <button
                  onClick={() => {
                    setShowCartDrawer(false);
                    setAuthMode('login');
                    setShowAuthModal(true);
                  }}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider"
                >
                  Sign In to Place Order
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {showAuthModal && !user ? (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-blue-100 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-blue-950">
                {authMode === 'login' ? 'Sign In to Agani Store' : 'Create Customer Account'}
              </h3>
              <button
                onClick={() => setShowAuthModal(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600"
              />
              <input
                type="password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Password"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600"
              />
              {authError ? (
                <p className="text-red-600 font-semibold bg-red-50 border border-red-200 rounded-xl p-2.5 text-center">
                  {authError}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider"
              >
                {authSubmitting
                  ? 'Please wait...'
                  : authMode === 'login'
                  ? 'Sign In'
                  : 'Register Account'}
              </button>
            </form>
            <div className="text-center text-xs text-slate-500">
              {authMode === 'login' ? (
                <button
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError('');
                  }}
                  className="font-bold text-blue-600 hover:underline"
                >
                  New customer? Create an account
                </button>
              ) : (
                <button
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                  }}
                  className="font-bold text-blue-600 hover:underline"
                >
                  Already have an account? Sign in
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
        }
                
        
