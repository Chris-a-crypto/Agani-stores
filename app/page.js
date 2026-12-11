'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { sanitizeText, sanitizeUrl } from '@/lib/security';

export const dynamic = 'force-dynamic';
const formatKES = (amount) =>
  `KES ${Number(amount || 0).toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;

export default function HomePage() {
    const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [settings, setSettings] = useState({
    store_name: 'Agani Stores',
    delivery_fee: 0,
    announcement: 'Fresh skincare & daily essentials — fast delivery',
  });

  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeSection, setActiveSection] = useState('shop');
    const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryZone, setDeliveryZone] = useState('');
  const [deliverySlot, setDeliverySlot] = useState('Afternoon (12pm - 4pm)');
  const [paymentMethod, setPaymentMethod] = useState('pay_on_delivery');
  const [checkoutMessage, setCheckoutMessage] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
    const [session, setSession] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
       const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [postingReview, setPostingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');
  async function loadStorefrontData() {
    setLoadingProducts(true);
    setLoadError('');

    try {
      const [
        { data: prodData, error: prodError },
        { data: revData, error: revError },
        { data: setData },
      ] = await Promise.all([
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }).limit(25),
        supabase.from('store_settings').select('*').limit(1).maybeSingle(),
      ]);

      if (prodError) {
        setLoadError(prodError.message || 'Could not load products.');
      } else {
        setProducts(Array.isArray(prodData) ? prodData : []);
      }

      if (!revError && Array.isArray(revData)) {
        setReviews(revData);
      }

      if (setData) {
        setSettings({
          store_name: setData.store_name || 'Agani Stores',
          delivery_fee: Number(setData.delivery_fee ?? 0),
          announcement:
            setData.announcement || 'Fresh skincare & daily essentials — fast delivery',
        });
      }
    } catch (err) {
      setLoadError(err?.message || 'Unexpected error while loading store.');
    } finally {
      setLoadingProducts(false);
    }
  }
   useEffect(() => {
    loadStorefrontData();

    supabase.auth.getSession().then(({ data }) => {
      const current = data?.session || null;
      setSession(current);
      if (current?.user?.email && !reviewerName) {
        setReviewerName(current.user.user_metadata?.full_name || current.user.email.split('@')[0]);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
      if (nextSession?.user?.email) {
        setReviewerName((prev) =>
          prev || nextSession.user.user_metadata?.full_name || nextSession.user.email.split('@')[0]
        );
      }
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);
    const categories = useMemo(() => {
    const set = new Set(['All']);
    for (const p of products) {
      if (p?.category) set.add(String(p.category).trim());
    }
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!p) return false;
      const matchesCat =
        selectedCategory === 'All' || String(p.category || '').trim() === selectedCategory;
      const matchesQuery =
        !q ||
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q) ||
        String(p.description || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  function addToCart(product) {
    const maxStock = Number(product?.stock_quantity ?? 0);
    if (maxStock <= 0 || product?.in_stock === false) return;

    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);
      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + 1);
        return prev.map((item) =>
          item.product_id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [
        ...prev,
        {
          product_id: product.id,
          name: product.name,
          price: Number(product.price || 0),
          quantity: 1,
          maxStock,
        },
      ];
    });
  }

  function updateCartQty(productId, delta) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product_id !== productId) return item;
          const nextQty = Math.min(item.maxStock, item.quantity + delta);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  }

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0),
    [cart]
  );
  const deliveryFee = cart.length > 0 ? Number(settings.delivery_fee || 0) : 0;
  const grandTotal = subtotal + deliveryFee;
  async function handleCheckout(e) {
    e.preventDefault();
    setCheckoutMessage('');
    if (cart.length === 0) {
      setCheckoutMessage('Add at least one product to your cart first.');
      return;
    }

    setPlacingOrder(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: sanitizeText(customerName),
          customer_phone: sanitizeText(customerPhone),
          delivery_zone: sanitizeText(deliveryZone),
          delivery_slot: deliverySlot,
          payment_method: paymentMethod,
          items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutMessage(data.error || 'Could not place order.');
      } else {
        setCheckoutMessage(
          `Order #${data.order.id} placed! Total: ${formatKES(data.order.total_amount)}`
        );
        setCart([]);
        setCustomerName('');
        setCustomerPhone('');
        setDeliveryZone('');
        await loadStorefrontData();
      }
    } catch {
      setCheckoutMessage('Network error while placing order.');
    } finally {
      setPlacingOrder(false);
    }
        }
    async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthMessage('');
    const email = authEmail.trim();
    const password = authPassword;

    if (!email || !password) {
      setAuthMessage('Enter both email and password.');
      return;
    }

    setAuthBusy(true);
    try {
      if (authMode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: sanitizeText(authName).trim() || email.split('@')[0],
            },
          },
        });
        if (error) {
          setAuthMessage(error.message);
        } else if (data?.session) {
          setAuthMessage('Account created and signed in!');
          setAuthPassword('');
        } else {
          setAuthMessage('Account created! Check your email to confirm if required, then log in.');
          setAuthMode('login');
          setAuthPassword('');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setAuthMessage(error.message);
        } else {
          setAuthMessage('Welcome back! You are signed in.');
          setAuthPassword('');
        }
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthMessage('');
    await supabase.auth.signOut();
    setAuthMessage('Signed out.');
  }
   async function handleAddReview(e) {
    e.preventDefault();
    setReviewMessage('');

    const cleanName =
      sanitizeText(reviewerName).trim() ||
      session?.user?.user_metadata?.full_name ||
      session?.user?.email?.split('@')[0] ||
      '';
    const cleanComment = sanitizeText(comment).trim();
    const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));

    if (!cleanName || !cleanComment) {
      setReviewMessage('Please enter your name and review message.');
      return;
    }

    setPostingReview(true);
    try {
      const { error } = await supabase.from('reviews').insert({
        reviewer_name: cleanName,
        rating: safeRating,
        comment: cleanComment,
      });

      if (error) {
        setReviewMessage(error.message);
      } else {
        setReviewMessage('Thank you! Your review has been posted.');
        setComment('');
        setRating(5);
        await loadStorefrontData();
      }
    } finally {
      setPostingReview(false);
    }
   }
    return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-amber-50/70 to-emerald-50 text-stone-900">
      <style jsx>{`
        @keyframes floatSlow {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-float-slow {
          animation: floatSlow 4.5s ease-in-out infinite;
        }
        .animate-fade-up {
          animation: fadeUp 0.45s ease-out both;
        }
      `}</style>

      <div className="bg-gradient-to-r from-emerald-700 via-teal-600 to-amber-600 text-white text-xs sm:text-sm py-2 px-4 text-center font-medium tracking-wide">
        ✨ {sanitizeText(settings.announcement)}
      </div>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-8">
               <header className="rounded-3xl bg-white/90 backdrop-blur border border-rose-100 shadow-lg shadow-rose-900/5 p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 animate-fade-up">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-amber-100 to-rose-100 text-rose-800">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              Glow & Care Collection
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-stone-900 via-emerald-800 to-rose-700 bg-clip-text text-transparent">
              {sanitizeText(settings.store_name)}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600">
              {session?.user
                ? `Signed in as ${session.user.email}`
                : 'Browse products, leave reviews, or log in / register'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('shop')}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
                activeSection === 'shop'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md scale-[1.02]'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              Products ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('reviews')}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
                activeSection === 'reviews'
                  ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-md scale-[1.02]'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              Reviews ({reviews.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('account')}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
                activeSection === 'account'
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md scale-[1.02]'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              {session?.user ? 'Account' : 'Login / Sign Up'}
            </button>
            <button
              type="button"
              onClick={loadStorefrontData}
              className="px-3.5 py-2 rounded-full text-sm font-semibold bg-white border border-stone-300 hover:border-emerald-500 hover:text-emerald-700 transition"
            >
              ↻ Refresh
            </button>
          </div>
        </header>
                        <section className="rounded-3xl bg-gradient-to-r from-emerald-900 via-teal-800 to-rose-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 shadow-xl animate-fade-up">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs uppercase tracking-widest text-amber-300 font-semibold">
              Curated Everyday Essentials
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
              Radiant care, honest prices, delivered to your spot.
            </h2>
            <p className="text-sm text-emerald-100/90">
              Every item published in your catalog updates live—filter by category, add to cart, or share your experience.
            </p>
          </div>
          <div className="animate-float-slow shrink-0 rounded-2xl bg-white/15 backdrop-blur border border-white/20 px-5 py-4 text-center">
            <p className="text-xs text-amber-200 font-medium">Cart Total</p>
            <p className="text-xl font-extrabold text-white">{formatKES(grandTotal)}</p>
            <p className="text-[11px] text-emerald-100">
              {cart.reduce((s, i) => s + i.quantity, 0)} item(s)
            </p>
          </div>
        </section>

        {(activeSection === 'shop' || activeSection === 'reviews') && (
          <section className="space-y-5 animate-fade-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-stone-900">Storefront Products</h2>
                <p className="text-xs text-stone-500">
                  Showing {filteredProducts.length} of {products.length} catalog item(s)
                </p>
              </div>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full sm:w-72 rounded-2xl border border-rose-200 bg-white px-4 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow'
                        : 'bg-white border border-stone-200 text-stone-700 hover:border-rose-300'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
                        {loadError ? (
              <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
                {loadError}
              </div>
            ) : null}

            {loadingProducts ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-72 rounded-3xl bg-white/70 border border-stone-200 animate-pulse p-5"
                  />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-3xl bg-white border border-stone-200 p-8 text-center space-y-2">
                <p className="font-semibold text-stone-800">No products displayed yet</p>
                <p className="text-xs text-stone-500">
                  If you just added products in admin, tap Refresh or check your category/search filter.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProducts.map((product) => {
                  const stock = Number(product?.stock_quantity ?? 0);
                  const threshold = Number(product?.low_stock_threshold ?? 3);
                  const outOfStock = stock <= 0 || product?.in_stock === false;
                  const safeImg = sanitizeUrl(product?.image_url);

                  return (
                    <article
                      key={product.id}
                      className="group rounded-3xl bg-white border border-rose-100/80 hover:border-emerald-300 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 p-4 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-100 via-amber-50 to-emerald-100 h-44 flex items-center justify-center">
                          {safeImg ? (
                            <img
                              src={safeImg}
                              alt={sanitizeText(product?.name || 'Product')}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <span className="text-sm font-bold text-emerald-800/70 px-3 text-center">
                              {sanitizeText(product?.category || 'Agani Item')}
                            </span>
                          )}
                          {product?.category ? (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/90 text-stone-800 shadow-sm">
                              {sanitizeText(product.category)}
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-base text-stone-900 leading-snug">
                            {sanitizeText(product?.name)}
                          </h3>
                          <span className="px-2.5 py-1 rounded-xl text-xs font-extrabold bg-emerald-50 text-emerald-700 shrink-0">
                            {formatKES(product?.price)}
                          </span>
                        </div>

                        {product?.description ? (
                          <p className="text-xs text-stone-600 line-clamp-2">
                            {sanitizeText(product.description)}
                          </p>
                        ) : null}

                        <p
                          className={`text-xs font-semibold ${
                            outOfStock
                              ? 'text-rose-600'
                              : stock <= threshold
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {outOfStock
                            ? 'Out of stock'
                            : stock <= threshold
                            ? `Low stock: ${stock} left`
                            : `In stock: ${stock}`}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addToCart(product)}
                        className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-sm font-bold shadow transition active:scale-[0.99] disabled:from-stone-300 disabled:to-stone-300 disabled:shadow-none"
                      >
                        {outOfStock ? 'Out of Stock' : 'Add to Cart'}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
        {activeSection === 'shop' && (
          <section className="rounded-3xl bg-white border border-emerald-100 shadow-md p-5 sm:p-6 space-y-4 animate-fade-up">
            <h2 className="text-lg font-bold text-stone-900">Your Cart & Delivery</h2>
            {cart.length === 0 ? (
              <p className="text-sm text-stone-500">Your cart is empty—tap Add to Cart on any product.</p>
            ) : (
              <div className="space-y-2.5 text-sm">
                {cart.map((item) => (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-stone-50 px-3.5 py-2"
                  >
                    <span className="font-medium">
                      {sanitizeText(item.name)} × {item.quantity}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.product_id, -1)}
                        className="w-7 h-7 rounded-full bg-white border border-stone-300 font-bold"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.product_id, 1)}
                        className="w-7 h-7 rounded-full bg-white border border-stone-300 font-bold"
                      >
                        +
                      </button>
                      <span className="font-bold text-emerald-700 min-w-20 text-right">
                        {formatKES(Number(item.price) * Number(item.quantity))}
                      </span>
                    </div>
                  </div>
                ))}
                <div className="pt-2 border-t border-stone-200 space-y-1 text-xs text-stone-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatKES(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span>{formatKES(deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-stone-900 pt-1">
                    <span>Total</span>
                    <span>{formatKES(grandTotal)}</span>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleCheckout} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Your full name"
                className="rounded-2xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone number (e.g. 07...)"
                className="rounded-2xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={deliveryZone}
                onChange={(e) => setDeliveryZone(e.target.value)}
                placeholder="Delivery area / estate"
                className="rounded-2xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
              <select
                value={deliverySlot}
                onChange={(e) => setDeliverySlot(e.target.value)}
                className="rounded-2xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
              >
                <option value="Morning (8am - 12pm)">Morning (8am - 12pm)</option>
                <option value="Afternoon (12pm - 4pm)">Afternoon (12pm - 4pm)</option>
                <option value="Evening (4pm - 8pm)">Evening (4pm - 8pm)</option>
              </select>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="rounded-2xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white sm:col-span-2"
              >
                <option value="pay_on_delivery">Pay on Delivery</option>
                <option value="mpesa_or_card">Online / M-Pesa / Card</option>
              </select>
              <button
                type="submit"
                disabled={placingOrder}
                className="sm:col-span-2 py-3 rounded-2xl bg-gradient-to-r from-stone-900 to-emerald-900 text-white text-sm font-bold shadow hover:opacity-95 disabled:opacity-50"
              >
                {placingOrder ? 'Placing Order...' : 'Place Order'}
              </button>
              {checkoutMessage ? (
                <p className="sm:col-span-2 text-sm font-semibold text-emerald-700">
                  {checkoutMessage}
                </p>
              ) : null}
            </form>
          </section>
        )}
                  {activeSection === 'account' && (
          <section className="rounded-3xl bg-white border border-violet-100 shadow-lg p-5 sm:p-6 max-w-lg mx-auto space-y-4 animate-fade-up">
            {session?.user ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-gradient-to-r from-violet-50 to-indigo-50 p-4 border border-violet-100">
                  <p className="text-xs uppercase font-bold text-violet-700">Active Member</p>
                  <p className="text-base font-extrabold text-stone-900 mt-0.5">
                    {sanitizeText(session.user.user_metadata?.full_name || 'Customer')}
                  </p>
                  <p className="text-xs text-stone-600">{session.user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold transition"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2 p-1 rounded-2xl bg-stone-100">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthMessage('');
                    }}
                    className={`flex-1 py-2 rounded-xl text-sm font-bold transition ${
                      authMode === 'login'
                        ? 'bg-white text-violet-700 shadow-sm'
                        : 'text-stone-600'
                    }`}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setAuthMessage('');
                    }}
                    className={`flex-1 py-2 rounded-xl text-sm font-bold transition ${
                      authMode === 'register'
                        ? 'bg-white text-violet-700 shadow-sm'
                        : 'text-stone-600'
                    }`}
                  >
                    Register
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit} className="space-y-3">
                  {authMode === 'register' && (
                    <input
                      type="text"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Full name"
                      className="w-full rounded-2xl border border-stone-300 px-4 py-2.5 text-sm"
                    />
                  )}
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full rounded-2xl border border-stone-300 px-4 py-2.5 text-sm"
                  />
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Password (min 6 characters)"
                    className="w-full rounded-2xl border border-stone-300 px-4 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-bold shadow hover:opacity-95 disabled:opacity-50"
                  >
                    {authBusy
                      ? 'Please wait...'
                      : authMode === 'register'
                      ? 'Create Account'
                      : 'Sign In'}
                  </button>
                </form>
              </>
            )}

            {authMessage ? (
              <p className="text-xs sm:text-sm font-semibold text-violet-700 text-center">
                {authMessage}
              </p>
            ) : null}
          </section>
        )}
                        <section className="rounded-3xl bg-white border border-amber-100 shadow-md p-5 sm:p-6 space-y-5 animate-fade-up">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-stone-900">Customer Reviews</h2>
              <p className="text-xs text-stone-500">
                See what shoppers say or leave your own rating
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              {reviews.length} review(s)
            </span>
          </div>

          <form onSubmit={handleAddReview} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Your name"
              className="rounded-2xl border border-stone-300 px-3.5 py-2 text-sm"
            />
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="rounded-2xl border border-stone-300 px-3.5 py-2 text-sm bg-white"
            >
              <option value={5}>★★★★★ (5 / 5)</option>
              <option value={4}>★★★★☆ (4 / 5)</option>
              <option value={3}>★★★☆☆ (3 / 5)</option>
              <option value={2}>★★☆☆☆ (2 / 5)</option>
              <option value={1}>★☆☆☆☆ (1 / 5)</option>
            </select>
            <button
              type="submit"
              disabled={postingReview}
              className="rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 text-white text-sm font-bold py-2 px-4 shadow hover:opacity-95 disabled:opacity-50"
            >
              {postingReview ? 'Posting...' : 'Post Review'}
            </button>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write your review..."
              rows={2}
              className="sm:col-span-3 rounded-2xl border border-stone-300 px-3.5 py-2 text-sm"
            />
            {reviewMessage ? (
              <p className="sm:col-span-3 text-xs sm:text-sm font-semibold text-emerald-700">
                {reviewMessage}
              </p>
            ) : null}
          </form>

          {reviews.length === 0 ? (
            <p className="text-sm text-stone-500">No reviews yet. Be the first to leave one!</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {reviews.map((rev) => {
                const stars = Math.min(5, Math.max(1, Number(rev?.rating) || 5));
                return (
                  <article
                    key={rev.id}
                    className="rounded-2xl bg-gradient-to-br from-amber-50/70 to-rose-50/60 border border-amber-200/70 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-sm text-stone-900">
                        {sanitizeText(rev?.reviewer_name || 'Verified Buyer')}
                      </p>
                      <span className="text-xs font-bold text-amber-600">
                        {'★'.repeat(stars)}
                        {'☆'.repeat(5 - stars)}
                      </span>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      {sanitizeText(rev?.comment || '')}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
                      </main>
    </div>
  );
}

                            
