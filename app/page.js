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
    <div className="flex items-center gap-2 bg-gradient-to-r from-blue-50 to-sky-50 border border-blue-200/90 rounded-2xl px-2.5 py-1.5 shadow-xs">
      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-sky-400 flex items-center justify-center shrink-0 animate-bounce shadow-xs">
        <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
          <circle cx="18" cy="19" r="11" fill="#FEF3C7" />
          <circle cx="14.5" cy="17.5" r="1.6" fill="#0F172A" />
          <circle cx="21.5" cy="17.5" r="1.6" fill="#0F172A" />
          <circle cx="12.5" cy="20" r="1.4" fill="#FDA4AF" />
          <circle cx="23.5" cy="20" r="1.4" fill="#FDA4AF" />
          <path d="M14.5 22.2 Q18 25.5 21.5 22.2" fill="none" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M27 11 Q30 8 32 11" fill="none" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
          <div className="leading-tight min-w-0">
        <p className="text-[11px] font-extrabold text-blue-950 truncate">{isNewUser ? 'Welcome!' : 'Welcome back!'}</p>
        <p className="text-[10px] font-semibold text-blue-700 tabular-nums">{currentTimeLabel}</p>
        {userEmail ? <p className="text-[9px] text-slate-500 truncate max-w-[110px]">{userEmail}</p> : null}
      </div>
    </div>
  );
    }
    export default function StorefrontPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const [now, setNow] = useState(() => new Date());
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
  const [cart, setCart] = useState([]);
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedZoneIdx, setSelectedZoneIdx] = useState(0);
  const [paymentRef, setPaymentRef] = useState('');
      const [placingOrder, setPlacingOrder] = useState(false);
  const [orderNotice, setOrderNotice] = useState({ type: '', text: '' });
  const [myOrders, setMyOrders] = useState([]);
  const [loadingMyOrders, setLoadingMyOrders] = useState(false);
  const [showOrdersDrawer, setShowOrdersDrawer] = useState(false);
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
    if (!supabaseUrl || !supabaseKey || !session?.access_token || !user?.id) {
      setMyOrders([]);
      return;
    }
    setLoadingMyOrders(true);
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/orders?user_id=eq.${encodeURIComponent(user.id)}&select=*&order=created_at.desc`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${session.access_token}` },
      });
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
    setShowOrdersDrawer(false);
    showToast('Signed out');
  };
  const handleAddToCart = (product) => {
    setReviewItemName(product.name);
    setReviewItemFilter(product.name);
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) return prev.map((item) => (item.id === product.id ? { ...item, qty: (item.qty || 1) + 1 } : item));
      return [...prev, { id: product.id, name: product.name, price: Number(product.price || 0), image_url: product.image_url || '', qty: 1 }];
    });
    showToast(`Added ${product.name} to cart`);
  };

  const cartCount = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + Number(item.price || 0) * (item.qty || 1), 0);
  const activeZone = DELIVERY_ZONES[selectedZoneIdx] || DELIVERY_ZONES[0];
  const orderTotal = cartSubtotal + (cart.length > 0 ? activeZone.fee : 0);
        const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!user || !session?.access_token) {
      setShowCartDrawer(false);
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
      setOrderNotice({ type: 'success', text: `Order placed! Leave a review for ${firstItemName} below.` });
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
    if (!cleanName || !comment.trim()) {
      setReviewNotice({ type: 'error', text: 'Please enter your name and review comment.' });
      return;
    }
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
      case 'paid': return 'bg-blue-100 text-blue-800';
      case 'mpesa_submitted': return 'bg-amber-100 text-amber-800';
      case 'dispatched': return 'bg-orange-100 text-orange-800';
      case 'delivered': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-slate-100 text-slate-700';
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
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-700 to-sky-500 text-white font-black text-base flex items-center justify-center shadow-xs">A</div>
            <span className="text-sm sm:text-base font-black tracking-tight text-blue-950">
              AGANI <span className="text-blue-600">STORE</span>
            </span>
          </a>

          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
            {user ? (
              <>
                <WelcomeCartoonBadge isNewUser={isNewUser} currentTimeLabel={currentTimeLabel} userEmail={userEmail} />
                <button onClick={() => { fetchMyOrders(); setShowOrdersDrawer(true); }} className="text-[11px] sm:text-xs font-bold px-2.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition shrink-0">
                  Orders ({myOrders.length})
                </button>
                <button onClick={handleSignOut} className="text-[11px] sm:text-xs font-bold px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition shrink-0">
                  Log Out
                </button>
              </>
            ) : (
              <button onClick={() => { setAuthMode('login'); setAuthError(''); setShowAuthModal(true); }} className="text-xs font-bold px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition shrink-0">
                Login / Register
              </button>
            )}
            <button onClick={() => setShowCartDrawer(true)} className="relative text-[11px] sm:text-xs font-extrabold px-3 py-2 rounded-xl bg-blue-950 hover:bg-blue-900 text-white transition shrink-0">
              Cart ({cartCount})
            </button>
          </div>
        </div>
      </header>
              <section className="max-w-6xl mx-auto px-3 sm:px-6 pt-4 pb-2">
        <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 rounded-2xl p-4 sm:p-6 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <span className="inline-block bg-white/15 text-white text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1.5">
                Fast Hub Delivery • Inside Nairobi KES 150 • Outside KES 300
              </span>
              <h1 className="text-lg sm:text-2xl font-black tracking-tight">Authentic Skincare & Wellness Essentials</h1>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5">Browse side by side, add to cart, and track your orders anytime.</p>
            </div>
            <div className="w-full sm:w-64">
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search products..." className="w-full rounded-xl bg-white text-slate-900 placeholder:text-slate-400 px-3.5 py-2 text-xs sm:text-sm font-medium shadow-xs focus:outline-none focus:ring-2 focus:ring-sky-200" />
            </div>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pt-3.5 mt-3.5 border-t border-white/15">
            {['All', 'Skincare', 'Supplements', 'Gadgets'].map((cat) => (
              <button key={cat} onClick={() => setSelectedCategory(cat)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${selectedCategory === cat ? 'bg-white text-blue-700 shadow-xs' : 'bg-white/15 text-white hover:bg-white/25'}`}>
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm sm:text-base font-black text-blue-950">Featured Products ({filteredProducts.length})</h2>
          {user ? (
            <button onClick={() => { fetchMyOrders(); setShowOrdersDrawer(true); }} className="text-xs font-bold text-blue-700 hover:text-blue-800 underline">
              View Order History ({myOrders.length})
            </button>
          ) : null}
        </div>
        {loadingProducts && products.length === 0 ? (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className="h-56 sm:h-64 rounded-xl bg-blue-100/60 animate-pulse border border-blue-100" />)}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-500 border border-blue-100">No products found matching your filter.</div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {filteredProducts.map((product) => (
              <div key={product.id} className="bg-white rounded-xl border border-blue-100 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition duration-200 overflow-hidden flex flex-col justify-between h-full">
                <div>
                  <div className="relative w-full h-28 sm:h-40 bg-blue-50/50 flex items-center justify-center overflow-hidden">
                    {product.image_url ? <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" /> : <span className="text-[10px] font-bold text-slate-400">No Photo</span>}
                    {product.badge ? <span className="absolute top-1.5 left-1.5 bg-blue-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-md uppercase shadow-2xs">{product.badge}</span> : null}
                  </div>
                  <div className="p-2 sm:p-3">
                    <p className="text-[11px] sm:text-xs font-bold text-slate-900 line-clamp-2 min-h-[2rem] sm:min-h-[2.25rem] leading-snug">{product.name}</p>
                  </div>
                </div>
                <div className="px-2 pb-2.5 sm:px-3 sm:pb-3 pt-1.5 border-t border-slate-100 flex flex-col gap-1.5">
                  <div>
                    <p className="text-xs sm:text-sm font-black text-blue-700">KES {Number(product.price || 0).toLocaleString()}</p>
                    {product.old_price ? <p className="text-[10px] text-slate-400 line-through">KES {Number(product.old_price).toLocaleString()}</p> : <p className="text-[10px] text-transparent select-none">0</p>}
                  </div>
                  <button onClick={() => handleAddToCart(product)} className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-[10px] sm:text-xs font-bold py-1.5 sm:py-2 rounded-lg shadow-2xs transition">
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
                <h2 className="text-sm sm:text-base font-black text-blue-950">Your Order History & Tracking</h2>
                <p className="text-xs text-slate-500">Live status updates for orders placed under {userEmail}</p>
              </div>
              <button onClick={fetchMyOrders} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition">
                {loadingMyOrders ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
            {loadingMyOrders && myOrders.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">Loading your orders...</p>
            ) : myOrders.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">You have no orders yet. Add items to your cart to place your first order.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {myOrders.map((ord) => {
                  const st = ord.payment_status || 'pending_mpesa';
                  const ordItems = Array.isArray(ord.items) ? ord.items : [];
                  return (
                    <div key={ord.id} className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-3.5 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-black text-slate-900">KES {Number(ord.total_amount || 0).toLocaleString()}</p>
                          <p className="text-[11px] text-slate-500">{ord.delivery_area || 'Delivery'} • {ord.origin_hub || 'Hub'}</p>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${getOrderStatusBadge(st)}`}>{st.replace('_', ' ')}</span>
                      </div>
                      {ordItems.length > 0 ? (
                        <ul className="space-y-0.5 text-[11px] text-slate-700 border-t border-slate-200/70 pt-2">
                          {ordItems.map((it, idx) => <li key={idx} className="truncate"><span className="font-bold">{it.qty || 1}x</span> {it.name}</li>)}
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

      <section className="max-w-6xl mx-auto px-3 sm:px-6 mt-8">
        <div className="bg-white rounded-2xl border border-blue-100 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-black text-blue-950">Customer Reviews ({filteredReviews.length})</h2>
              <p className="text-xs text-slate-500">Leave a review under a specific ordered item and filter by product.</p>
            </div>
            <select value={reviewItemFilter} onChange={(e) => setReviewItemFilter(e.target.value)} className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs bg-blue-50 font-bold text-blue-950">
              <option value="All">All Items</option>
              {products.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <form onSubmit={handleAddReview} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
            <input type="text" required value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} placeholder="Your real name" className="border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600" />
            <select value={reviewItemName} onChange={(e) => { setReviewItemName(e.target.value); setReviewItemFilter(e.target.value); }} className="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white focus:outline-none focus:border-blue-600">
              {products.length > 0 ? products.map((p) => <option key={p.id} value={p.name}>Item: {p.name}</option>) : <option value="General Order">Item: General Order</option>}
            </select>
            <select value={rating} onChange={(e) => setRating(e.target.value)} className="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white focus:outline-none focus:border-blue-600">
              <option value={5}>★★★★★ (5/5)</option>
              <option value={4}>★★★★☆ (4/5)</option>
              <option value={3}>★★★☆☆ (3/5)</option>
            </select>
            <input type="text" required value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a short review..." className="border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600" />
            <button type="submit" disabled={submittingReview} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold py-2 px-4 rounded-xl text-xs transition">
              {submittingReview ? 'Posting...' : 'Post Review'}
            </button>
          </form>
          {reviewNotice.text ? <p className={`text-xs font-semibold ${reviewNotice.type === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>{reviewNotice.text}</p> : null}
          {loadingReviews && reviews.length === 0 ? (
            <p className="text-xs text-slate-500">Loading reviews...</p>
          ) : filteredReviews.length === 0 ? (
            <p className="text-xs text-slate-500">No reviews for this item yet. Be the first to leave one.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredReviews.map((rev, i) => {
                const displayItem = rev.product_name || (String(rev.comment || '').match(/^\[Item:\s*([^\]]+)\]/)?.[1]) || '';
                const cleanComment = String(rev.comment || '').replace(/^\[Item:\s*[^\]]+\]\s*/, '');
                return (
                  <div key={rev.id || i} className="rounded-xl border border-slate-200/80 bg-blue-50/30 p-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{rev.reviewer_name || rev.customer_name || 'Verified Buyer'}</span>
                      <span className="text-amber-500 font-bold">{'★'.repeat(Number(rev.rating) || 5)}</span>
                    </div>
                    {displayItem ? <p className="text-[10px] font-bold text-blue-700">Item: {displayItem}</p> : null}
                    <p className="text-slate-600">{cleanComment}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
                    {showOrdersDrawer ? (
        <div className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-2xs flex justify-end">
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-blue-950">My Order History</h3>
                <p className="text-xs text-slate-500">{userEmail}</p>
              </div>
              <button onClick={() => setShowOrdersDrawer(false)} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">Close</button>
            </div>
            {myOrders.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No past orders found for your account yet.</p>
            ) : (
              <div className="space-y-3">
                {myOrders.map((ord) => {
                  const st = ord.payment_status || 'pending_mpesa';
                  return (
                    <div key={ord.id} className="border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-blue-950">KES {Number(ord.total_amount || 0).toLocaleString()}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${getOrderStatusBadge(st)}`}>{st.replace('_', ' ')}</span>
                      </div>
                      <p className="text-slate-600">Zone: <span className="font-semibold">{ord.delivery_area}</span></p>
                      <p className="text-slate-600">Hub: <span className="font-semibold">{ord.origin_hub || 'Main Hub'}</span></p>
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
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-blue-950">Cart & Checkout ({cartCount})</h3>
              <button onClick={() => setShowCartDrawer(false)} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">Close</button>
            </div>
            {cart.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">Your cart is empty.</p>
            ) : (
              <div className="space-y-2">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 border border-slate-100 rounded-xl p-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{item.name}</p>
                      <p className="text-blue-700 font-semibold">{item.qty}x • KES {Number(item.price * item.qty).toLocaleString()}</p>
                    </div>
                    <button onClick={() => setCart((prev) => prev.filter((c) => c.id !== item.id))} className="text-[11px] font-bold text-red-600 hover:underline shrink-0">Remove</button>
                  </div>
                ))}
              </div>
            )}
            <form onSubmit={handlePlaceOrder} className="space-y-2.5 border-t border-slate-100 pt-3 text-xs">
              <input type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Full name" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs" />
              <input type="tel" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone (e.g. 0712345678)" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs" />
              <select value={selectedZoneIdx} onChange={(e) => setSelectedZoneIdx(Number(e.target.value))} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white">
                {DELIVERY_ZONES.map((z, idx) => <option key={z.area} value={idx}>{z.area} — KES {z.fee}</option>)}
              </select>
              <input type="text" value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder="M-Pesa code (optional)" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs" />
              <div className="bg-blue-50 rounded-xl p-2.5 space-y-1">
                <div className="flex justify-between"><span>Items Subtotal:</span><span className="font-bold">KES {cartSubtotal.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Delivery ({activeZone.hub}):</span><span className="font-bold">KES {cart.length > 0 ? activeZone.fee : 0}</span></div>
                <div className="flex justify-between text-sm font-black text-blue-950 border-t border-blue-100 pt-1"><span>Total:</span><span>KES {orderTotal.toLocaleString()}</span></div>
              </div>
              {orderNotice.text ? <p className={`text-xs font-semibold ${orderNotice.type === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>{orderNotice.text}</p> : null}
              {user ? (
                <button type="submit" disabled={placingOrder || cart.length === 0} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider">
                  {placingOrder ? 'Placing Order...' : 'Place Order'}
                </button>
              ) : (
                <button type="button" onClick={() => { setShowCartDrawer(false); setAuthMode('login'); setShowAuthModal(true); }} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider">
                  Sign In to Place Order
                </button>
              )}
            </form>
          </div>
        </div>
      ) : null}

      {showAuthModal && !user ? (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-blue-100 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-blue-950">{authMode === 'login' ? 'Sign In to Agani Store' : 'Create Customer Account'}</h3>
              <button onClick={() => setShowAuthModal(false)} className="text-xs font-bold text-slate-400 hover:text-slate-700">✕</button>
            </div>
            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              <input type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600" />
              <input type="password" required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Password" className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600" />
              {authError ? <p className="text-red-600 font-semibold bg-red-50 border border-red-200 rounded-xl p-2.5 text-center">{authError}</p> : null}
              <button type="submit" disabled={authSubmitting} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider">
                {authSubmitting ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Register Account'}
              </button>
            </form>
            <div className="text-center text-xs text-slate-500">
              {authMode === 'login' ? (
                <button onClick={() => { setAuthMode('register'); setAuthError(''); }} className="font-bold text-blue-600 hover:underline">New customer? Create an account</button>
              ) : (
                <button onClick={() => { setAuthMode('login'); setAuthError(''); }} className="font-bold text-blue-600 hover:underline">Already have an account? Sign in</button>
              )}
            </div>
            <footer className="pt-3 border-t border-slate-100 text-center text-[11px] text-slate-400">
              made by Kobiatechnologies®.
            </footer>
          </div>
        </div>
      ) : null}
    </div>
  );
                                    }
                      
