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
    <div className="flex items-center gap-2 bg-[#F7F7F7] border border-[#E5E7EB] rounded-full px-2.5 py-1">
      <div className="w-7 h-7 rounded-full bg-[#121212] flex items-center justify-center shrink-0">
        <svg viewBox="0 0 36 36" className="w-5 h-5" aria-hidden="true">
          <circle cx="18" cy="19" r="10.5" fill="#FEF3C7" />
          <circle cx="14.5" cy="17.5" r="1.6" fill="#121212" />
          <circle cx="21.5" cy="17.5" r="1.6" fill="#121212" />
          <path d="M14.5 22.2 Q18 25.2 21.5 22.2" fill="none" stroke="#121212" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
          <div className="leading-tight min-w-0">
        <p className="text-[10px] font-bold text-[#121212] truncate">{isNewUser ? 'Welcome!' : 'Welcome back!'}</p>
        <p className="text-[9px] font-medium text-[#6D7175] tabular-nums">{currentTimeLabel}</p>
        {userEmail ? <p className="text-[9px] text-[#6D7175] truncate max-w-[105px]">{userEmail}</p> : null}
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
  const [openAccordion, setOpenAccordion] = useState('delivery');
  const [searchOpen, setSearchOpen] = useState(false);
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
    setShowOrdersDrawer(false);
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
      case 'paid': return 'bg-sky-50 text-sky-900 border border-sky-200';
      case 'mpesa_submitted': return 'bg-amber-50 text-amber-900 border border-amber-200';
      case 'dispatched': return 'bg-orange-50 text-orange-900 border border-orange-200';
      case 'delivered': return 'bg-emerald-50 text-emerald-900 border border-emerald-200';
      default: return 'bg-[#F7F7F7] text-[#121212] border border-[#E5E7EB]';
    }
  };
            return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#121212] font-sans">
      {toastMessage ? (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[#121212] text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg">
          {toastMessage}
        </div>
      ) : null}

      <div className="w-full bg-[#121212] text-white text-[11px] sm:text-xs text-center py-2 px-3 tracking-wide">
        Fast Hub Delivery across Kenya • Pay conveniently via M-Pesa
      </div>

      <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <button onClick={() => { setActiveView('home'); setSelectedCategory('All'); }} className="active:scale-[0.97] transition text-base sm:text-lg font-bold tracking-[0.14em] text-[#121212] uppercase">
              AGANI STORE
            </button>
            <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-[#6D7175]">
              {['All', 'Skincare', 'Supplements', 'Gadgets'].map((cat) => (
                <button key={cat} onClick={() => { setSelectedCategory(cat); setActiveView(cat === 'All' ? 'home' : 'collection'); }} className={`active:scale-[0.97] transition hover:text-[#121212] ${selectedCategory === cat ? 'text-[#121212] underline underline-offset-4' : ''}`}>
                  {cat === 'All' ? 'Shop All' : cat}
                </button>
              ))}
              <a href="#reviews-section" className="hover:text-[#121212] transition">Reviews</a>
            </nav>
          </div>
                        <div className="flex items-center gap-2">
            <button onClick={() => setSearchOpen((s) => !s)} className="active:scale-[0.97] transition p-2 rounded-full border border-[#E5E7EB] hover:border-[#121212] text-[#121212]" aria-label="Search">🔍</button>
            {user ? (
              <>
                <div className="hidden sm:block"><WelcomeCartoonBadge isNewUser={isNewUser} currentTimeLabel={currentTimeLabel} userEmail={userEmail} /></div>
                <button onClick={() => { fetchMyOrders(); setShowOrdersDrawer(true); }} className="active:scale-[0.97] transition text-xs font-medium px-3 py-2 rounded-full border border-[#E5E7EB] hover:border-[#121212]">Orders ({myOrders.length})</button>
                <button onClick={handleSignOut} className="active:scale-[0.97] transition text-xs font-medium px-3 py-2 rounded-full bg-[#F7F7F7] hover:bg-[#E5E7EB]">Log Out</button>
              </>
            ) : (
              <button onClick={() => { setAuthMode('login'); setAuthError(''); setShowAuthModal(true); }} className="active:scale-[0.97] transition text-xs font-medium px-3.5 py-2 rounded-full border border-[#E5E7EB] hover:border-[#121212]">Sign In</button>
            )}
            <button onClick={() => setShowCartDrawer(true)} className="active:scale-[0.97] transition text-xs font-medium px-3.5 py-2 rounded-full bg-[#121212] text-white hover:opacity-90">Cart ({cartCount})</button>
          </div>
        </div>
        {searchOpen ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3">
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search skincare, supplements, gadgets..." className="w-full border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3.5 py-2 text-sm outline-none" />
          </div>
        ) : null}
      </header>
                      {activeView === 'checkout' ? (
        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <button onClick={() => setActiveView('home')} className="active:scale-[0.97] transition text-xs font-medium text-[#6D7175] hover:text-[#121212] mb-6 inline-block">← Continue Shopping</button>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form onSubmit={handlePlaceOrder} className="lg:col-span-7 space-y-4 bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-5 sm:p-6">
              <h1 className="text-xl font-semibold tracking-tight">Delivery & M-Pesa Checkout</h1>
              <input type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Full name" className="w-full border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3.5 py-2.5 text-sm outline-none" />
              <input type="tel" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone (e.g. 0712345678)" className="w-full border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3.5 py-2.5 text-sm outline-none" />
              <select value={selectedZoneIdx} onChange={(e) => setSelectedZoneIdx(Number(e.target.value))} className="w-full border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3.5 py-2.5 text-sm bg-white outline-none">
                {DELIVERY_ZONES.map((z, idx) => <option key={z.area} value={idx}>{z.area} ({z.hub}) — KES {z.fee}</option>)}
              </select>
              <div className="bg-[#F7F7F7] border border-[#E5E7EB] rounded-lg p-3.5 text-xs text-[#6D7175] space-y-1">
                <p className="font-semibold text-[#121212]">M-Pesa Payment Instructions</p>
                <p>Pay via M-Pesa to your store Till/Paybill using your phone number, then enter the M-Pesa confirmation code below (optional).</p>
              </div>
              <input type="text" value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder="M-Pesa code (optional)" className="w-full border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3.5 py-2.5 text-sm outline-none" />
              {orderNotice.text ? <p className={`text-xs font-medium ${orderNotice.type === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>{orderNotice.text}</p> : null}
              {user ? (
                <button type="submit" disabled={placingOrder || cart.length === 0} className="active:scale-[0.97] transition w-full bg-[#121212] text-white disabled:opacity-50 py-3 rounded-lg text-sm font-medium">{placingOrder ? 'Placing Order...' : 'Complete Order'}</button>
              ) : (
                <button type="button" onClick={() => { setAuthMode('login'); setShowAuthModal(true); }} className="active:scale-[0.97] transition w-full bg-[#121212] text-white py-3 rounded-lg text-sm font-medium">Sign In to Complete Order</button>
              )}
            </form>
            <aside className="lg:col-span-5 bg-[#F7F7F7] border border-[#E5E7EB] rounded-xl p-5 sm:p-6 h-fit lg:sticky lg:top-24 space-y-4">
              <h2 className="text-base font-semibold">Order Summary</h2>
              {cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 text-xs border-b border-[#E5E7EB] pb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img src={item.image_url || '/placeholder.png'} alt={item.name} className="w-11 h-11 rounded object-cover bg-[#F5F5F5] shrink-0" />
                    <span className="truncate font-medium">{item.qty}x {item.name}</span>
                  </div>
                  <span className="font-semibold shrink-0">KES {Number(item.price * item.qty).toLocaleString()}</span>
                </div>
              ))}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-[#6D7175]"><span>Items Subtotal</span><span>KES {cartSubtotal.toLocaleString()}</span></div>
                <div className="flex justify-between text-[#6D7175]"><span>Delivery ({activeZone.hub})</span><span>KES {cart.length > 0 ? activeZone.fee : 0}</span></div>
                <div className="flex justify-between text-base font-bold text-[#121212] pt-2 border-t border-[#E5E7EB]"><span>Total</span><span>KES {orderTotal.toLocaleString()}</span></div>
              </div>
            </aside>
          </div>
        </main>
      ) : activeView === 'product' && selectedProduct ? (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <button onClick={() => setActiveView('home')} className="active:scale-[0.97] transition text-xs font-medium text-[#6D7175] hover:text-[#121212] mb-6 inline-block">← Back to Shop</button>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div className="aspect-[4/5] rounded-xl bg-[#F5F5F5] overflow-hidden border border-[#E5E7EB]">
              {selectedProduct.image_url ? <img src={selectedProduct.image_url} alt={selectedProduct.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xs text-[#6D7175]">No Photo</div>}
            </div>
            <div className="space-y-4">
              {selectedProduct.badge ? <span className="inline-block text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#F7F7F7] border border-[#E5E7EB]">{selectedProduct.badge}</span> : null}
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{selectedProduct.name}</h1>
              <div className="flex items-center gap-3">
                <span className="text-lg font-semibold">KES {Number(selectedProduct.price || 0).toLocaleString()}</span>
                {selectedProduct.old_price ? <span className="text-sm text-[#6D7175] line-through">KES {Number(selectedProduct.old_price).toLocaleString()}</span> : null}
              </div>
              <div className="flex items-center gap-3 pt-2">
                <div className="inline-flex items-center border border-[#E5E7EB] rounded-lg">
                  <button type="button" onClick={() => setPdpQty((q) => Math.max(1, q - 1))} className="active:scale-[0.97] transition px-3 py-2 text-sm">-</button>
                  <span className="px-3 text-sm font-medium">{pdpQty}</span>
                  <button type="button" onClick={() => setPdpQty((q) => q + 1)} className="active:scale-[0.97] transition px-3 py-2 text-sm">+</button>
                </div>
                <button type="button" onClick={() => handleAddToCart(selectedProduct, pdpQty)} className="active:scale-[0.97] transition flex-1 bg-[#121212] text-white py-2.5 px-5 rounded-lg text-sm font-medium">Add to Cart</button>
              </div>
              <div className="border-t border-[#E5E7EB] pt-3 divide-y divide-[#E5E7EB] text-xs">
                <div>
                  <button type="button" onClick={() => setOpenAccordion((a) => (a === 'delivery' ? '' : 'delivery'))} className="active:scale-[0.97] transition w-full py-3 flex items-center justify-between font-medium">
                    <span>Delivery & Hub Dispatch</span><span>{openAccordion === 'delivery' ? '−' : '+'}</span>
                  </button>
                  {openAccordion === 'delivery' ? <p className="pb-3 text-[#6D7175]">Inside Nairobi KES 150 and Outside Nairobi KES 300 via our dispatch hubs.</p> : null}
                </div>
                <div>
                  <button type="button" onClick={() => setOpenAccordion((a) => (a === 'auth' ? '' : 'auth'))} className="active:scale-[0.97] transition w-full py-3 flex items-center justify-between font-medium">
                    <span>Authenticity Guarantee</span><span>{openAccordion === 'auth' ? '−' : '+'}</span>
                  </button>
                  {openAccordion === 'auth' ? <p className="pb-3 text-[#6D7175]">100% genuine skincare and wellness stock sourced for Agani Store.</p> : null}
                </div>
              </div>
            </div>
          </div>
        </main>
      ) : (
                      <>
          <section className="border-b border-[#E5E7EB] bg-[#F7F7F7]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="space-y-4">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#6D7175]">Inside Nairobi KES 150 • Outside KES 300</p>
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#121212]">Authentic Skincare & Wellness Essentials</h1>
                <p className="text-sm text-[#6D7175]">Editorial essentials with fast hub delivery and live order tracking.</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button onClick={() => { setSelectedCategory('All'); setActiveView('collection'); }} className="active:scale-[0.97] transition bg-[#121212] text-white text-xs sm:text-sm font-medium px-5 py-2.5 rounded-lg">Shop All Products</button>
                  {['Skincare', 'Supplements', 'Gadgets'].map((cat) => (
                    <button key={cat} onClick={() => { setSelectedCategory(cat); setActiveView('collection'); }} className="active:scale-[0.97] transition bg-white border border-[#E5E7EB] hover:border-[#121212] text-xs font-medium px-3.5 py-2 rounded-lg">{cat}</button>
                  ))}
                </div>
              </div>
              <div className="aspect-[4/3] rounded-xl bg-[#F5F5F5] border border-[#E5E7EB] overflow-hidden flex items-center justify-center">
                {products[0]?.image_url ? <img src={products[0].image_url} alt={products[0].name} className="w-full h-full object-cover" /> : <span className="text-xs text-[#6D7175]">Agani Store Collection</span>}
              </div>
            </div>
          </section>

          <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold tracking-tight">{selectedCategory === 'All' ? 'Featured Collection' : selectedCategory} ({filteredProducts.length})</h2>
              {user ? <button onClick={() => { fetchMyOrders(); setShowOrdersDrawer(true); }} className="active:scale-[0.97] transition text-xs font-medium underline text-[#6D7175] hover:text-[#121212]">Order History ({myOrders.length})</button> : null}
            </div>
            {loadingProducts && products.length === 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">{[1, 2, 3, 4].map((n) => <div key={n} className="aspect-[4/5] rounded-lg bg-[#F5F5F5] animate-pulse" />)}</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
                {filteredProducts.map((product) => (
                  <div key={product.id} className="group flex flex-col justify-between">
                    <div>
                      <div onClick={() => openProductDetail(product)} className="relative aspect-[4/5] rounded-lg bg-[#F5F5F5] overflow-hidden cursor-pointer mb-3">
                        {product.image_url ? <img src={product.image_url} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" /> : <div className="w-full h-full flex items-center justify-center text-xs text-[#6D7175]">No Photo</div>}
                        {product.badge ? <span className="absolute top-2.5 left-2.5 bg-white text-[#121212] border border-[#E5E7EB] text-[10px] font-medium px-2 py-0.5 rounded-full">{product.badge}</span> : null}
                      </div>
                      <button type="button" onClick={() => openProductDetail(product)} className="text-left text-sm font-medium text-[#121212] line-clamp-2 hover:underline">{product.name}</button>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm font-semibold text-[#121212]">KES {Number(product.price || 0).toLocaleString()}</span>
                        {product.old_price ? <span className="text-xs text-[#6D7175] line-through">KES {Number(product.old_price).toLocaleString()}</span> : null}
                      </div>
                    </div>
                    <button type="button" onClick={() => handleAddToCart(product)} className="active:scale-[0.97] transition mt-3 w-full py-2 px-3 rounded-lg border border-[#121212] text-xs font-medium text-[#121212] hover:bg-[#121212] hover:text-white">Add to Cart</button>
                  </div>
                ))}
              </div>
            )}
          </main>

          <section id="reviews-section" className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
            <div className="bg-[#F7F7F7] border border-[#E5E7EB] rounded-xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">Customer Reviews ({filteredReviews.length})</h2>
                  <p className="text-xs text-[#6D7175]">Post under a specific item and filter reviews by product.</p>
                </div>
                <select value={reviewItemFilter} onChange={(e) => setReviewItemFilter(e.target.value)} className="border border-[#E5E7EB] rounded-lg px-3 py-1.5 text-xs bg-white font-medium">
                  <option value="All">All Items</option>
                  {products.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
                </select>
              </div>
              <form onSubmit={handleAddReview} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
                <input type="text" required value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} placeholder="Your real name" className="border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3 py-2 bg-white outline-none" />
                <select value={reviewItemName} onChange={(e) => { setReviewItemName(e.target.value); setReviewItemFilter(e.target.value); }} className="border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3 py-2 bg-white outline-none">
                  {products.length > 0 ? products.map((p) => <option key={p.id} value={p.name}>Item: {p.name}</option>) : <option value="General Order">Item: General Order</option>}
                </select>
                <select value={rating} onChange={(e) => setRating(e.target.value)} className="border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3 py-2 bg-white outline-none">
                  <option value={5}>★★★★★ (5/5)</option>
                  <option value={4}>★★★★☆ (4/5)</option>
                  <option value={3}>★★★☆☆ (3/5)</option>
                </select>
                <input type="text" required value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a short review..." className="border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3 py-2 bg-white outline-none" />
                <button type="submit" disabled={submittingReview} className="active:scale-[0.97] transition bg-[#121212] text-white font-medium py-2 px-4 rounded-lg disabled:opacity-50">{submittingReview ? 'Posting...' : 'Post Review'}</button>
              </form>
              {reviewNotice.text ? <p className={`text-xs font-medium ${reviewNotice.type === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>{reviewNotice.text}</p> : null}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredReviews.map((rev, i) => {
                  const displayItem = rev.product_name || (String(rev.comment || '').match(/^\[Item:\s*([^\]]+)\]/)?.[1]) || '';
                  const cleanComment = String(rev.comment || '').replace(/^\[Item:\s*[^\]]+\]\s*/, '');
                  return (
                    <div key={rev.id || i} className="rounded-lg border border-[#E5E7EB] bg-white p-3.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#121212]">{rev.reviewer_name || rev.customer_name || 'Verified Buyer'}</span>
                        <span className="text-amber-500">{'★'.repeat(Number(rev.rating) || 5)}</span>
                      </div>
                      {displayItem ? <p className="text-[11px] font-medium text-[#6D7175]">Item: {displayItem}</p> : null}
                      <p className="text-[#6D7175]">{cleanComment}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}

      <footer className="border-t border-[#E5E7EB] bg-[#F7F7F7] py-10 px-4 sm:px-6 text-xs text-[#6D7175]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div><p className="font-semibold text-[#121212] mb-2">Shop</p><p>Skincare, Supplements & Gadgets</p></div>
          <div><p className="font-semibold text-[#121212] mb-2">Delivery Hubs</p><p>Inside Nairobi KES 150 • Outside Nairobi KES 300</p></div>
          <div><p className="font-semibold text-[#121212] mb-2">Customer Support</p><p>M-Pesa & Order Tracking • made by Kobiatechnologies®.</p></div>
        </div>
      </footer>

      {showOrdersDrawer ? (
        <div className="fixed inset-0 z-40 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div><h3 className="text-base font-semibold">My Order History</h3><p className="text-xs text-[#6D7175]">{userEmail}</p></div>
              <button onClick={() => setShowOrdersDrawer(false)} className="active:scale-[0.97] transition text-xs font-medium px-3 py-1.5 rounded-lg border border-[#E5E7EB]">Close</button>
            </div>
            {myOrders.map((ord) => {
              const st = ord.payment_status || 'pending_mpesa';
              const ordItems = Array.isArray(ord.items) ? ord.items : [];
              return (
                <div key={ord.id} className="border border-[#E5E7EB] rounded-lg p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">KES {Number(ord.total_amount || 0).toLocaleString()}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium uppercase ${getOrderStatusBadge(st)}`}>{st.replace('_', ' ')}</span>
                  </div>
                  <p className="text-[#6D7175]">Zone: <span className="font-medium text-[#121212]">{ord.delivery_area}</span></p>
                  {ordItems.map((it, idx) => <p key={idx} className="text-[#6D7175]">{it.qty || 1}x {it.name}</p>)}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {showCartDrawer ? (
        <div className="fixed inset-0 z-40 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <h3 className="text-base font-semibold">Cart ({cartCount})</h3>
                <button onClick={() => setShowCartDrawer(false)} className="active:scale-[0.97] transition text-xs font-medium px-3 py-1.5 rounded-lg border border-[#E5E7EB]">Close</button>
              </div>
              {cart.length === 0 ? <p className="text-xs text-[#6D7175] py-6 text-center">Your cart is empty.</p> : cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 border border-[#E5E7EB] rounded-lg p-2.5 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.image_url ? <img src={item.image_url} alt={item.name} className="w-11 h-11 rounded object-cover bg-[#F5F5F5] shrink-0" /> : null}
                    <div className="min-w-0">
                      <p className="font-medium truncate">{item.name}</p>
                      <p className="text-[#6D7175]">KES {Number(item.price * item.qty).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => updateCartQty(item.id, -1)} className="active:scale-[0.97] transition w-6 h-6 rounded border border-[#E5E7EB]">-</button>
                    <span className="text-xs font-medium px-1">{item.qty}</span>
                    <button type="button" onClick={() => updateCartQty(item.id, 1)} className="active:scale-[0.97] transition w-6 h-6 rounded border border-[#E5E7EB]">+</button>
                    <button type="button" onClick={() => setCart((prev) => prev.filter((c) => c.id !== item.id))} className="active:scale-[0.97] transition text-[11px] text-red-600 ml-1">Remove</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-[#E5E7EB] pt-4 space-y-3 text-xs">
              <div className="flex justify-between font-semibold text-sm"><span>Subtotal</span><span>KES {cartSubtotal.toLocaleString()}</span></div>
              <button type="button" disabled={cart.length === 0} onClick={() => { setShowCartDrawer(false); setActiveView('checkout'); }} className="active:scale-[0.97] transition w-full bg-[#121212] text-white disabled:opacity-50 py-2.5 rounded-lg font-medium">Proceed to Checkout</button>
            </div>
          </div>
        </div>
      ) : null}

      {showAuthModal && !user ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 border border-[#E5E7EB] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">{authMode === 'login' ? 'Sign In' : 'Create Account'}</h3>
              <button onClick={() => setShowAuthModal(false)} className="active:scale-[0.97] transition text-xs text-[#6D7175]">✕</button>
            </div>
            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              <input type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" className="w-full border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3.5 py-2.5 text-sm outline-none" />
              <input type="password" required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Password" className="w-full border border-[#E5E7EB] focus:border-[#121212] rounded-lg px-3.5 py-2.5 text-sm outline-none" />
              {authError ? <p className="text-red-600 font-medium">{authError}</p> : null}
              <button type="submit" disabled={authSubmitting} className="active:scale-[0.97] transition w-full bg-[#121212] text-white py-2.5 rounded-lg font-medium">{authSubmitting ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Register Account'}</button>
            </form>
            <div className="text-center text-xs text-[#6D7175]">
              <button onClick={() => { setAuthMode((m) => (m === 'login' ? 'register' : 'login')); setAuthError(''); }} className="active:scale-[0.97] transition underline text-[#121212]">{authMode === 'login' ? 'New customer? Create an account' : 'Already have an account? Sign in'}</button>
            </div>
            <footer className="pt-3 border-t border-[#E5E7EB] text-center text-[11px] text-[#6D7175]">made by Kobiatechnologies®.</footer>
          </div>
        </div>
      ) : null}
    </div>
  );
                  }
                  
