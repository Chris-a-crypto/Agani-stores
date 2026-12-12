'use client';

import React, { useState, useEffect, useCallback } from 'react';

const ALLOWED_ADMINS = ['chriskobia17@gmail.com'];
const DELIVERY_ZONES = [
  { area: 'Inside Nairobi (CBD / Ngara / Westlands)', hub: 'Nairobi CBD Hub', fee: 150 },
  { area: 'Inside Nairobi (Rongai / Kitengela / Mlolongo / Bypass)', hub: 'Nairobi CBD Hub', fee: 150 },
  { area: 'Outside Nairobi (Thika / Juja / Ruiru & Upcountry)', hub: 'Thika / Metro Hub', fee: 300 },
];
function WelcomeCartoonBadge({ isNewUser, currentTimeLabel, userEmail }) {
  return (
    <div className="flex items-center gap-2 bg-white border border-blue-100 rounded-2xl px-2.5 py-1.5 shadow-sm min-w-0">
      <div className="w-8 h-8 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="#38BDF8" />
          <circle cx="18" cy="19.5" r="10" fill="#FEF3C7" />
          <circle cx="14.5" cy="18" r="1.6" fill="#0F172A" />
          <circle cx="21.5" cy="18" r="1.6" fill="#0F172A" />
          <path d="M14.5 22.5 Q18 25.5 21.5 22.5" fill="none" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
          <div className="leading-tight min-w-0">
        <p className="text-[11px] font-bold text-slate-900 truncate">{isNewUser ? 'Welcome!' : 'Welcome back!'}</p>
        <p className="text-[10px] font-semibold text-blue-600 tabular-nums">{currentTimeLabel}</p>
        {userEmail ? <p className="text-[10px] text-slate-500 truncate max-w-[130px]">{userEmail}</p> : null}
      </div>
    </div>
  );
    }
    export default function StorefrontPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const [now, setNow] = useState(() => new Date());
  const [activeView, setActiveView] = useState('home');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [pdpQty, setPdpQty] = useState(1);
      const [session, setSession] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
      const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCar  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedZoneIdx, setSelectedZoneIdx] = useState(0);
  const [paymentRef, setPaymentRef] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderNotice, setOrderNotice] = useState({ type: '', text: '' });
        const [myOrders, setMyOrders] = useState([]);
  const [loadingMyOrders, setLoadingMyOrders] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewItemName, setReviewItemName] = useState('');
  const [reviewItemFilter, setReviewItemFilter] = useState('All');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState({ type: '', text: '' });
  const [toastMessage, setToastMessage] = useState('');
      useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentTimeLabel = now.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const user = session?.user || null;
  const userEmail = user?.email?.toLowerCase() || '';
  const isNewUser = Boolean(
    user?.created_at && user?.last_sign_in_at && Math.abs(new Date(user.last_sign_in_at) - new Date(user.created_at)) < 15000
  );
  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((prev) => (prev === msg ? '' : prev)), 2600);
  }, []);
        const fetchProducts = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey) return;
    setLoadingProducts(true);
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/products?select=*&order=created_at.desc`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${session?.access_token || supabaseKey}` },
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setProducts(list);
        if (list.length > 0 && !reviewItemName) setReviewItemName(list[0].name);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoadingProducts(false);
    }
  }, [supabaseUrl, supabaseKey, session, reviewItemName]);

  const fetchMyOrders = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey || !session?.access_token || !user?.id) return setMyOrders([]);
    setLoadingMyOrders(true);
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/orders?user_id=eq.${encodeURIComponent(user.id)}&select=*&order=created_at.desc`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${session.access_token}` },
      });
      if (res.ok) setMyOrders(Array.isArray(await res.json()) ? await res.json().catch(() => []) : []);
    } catch (err) {
      console.error('Failed to load order history:', err);
    } finally {
      setLoadingMyOrders(false);
    }
  }, [supabaseUrl, supabaseKey, session, user]);
       const fetchReviews = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey) return;
    setLoadingReviews(true);
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/reviews?select=*&order=created_at.desc`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${session?.access_token || supabaseKey}` },
      });
      if (res.ok) {
        const data = await res.json();
        setReviews(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load reviews:', err);
    } finally {
      setLoadingReviews(false);
    }
  }, [supabaseUrl, supabaseKey, session]);

  useEffect(() => {
    fetchProducts();
    fetchReviews();
  }, [fetchProducts, fetchReviews]);

  useEffect(() => {
    if (session?.access_token && user?.id) fetchMyOrders();
    else setMyOrders([]);
  }, [session, user, fetchMyOrders]);
      const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!supabaseUrl || !supabaseKey) return setAuthError('Missing Supabase configuration.');
    setAuthSubmitting(true);
    setAuthError('');
    try {
      const cleanEmail = authEmail.trim().toLowerCase();
      const endpoint = authMode === 'register' ? `${supabaseUrl}/auth/v1/signup` : `${supabaseUrl}/auth/v1/token?grant_type=password`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: supabaseKey },
        body: JSON.stringify({ email: cleanEmail, password: authPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error_description || data.msg || 'Authentication failed.');
      if (data.access_token && data.user) {
        setSession(data);
        if (!reviewerName) setReviewerName(cleanEmail.split('@')[0]);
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
    showToast('Signed out');
  };
          const handleAddToCart = (product, qtyToAdd = 1) => {
    const safeQty = Math.max(1, Number(qtyToAdd) || 1);
    setReviewItemName(product.name);
    setReviewItemFilter(product.name);
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) return prev.map((item) => (item.id === product.id ? { ...item, qty: (item.qty || 1) + safeQty } : item));
      return [...prev, { id: product.id, name: product.name, price: Number(product.price || 0), image_url: product.image_url || '', qty: safeQty }];
    });
    showToast(`Added ${safeQty}x ${product.name} to cart`);
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, qty: (item.qty || 1) + delta } : item)).filter((item) => (item.qty || 1) > 0)
    );
  };

  const openProductDetail = (product) => {
    setSelectedProduct(product);
    setPdpQty(1);
    setReviewItemName(product.name);
    setActiveView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cartCount = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + Number(item.price || 0) * (item.qty || 1), 0);
  const activeZone = DELIVERY_ZONES[selectedZoneIdx] || DELIVERY_ZONES[0];
  const orderTotal = cartSubtotal + (cart.length > 0 ? activeZone.fee : 0);
      const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!user || !session?.access_token) {
      setAuthMode('login');
      setShowAuthModal(true);
      return;
    }
    if (cart.length === 0) return setOrderNotice({ type: 'error', text: 'Your cart is empty.' });
    if (!customerName.trim() || !customerPhone.trim()) return setOrderNotice({ type: 'error', text: 'Enter your name and phone number.' });
    setPlacingOrder(true);
    setOrderNotice({ type: '', text: '' });
    try {
      const firstItemName = cart[0]?.name || products[0]?.name || 'General Order';
      setReviewItemName(firstItemName);
      setReviewItemFilter(firstItemName);
      if (!reviewerName.trim()) setReviewerName(customerName.trim());
      const payload = {
        user_id: user.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        origin_hub: activeZone.hub,
        delivery_area: activeZone.area,
        delivery_fee: activeZone.fee,
        total_amount: orderTotal,
        payment_status: paymentRef.trim() ? 'mpesa_submitted' : 'pending_mpesa',
        payment_reference: paymentRef.trim() || null,
        items: cart.map((c) => ({ id: c.id, name: c.name, price: c.price, qty: c.qty })),
      };
      const res = await fetch(`${supabaseUrl}/rest/v1/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: supabaseKey, Authorization: `Bearer ${session.access_token}`, Prefer: 'return=representation' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error((await res.text()) || 'Could not place order.');
      setCart([]);
      setCustomerPhone('');
      setPaymentRef('');
      setOrderNotice({ type: 'success', text: `Order placed! You can leave a review for "${firstItemName}" right below.` });
      fetchMyOrders();
    } catch (err) {
      setOrderNotice({ type: 'error', text: err.message || 'Order failed.' });
    } finally {
      setPlacingOrder(false);
    }
  };
  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!supabaseUrl || !supabaseKey) return;
    const cleanName = (reviewerName || customerName || userEmail.split('@')[0] || '').trim();
    if (!cleanName || !comment.trim()) return setReviewNotice({ type: 'error', text: 'Please enter your name and review comment.' });
    const chosenItem = (reviewItemName || cart[0]?.name || products[0]?.name || 'General Order').trim();
    setSubmittingReview(true);
    setReviewNotice({ type: '', text: '' });
    try {
      const headers = { 'Content-Type': 'application/json', apikey: supabaseKey, Authorization: `Bearer ${session?.access_token || supabaseKey}`, Prefer: 'return=representation' };
      const primaryBody = { reviewer_name: cleanName, customer_name: cleanName, product_name: chosenItem, rating: Number(rating) || 5, comment: comment.trim() };
      let res = await fetch(`${supabaseUrl}/rest/v1/reviews`, { method: 'POST', headers, body: JSON.stringify(primaryBody) });
      if (!res.ok) {
        const errText = await res.text();
        const fallbackBody = { reviewer_name: cleanName, customer_name: cleanName, rating: Number(rating) || 5, comment: `[Item: ${chosenItem}] ${comment.trim()}` };
        res = await fetch(`${supabaseUrl}/rest/v1/reviews`, { method: 'POST', headers, body: JSON.stringify(fallbackBody) });
        if (!res.ok) throw new Error((await res.text()) || errText || 'Could not post review.');
      }
      const created = await res.json();
      if (Array.isArray(created) && created[0]) setReviews((prev) => [created[0], ...prev]);
      else fetchReviews();
      setReviewerName(cleanName);
      setComment('');
      setRating(5);
      setReviewItemFilter(chosenItem);
      setReviewNotice({ type: 'success', text: `Posted under "${chosenItem}" as ${cleanName}!` });
    } catch (err) {
      setReviewNotice({ type: 'error', text: err.message || 'Could not submit review.' });
    } finally {
      setSubmittingReview(false);
    }
  };

  const filteredProducts = products.filter((prod) => {
    const matchesCat = selectedCategory === 'All' || String(prod.category || '').toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch = !searchQuery.trim() || String(prod.name || '').toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchesCat && matchesSearch;
  });

  const filteredReviews = reviewItemFilter === 'All'
    ? reviews
    : reviews.filter((r) => String(r.product_name || '').toLowerCase() === reviewItemFilter.toLowerCase() || String(r.comment || '').startsWith(`[Item: ${reviewItemFilter}]`));

  const getOrderStatusBadge = (status) => {
    switch (status) {
      case 'paid': return 'bg-sky-100 text-sky-900 border border-sky-200';
      case 'mpesa_submitted': return 'bg-amber-100 text-amber-900 border border-amber-200';
      case 'dispatched': return 'bg-orange-100 text-orange-900 border border-orange-200';
      case 'delivered': return 'bg-emerald-100 text-emerald-900 border border-emerald-200';
      default: return 'bg-slate-100 text-slate-800 border border-slate-200';
    }
  };
            return (
    <div className="min-h-screen bg-[#EAF2FF] text-slate-900 font-sans">
      {toastMessage ? <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg">{toastMessage}</div> : null}

      <div className="w-full bg-gradient-to-r from-red-700 via-emerald-700 to-red-700 text-amber-100 border-b-2 border-amber-300/80 py-3.5 px-3 text-center shadow-sm">
        <p className="text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-amber-200">Festive Holiday Edition • Inside Nairobi KES 150 • Outside KES 300</p>
        <h2 className="text-xl sm:text-3xl font-black tracking-tight text-white mt-0.5 drop-shadow-xs">Welcome to agani Stores</h2>
      </div>

      <header className="bg-white/95 backdrop-blur-sm border-b border-blue-100 sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button type="button" onClick={() => { setActiveView('home'); setSelectedCategory('All'); }} className="active:scale-[0.96] transition w-10 h-10 rounded-full bg-blue-600 text-white font-bold text-base flex items-center justify-center shrink-0 shadow-sm">A</button>
            <div className="leading-tight min-w-0">
              <p className="text-sm sm:text-base font-extrabold text-slate-900 truncate">Agani Stores</p>
              <p className="text-[11px] font-semibold text-blue-600 truncate">Skincare & Wellness</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button type="button" onClick={() => { setActiveView('home'); setSelectedCategory('All'); }} className={`active:scale-[0.96] transition text-xs font-bold px-3.5 py-2 rounded-full ${activeView === 'home' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-700 hover:bg-blue-50'}`}>Catalogue</button>
            <button type="button" onClick={() => setActiveView('checkout')} className={`active:scale-[0.96] transition text-xs font-bold px-3 py-2 rounded-full ${activeView === 'checkout' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-800 hover:bg-blue-50'}`}>Checkout ({cartCount})</button>
            {user ? (
              <button type="button" onClick={handleSignOut} className="active:scale-[0.96] transition text-xs font-bold px-3 py-2 rounded-full text-slate-800 hover:bg-blue-50">Log Out</button>
            ) : (
              <button type="button" onClick={() => { setAuthMode('login'); setAuthError(''); setShowAuthModal(true); }} className="active:scale-[0.96] transition text-xs font-bold px-3 py-2 rounded-full text-slate-800 hover:bg-blue-50">Account</button>
            )}
          </div>
        </div>
      </header>
                    <main className="max-w-3xl mx-auto px-3 sm:px-5 py-4 space-y-5">
        <div className="bg-white/90 border border-blue-100 rounded-2xl p-2.5 flex items-center justify-between gap-2 shadow-sm">
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={() => { setActiveView('home'); setSelectedCategory('All'); }} className="active:scale-[0.96] transition w-9 h-9 rounded-xl bg-blue-600 text-white font-bold text-sm flex items-center justify-center">A</button>
            <span className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-900 uppercase whitespace-nowrap">AGANI <span className="text-blue-600">STORE</span></span>
          </div>
          {user ? <WelcomeCartoonBadge isNewUser={isNewUser} currentTimeLabel={currentTimeLabel} userEmail={userEmail} /> : <span className="text-[11px] text-slate-500 font-medium truncate">{currentTimeLabel}</span>}
          <button type="button" onClick={() => { if (!user) { setAuthMode('login'); setShowAuthModal(true); } else { fetchMyOrders(); document.getElementById('order-history-card')?.scrollIntoView({ behavior: 'smooth' }); } }} className="active:scale-[0.96] transition bg-blue-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl whitespace-nowrap shrink-0 shadow-sm">Orders ({myOrders.length})</button>
        </div>

        {activeView === 'checkout' ? (
          <section className="space-y-5">
            <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="text-lg font-bold text-slate-900">Checkout & Payment</h1>
                <button type="button" onClick={() => setActiveView('home')} className="active:scale-[0.96] transition text-xs font-bold text-blue-600 underline">← Back to Catalogue</button>
              </div>
              {cart.length > 0 ? (
                <div className="space-y-2 border-b border-slate-100 pb-4">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl p-2.5 text-xs">
                      <span className="font-semibold text-slate-800 truncate">{item.name}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => updateCartQty(item.id, -1)} className="active:scale-[0.95] transition w-6 h-6 rounded-lg bg-white border border-slate-200 font-bold">-</button>
                        <span className="font-bold px-1">{item.qty}</span>
                        <button type="button" onClick={() => updateCartQty(item.id, 1)} className="active:scale-[0.95] transition w-6 h-6 rounded-lg bg-white border border-slate-200 font-bold">+</button>
                        <span className="font-bold text-blue-700 ml-1">KES {Number(item.price * item.qty).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <p className="text-xs text-slate-500">Your cart is currently empty. Add items from Featured Products below.</p>}
                                                                                                                                                                                                 
                  <form onSubmit={handlePlaceOrder} className="space-y-3 text-xs">
                <input type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Full name" className="w-full border border-slate-200 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-sm outline-none" />
                <input type="tel" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone (e.g. 0712345678)" className="w-full border border-slate-200 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-sm outline-none" />
                <select value={selectedZoneIdx} onChange={(e) => setSelectedZoneIdx(Number(e.target.value))} className="w-full border border-slate-200 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-sm bg-white outline-none">
                  {DELIVERY_ZONES.map((z, idx) => <option key={z.area} value={idx}>{z.area} ({z.hub}) — KES {z.fee}</option>)}
                </select>
                <input type="text" value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder="M-Pesa reference code (optional)" className="w-full border border-slate-200 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-sm outline-none" />
                <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-3 space-y-1">
                  <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>KES {cartSubtotal.toLocaleString()}</span></div>
                  <div className="flex justify-between text-slate-600"><span>Delivery ({activeZone.hub})</span><span>KES {cart.length > 0 ? activeZone.fee : 0}</span></div>
                  <div className="flex justify-between text-sm font-extrabold text-blue-700 pt-1 border-t border-blue-100"><span>Total</span><span>KES {orderTotal.toLocaleString()}</span></div>
                </div>
                {orderNotice.text ? <p className={`text-xs font-semibold ${orderNotice.type === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>{orderNotice.text}</p> : null}
                {user ? (
                  <button type="submit" disabled={placingOrder || cart.length === 0} className="active:scale-[0.97] transition w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm shadow-sm">{placingOrder ? 'Placing Order...' : 'Pay & Place Order'}</button>
                ) : (
                  <button type="button" onClick={() => { setAuthMode('login'); setShowAuthModal(true); }} className="active:scale-[0.97] transition w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-sm shadow-sm">Sign In to Pay & Place Order</button>
                )}
              </form>
            </div>

            <div id="checkout-reviews-section" className="bg-white/95 border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Checkout Item Reviews ({filteredReviews.length})</h2>
                  <p className="text-xs text-slate-500">Leave or read a review for the item you are paying for.</p>
                </div>
                <select value={reviewItemFilter} onChange={(e) => setReviewItemFilter(e.target.value)} className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs bg-white font-semibold"><option value="All">All Items</option>{products.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}</select>
              </div>
              <form onSubmit={handleAddReview} className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
                <input type="text" required value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} placeholder="Your real name" className="border border-slate-200 focus:border-blue-600 rounded-xl px-3 py-2 bg-white outline-none" />
                <select value={reviewItemName} onChange={(e) => { setReviewItemName(e.target.value); setReviewItemFilter(e.target.value); }} className="border border-slate-200 focus:border-blue-600 rounded-xl px-3 py-2 bg-white outline-none">{products.length > 0 ? products.map((p) => <option key={p.id} value={p.name}>Item: {p.name}</option>) : <option value="General Order">Item: General Order</option>}</select>
                <select value={rating} onChange={(e) => setRating(e.target.value)} className="border border-slate-200 focus:border-blue-600 rounded-xl px-3 py-2 bg-white outline-none"><option value={5}>5 Stars (5/5)</option><option value={4}>4 Stars (4/5)</option><option value={3}>3 Stars (3/5)</option></select>
                <input type="text" required value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a short review..." className="border border-slate-200 focus:border-blue-600 rounded-xl px-3 py-2 bg-white outline-none" />
                <button type="submit" disabled={submittingReview} className="active:scale-[0.97] transition bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2 px-3 rounded-xl">{submittingReview ? 'Posting...' : 'Post Review'}</button>
              </form>
              {reviewNotice.text ? <p className={`text-xs font-semibold ${reviewNotice.type === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>{reviewNotice.text}</p> : null}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredReviews.map((rev, i) => {
                  const displayItem = rev.product_name || (String(rev.comment || '').match(/^\[Item:\s*([^\]]+)\]/)?.[1]) || '';
                  const cleanComment = String(rev.comment || '').replace(/^\[Item:\s*[^\]]+\]\s*/, '');
                  return (
                    <div key={rev.id || i} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-1 text-xs">
                      <div className="flex items-center justify-between"><span className="font-bold text-slate-900">{rev.reviewer_name || rev.customer_name || 'Verified Buyer'}</span><span className="text-amber-500">{'★'.repeat(Number(rev.rating) || 5)}</span></div>
                      {displayItem ? <p className="text-[11px] font-semibold text-blue-700">Item: {displayItem}</p> : null}
                      <p className="text-slate-600">{cleanComment}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        ) : activeView === 'product' && selectedProduct ? (
          <section className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
            <button type="button" onClick={() => setActiveView('home')} className="active:scale-[0.96] transition text-xs font-bold text-blue-600 underline">← Back to Featured Products</button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
              <div className="aspect-square rounded-2xl bg-slate-100 overflow-hidden flex items-center justify-center">
                {selectedProduct.image_url ? <img src={selectedProduct.image_url} alt={selectedProduct.name} className="w-full h-full object-cover" /> : <span className="text-xs text-slate-400">No Photo</span>}
              </div>
              <div className="space-y-3">
                {selectedProduct.badge ? <span className="inline-block bg-blue-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-md uppercase">{selectedProduct.badge}</span> : null}
                <h1 className="text-xl font-extrabold text-slate-900">{selectedProduct.name}</h1>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-extrabold text-blue-700">KES {Number(selectedProduct.price || 0).toLocaleString()}</span>
                  {selectedProduct.old_price ? <span className="text-xs text-slate-400 line-through">KES {Number(selectedProduct.old_price).toLocaleString()}</span> : null}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button type="button" onClick={() => setPdpQty((q) => Math.max(1, q - 1))} className="active:scale-[0.95] transition w-8 h-8 rounded-lg border border-slate-200 font-bold">-</button>
                  <span className="text-sm font-bold px-2">{pdpQty}</span>
                  <button type="button" onClick={() => setPdpQty((q) => q + 1)} className="active:scale-[0.95] transition w-8 h-8 rounded-lg border border-slate-200 font-bold">+</button>
                  <button type="button" onClick={() => handleAddToCart(selectedProduct, pdpQty)} className="active:scale-[0.97] transition flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-sm">Add to Cart</button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="rounded-3xl bg-gradient-to-br from-blue-600 via-blue-500 to-sky-400 text-white p-5 sm:p-7 shadow-md space-y-4">
            <span className="inline-block bg-white/20 backdrop-blur-xs text-[10px] sm:text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">FAST HUB DELIVERY • NAIROBI & THIKA</span>
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">Authentic Skincare & Wellness Essentials</h1>
              <p className="text-xs sm:text-sm text-blue-50">Browse side by side, add to cart, and track your orders anytime.</p>
            </div>
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search products..." className="w-full bg-white text-slate-900 placeholder:text-slate-400 rounded-2xl px-4 py-3 text-sm font-medium outline-none shadow-xs" />
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {['All', 'Skincare', 'Supplements', 'Gadgets'].map((cat) => (
                <button key={cat} type="button" onClick={() => setSelectedCategory(cat)} className={`active:scale-[0.96] transition text-xs font-bold px-4 py-2 rounded-full ${selectedCategory === cat ? 'bg-white text-blue-700 shadow-xs' : 'bg-white/20 hover:bg-white/30 text-white'}`}>{cat}</button>
              ))}
            </div>
          </section>
        )}
                  <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">Featured Products ({filteredProducts.length})</h2>
            <button type="button" onClick={() => { if (!user) { setAuthMode('login'); setShowAuthModal(true); } else { fetchMyOrders(); document.getElementById('order-history-card')?.scrollIntoView({ behavior: 'smooth' }); } }} className="active:scale-[0.96] transition text-xs font-bold text-blue-700 underline">View Order History ({myOrders.length})</button>
          </div>
          {loadingProducts && products.length === 0 ? (
            <div className="grid grid-cols-2 gap-3">{[1, 2].map((n) => <div key={n} className="h-64 rounded-2xl bg-white/80 animate-pulse" />)}</div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {filteredProducts.map((product) => (
                <div key={product.id} className="bg-white rounded-2xl border border-blue-100 p-3 shadow-xs flex flex-col justify-between">
                  <div>
                    <div onClick={() => openProductDetail(product)} className="relative aspect-[4/5] rounded-xl bg-slate-50 overflow-hidden cursor-pointer mb-2.5 flex items-center justify-center">
                      {product.image_url ? <img src={product.image_url} alt={product.name} className="w-full h-full object-cover hover:scale-105 transition duration-300" /> : <span className="text-xs text-slate-400">No Photo</span>}
                      {product.badge ? <span className="absolute top-2 left-2 bg-blue-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-md uppercase shadow-xs">{product.badge}</span> : null}
                    </div>
                    <button type="button" onClick={() => openProductDetail(product)} className="active:scale-[0.98] transition text-left text-sm font-bold text-slate-900 line-clamp-1 hover:text-blue-700">{product.name}</button>
                    <p className="text-sm font-extrabold text-blue-700 mt-1">KES {Number(product.price || 0).toLocaleString()}</p>
                    {product.old_price ? <p className="text-xs text-slate-400 line-through">KES {Number(product.old_price).toLocaleString()}</p> : <p className="text-xs text-transparent select-none">-</p>}
                  </div>
                  <button type="button" onClick={() => handleAddToCart(product)} className="active:scale-[0.97] transition mt-2.5 w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 rounded-xl shadow-xs">Add to Cart</button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section id="order-history-card" className="bg-white/95 border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Your Order History & Tracking</h2>
              <p className="text-xs text-slate-500">{user ? `Live status updates for orders placed under ${userEmail}` : 'Sign in to view live order updates.'}</p>
            </div>
            <button type="button" onClick={fetchMyOrders} className="active:scale-[0.96] transition bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold px-3.5 py-2 rounded-xl shrink-0">{loadingMyOrders ? 'Refreshing...' : 'Refresh'}</button>
          </div>
          {myOrders.map((ord) => {
            const st = ord.payment_status || 'pending_mpesa';
            return (
              <div key={ord.id} className="border border-slate-100 rounded-xl p-3 bg-slate-50/60 flex items-center justify-between text-xs">
                <div><p className="font-bold text-slate-900">KES {Number(ord.total_amount || 0).toLocaleString()}</p><p className="text-slate-500">{ord.delivery_area}</p></div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${getOrderStatusBadge(st)}`}>{st.replace('_', ' ')}</span>
              </div>
            );
          })}
        </section>
      </main>

      {showAuthModal && !user ? (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-blue-100 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">{authMode === 'login' ? 'Sign In to Agani Store' : 'Create Account'}</h3>
              <button type="button" onClick={() => setShowAuthModal(false)} className="active:scale-[0.96] transition text-xs text-slate-400 hover:text-slate-700 font-bold">✕</button>
            </div>
            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              <input type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" className="w-full border border-slate-200 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-sm outline-none" />
              <input type="password" required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Password" className="w-full border border-slate-200 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-sm outline-none" />
              {authError ? <p className="text-red-600 font-semibold">{authError}</p> : null}
              <button type="submit" disabled={authSubmitting} className="active:scale-[0.97] transition w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-sm shadow-sm">{authSubmitting ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Register Account'}</button>
            </form>
            <div className="text-center text-xs text-slate-600">
              <button type="button" onClick={() => { setAuthMode((m) => (m === 'login' ? 'register' : 'login')); setAuthError(''); }} className="active:scale-[0.96] transition underline font-semibold text-blue-700">{authMode === 'login' ? 'New customer? Create an account' : 'Already have an account? Sign in'}</button>
            </div>
            <footer className="pt-3 border-t border-slate-100 text-center text-[11px] font-medium text-slate-500">made by Kobiatechnologies®.</footer>
          </div>
        </div>
      ) : null}
    </div>
  );
          }
          
