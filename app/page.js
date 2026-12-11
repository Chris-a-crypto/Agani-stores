'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { sanitizeText, sanitizeUrl } from '@/lib/security';

const formatKES = (amount) =>
  `KES ${Number(amount || 0).toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState({
    store_name: 'Agani Stores',
    delivery_fee: 0,
    announcement: '',
  });

  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('shop'); // shop | account | admin

  const [session, setSession] = useState(null);
  const [role, setRole] = useState('CUSTOMER');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMode, setAuthMode] = useState('login'); // login | signup
  const [authMessage, setAuthMessage] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryZone, setDeliveryZone] = useState('');
  const [deliverySlot, setDeliverySlot] = useState('Afternoon (12pm - 4pm)');
  const [paymentMethod, setPaymentMethod] = useState('pay_on_delivery');
  const [checkoutMessage, setCheckoutMessage] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');

  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'Skincare',
    price: '',
    stock_quantity: '10',
    low_stock_threshold: '3',
    image_url: '',
    description: '',
  });
  const [adminMessage, setAdminMessage] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
    async function loadStorefrontData() {
    const [{ data: prodData }, { data: revData }, { data: setData }] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('reviews').select('*').order('created_at', { ascending: false }).limit(20),
      supabase.from('store_settings').select('*').limit(1).maybeSingle(),
    ]);

    if (prodData) setProducts(prodData);
    if (revData) setReviews(revData);
    if (setData) {
      setSettings({
        store_name: setData.store_name || 'Agani Stores',
        delivery_fee: Number(setData.delivery_fee ?? 0),
        announcement: setData.announcement || '',
      });
    }
  }

  async function loadRoleAndOrders(currentSession) {
    if (!currentSession?.user) {
      setRole('CUSTOMER');
      setOrders([]);
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', currentSession.user.id)
      .maybeSingle();

    const userRole = profile?.role || 'CUSTOMER';
    setRole(userRole);

    if (userRole === 'ADMIN' || userRole === 'RIDER') {
      const { data: orderRows } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (orderRows) setOrders(orderRows);
    }
  }

  useEffect(() => {
    loadStorefrontData();

    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session || null);
      loadRoleAndOrders(data?.session || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      loadRoleAndOrders(nextSession);
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.description || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  function addToCart(product) {
    const maxStock = Number(product.stock_quantity ?? 0);
    if (maxStock <= 0) return;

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
          price: Number(product.price),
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
      setCheckoutMessage('Add at least one item to your cart first.');
      return;
    }

    setPlacingOrder(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
                    customer_name :customerName,
                    customer_phone: customerPhone,
          delivery_zone: deliveryZone,
          delivery_slot: deliverySlot,
          payment_method: paymentMethod,
          items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutMessage(data.error || 'Could not place order.');
      } else {
        setCheckoutMessage(`Order #${data.order.id} placed! Total: ${formatKES(data.order.total_amount)}`);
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
    if (authMode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        email: authEmail.trim(),
        password: authPassword,
      });
      if (error) setAuthMessage(error.message);
      else setAuthMessage('Signed in successfully.');
    } else {
      const { error } = await supabase.auth.signUp({
        email: authEmail.trim(),
        password: authPassword,
      });
      if (error) setAuthMessage(error.message);
      else setAuthMessage('Account created! Check your email if confirmation is required.');
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setActiveTab('shop');
  }

  async function handleAddReview(e) {
    e.preventDefault();
    setReviewMessage('');
    const cleanName = sanitizeText(reviewerName, 80);
    const cleanComment = sanitizeText(comment, 400);
    if (!cleanName || !cleanComment) {
      setReviewMessage('Please enter your name and review.');
      return;
    }

    const { error } = await supabase.from('reviews').insert({
      customer_name: cleanName,
      rating: Number(rating) || 5,
      comment: cleanComment,
    });

    if (error) {
      setReviewMessage(error.message);
    } else {
      setReviewMessage('Thank you for your feedback!');
      setReviewerName('');
      setComment('');
      setRating(5);
      await loadStorefrontData();
    }
  }

  async function handleCreateProduct(e){
    e.preventDefault();
    setAdminMessage('');
    const cleanName = sanitizeText(newProduct.name, 120);
    const cleanCat = sanitizeText(newProduct.category, 60) || 'General';
    const cleanDesc = sanitizeText(newProduct.description, 500);
    const cleanUrl = sanitizeUrl(newProduct.image_url);
    const priceNum = Number(newProduct.price);
    const stockNum = Math.max(0, Math.floor(Number(newProduct.stock_quantity || 0)));
    const lowStockNum = Math.max(0, Math.floor(Number(newProduct.low_stock_threshold || 3)));

    if (!cleanName || Number.isNaN(priceNum) || priceNum <= 0) {
      setAdminMessage('Provide a valid product name and price in KES.');
      return;
    }

    const { error } = await supabase.from('products').insert({
      name: cleanName,
      category: cleanCat,
      price: priceNum,
      stock_quantity: stockNum,
      low_stock_threshold: lowStockNum,
      image_url: cleanUrl || null,
      description: cleanDesc,
    });

    if (error) {
      setAdminMessage(error.message);
    } else {
      setAdminMessage('Product added to catalog.');
      setNewProduct({
        name: '',
        category: 'Skincare',
        price: '',
        stock_quantity: '10',
        low_stock_threshold: '3',
        image_url: '',
        description: '',
      });
      await loadStorefrontData();
    }
  }

  async function handleQuickStockUpdate(productId, nextStock) {
    const safeStock = Math.max(0, Math.floor(Number(nextStock)));
    const { error } = await supabase
      .from('products')
      .update({ stock_quantity: safeStock })
      .eq('id', productId);
    if (!error) await loadStorefrontData();
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setAdminMessage('');
    const payload = {
      store_name: sanitizeText(settings.store_name, 100) || 'Agani Stores',
      delivery_fee: Math.max(0, Number(settings.delivery_fee || 0)),
      announcement: sanitizeText(settings.announcement, 240),
    };

    const { data: existing } = await supabase.from('store_settings').select('id').limit(1).maybeSingle();
    const res = existing?.id
      ? await supabase.from('store_settings').update(payload).eq('id', existing.id)
      : await supabase.from('store_settings').insert(payload);

    if (res.error) setAdminMessage(res.error.message);
    else {
      setAdminMessage('Store settings updated.');
      await loadStorefrontData();
    }
  }

  async function handleOrderStatusChange(orderId, status) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    if (!error) await loadRoleAndOrders(session);
  }

  async function handlePasswordUpdate(e) {
    e.preventDefault();
    setPasswordMessage('');
    if (!session?.access_token) {
      setPasswordMessage('Sign in first.');
      return;
    }

    const res = await fetch('/api/admin/password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ newPassword: newAdminPassword }),
    });
    const data = await res.json();
    if (!res.ok) setPasswordMessage(data.error || 'Could not update password.');
    else {
      setPasswordMessage(data.message || 'Password updated.');
      setNewAdminPassword('');
    }
  }

  const lowStockProducts = products.filter(
    (p) => Number(p.stock_quantity ?? 0) <= Number(p.low_stock_threshold ?? 3)
  );
          return (
    <main className="min-h-screen bg-stone-50 text-stone-900 pb-20">
      {settings.announcement ? (
        <div className="bg-emerald-900 text-emerald-50 text-xs sm:text-sm px-4 py-2 text-center">
          {settings.announcement}
        </div>
      ) : null}

      <header className="sticky top-0 z-20 bg-white border-b border-stone-200 px-4 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">{settings.store_name}</h1>
            <p className="text-xs text-stone-500">Delivery Fee: {formatKES(settings.delivery_fee)}</p>
          </div>

          <nav className="flex items-center gap-2 text-xs sm:text-sm">
            <button
              onClick={() => setActiveTab('shop')}
              className={`px-3 py-1.5 rounded-lg font-medium ${
                activeTab === 'shop' ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700'
              }`}
            >
              Shop ({cart.reduce((s, i) => s + i.quantity, 0)})
            </button>
            <button
              onClick={() => setActiveTab('account')}
              className={`px-3 py-1.5 rounded-lg font-medium ${
                activeTab === 'account' ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700'
              }`}
            >
              {session ? 'Account' : 'Sign In'}
            </button>
            {(role === 'ADMIN' || role === 'RIDER') && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-3 py-1.5 rounded-lg font-medium ${
                  activeTab === 'admin' ? 'bg-emerald-700 text-white' : 'bg-emerald-50 text-emerald-800'
                }`}
              >
                {role === 'ADMIN' ? 'Admin' : 'Rider'}
              </button>
            )}
          </nav>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 pt-5 space-y-8">
        {activeTab === 'shop' && (
          <>
            <section className="flex flex-col sm:flex-row gap-3">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              />
              <div className="flex gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap ${
                      selectedCategory === cat
                        ? 'bg-stone-900 text-white'
                        : 'bg-white border border-stone-300 text-stone-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((product) => {
                const stock = Number(product.stock_quantity ?? 0);
                const threshold = Number(product.low_stock_threshold ?? 3);
                const outOfStock = stock <= 0;
                return (
                  <article
                    key={product.id}
                    className="bg-white rounded-xl border border-stone-200 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      {product.image_url ? (
                        <img
                          src={sanitizeUrl(product.image_url)}
                          alt={product.name}
                          className="w-full h-40 object-cover rounded-lg bg-stone-100"
                        />
                      ) : null}
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-semibold text-base">{product.name}</h2>
                        <span className="font-bold text-sm text-emerald-800 whitespace-nowrap">
                          {formatKES(product.price)}
                        </span>
                      </div>
                      {product.description ? (
                        <p className="text-xs text-stone-600 line-clamp-2">{product.description}</p>
                      ) : null}
                      <p className="text-xs text-stone-500">
                        {outOfStock
                          ? 'Out of stock'
                          : stock <= threshold
                          ? `Low stock: ${stock} left`
                          : `In stock: ${stock}`}
                      </p>
                    </div>

                    <button
                      disabled={outOfStock}
                      onClick={() => addToCart(product)}
                      className="w-full rounded-lg bg-stone-900 text-white py-2 text-sm font-medium disabled:bg-stone-300"
                    >
                      {outOfStock ? 'Sold Out' : 'Add to Cart'}
                    </button>
                  </article>
                );
              })}
            </section>

            <section className="bg-white rounded-xl border border-stone-200 p-4 sm:p-6 space-y-4">
              <h2 className="text-lg font-bold">Checkout & Delivery</h2>
              {cart.length === 0 ? (
                <p className="text-sm text-stone-500">Your cart is currently empty.</p>
              ) : (
                <div className="space-y-2 border-b border-stone-100 pb-4">
                  {cart.map((item) => (
                    <div key={item.product_id} className="flex items-center justify-between text-sm">
                      <div>
                        <span className="font-medium">{item.name}</span>
                        <span className="text-stone-500 ml-2">
                          ({formatKES(item.price)} each)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product_id, -1)}
                          className="px-2 py-0.5 rounded bg-stone-100 font-bold"
                        >
                          -
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product_id, 1)}
                          className="px-2 py-0.5 rounded bg-stone-100 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 text-sm space-y-1">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatKES(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Delivery</span>
                      <span>{formatKES(deliveryFee)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-base">
                      <span>Total</span>
                      <span>{formatKES(grandTotal)}</span>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleCheckout} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone number (e.g. 07...)"
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <input
                  value={deliveryZone}
                  onChange={(e) => setDeliveryZone(e.target.value)}
                  placeholder="Delivery area / estate"
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <select
                  value={deliverySlot}
                  onChange={(e) => setDeliverySlot(e.target.value)}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="Morning (8am - 12pm)">Morning (8am - 12pm)</option>
                  <option value="Afternoon (12pm - 4pm)">Afternoon (12pm - 4pm)</option>
                  <option value="Evening (4pm - 8pm)">Evening (4pm - 8pm)</option>
                </select>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white sm:col-span-2"
                >
                  <option value="pay_on_delivery">Pay on Delivery (Cash / M-Pesa on arrival)</option>
                  <option value="mpesa_prompt">M-Pesa / Online Checkout</option>
                </select>
                <button
                  type="submit"
                  disabled={placingOrder}
                  className="sm:col-span-2 rounded-lg bg-emerald-700 text-white py-2.5 text-sm font-semibold disabled:bg-stone-400"
                >
                  {placingOrder ? 'Placing Order...' : `Place Order (${formatKES(grandTotal)})`}
                </button>
              </form>
              {checkoutMessage ? (
                <p className="text-sm font-medium text-emerald-800">{checkoutMessage}</p>
              ) : null}
            </section>

            <section className="bg-white rounded-xl border border-stone-200 p-4 sm:p-6 space-y-4">
              <h2 className="text-lg font-bold">Customer Reviews & Feedback</h2>
              <form onSubmit={handleAddReview} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="Your name"
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value={5}>5 Stars - Excellent</option>
                  <option value={4}>4 Stars - Good</option>
                  <option value={3}>3 Stars - Fair</option>
                  <option value={2}>2 Stars - Poor</option>
                  <option value={1}>1 Star - Bad</option>
                </select>
                <input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your feedback..."
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="sm:col-span-3 rounded-lg bg-stone-900 text-white py-2 text-sm font-medium"
                >
                  Submit Review
                </button>
              </form>
              {reviewMessage ? <p className="text-xs text-emerald-700">{reviewMessage}</p> : null}

              <div className="space-y-2 pt-2">
                {reviews.map((r) => (
                  <div key={r.id} className="border-t border-stone-100 pt-2 text-sm">
                    <div className="flex justify-between font-medium">
                      <span>{r.customer_name}</span>
                      <span>{'★'.repeat(Number(r.rating) || 5)}</span>
                    </div>
                    <p className="text-stone-600 text-xs mt-0.5">{r.comment}</p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
        {activeTab === 'account' && (
          <section className="max-w-md mx-auto bg-white rounded-xl border border-stone-200 p-5 space-y-4">
            {session ? (
              <div className="space-y-3">
                <h2 className="text-lg font-bold">Account Details</h2>
                <p className="text-sm text-stone-700">Email: {session.user.email}</p>
                <p className="text-sm text-stone-700">Role: {role}</p>
                <button
                  onClick={handleSignOut}
                  className="w-full rounded-lg bg-stone-900 text-white py-2 text-sm font-medium"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-3">
                <h2 className="text-lg font-bold">
                  {authMode === 'login' ? 'Sign In' : 'Create Account'}
                </h2>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-emerald-700 text-white py-2 text-sm font-semibold"
                >
                  {authMode === 'login' ? 'Sign In' : 'Sign Up'}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                  className="w-full text-xs text-stone-600 underline"
                >
                  {authMode === 'login'
                    ? 'Need an account? Sign up'
                    : 'Already have an account? Sign in'}
                </button>
                {authMessage ? <p className="text-xs text-emerald-800">{authMessage}</p> : null}
              </form>
            )}
          </section>
        )}

        {activeTab === 'admin' && (role === 'ADMIN' || role === 'RIDER') && (
          <div className="space-y-6">
            {adminMessage ? (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2 text-sm text-emerald-900">
                {adminMessage}
              </div>
            ) : null}

            {role === 'ADMIN' && lowStockProducts.length > 0 && (
              <section className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-1">
                <h2 className="font-bold text-amber-900 text-sm">Low Stock Alerts</h2>
                {lowStockProducts.map((p) => (
                  <p key={p.id} className="text-xs text-amber-800">
                    {p.name}: {p.stock_quantity} left (threshold: {p.low_stock_threshold ?? 3})
                  </p>
                ))}
              </section>
            )}

            <section className="bg-white rounded-xl border border-stone-200 p-4 sm:p-6 space-y-3">
              <h2 className="text-lg font-bold">Orders ({orders.length})</h2>
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="border border-stone-200 rounded-lg p-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold">
                        Order #{order.id} — {order.customer_name} ({order.customer_phone})
                      </p>
                      <p className="text-xs text-stone-600">
                        Zone: {order.delivery_zone || 'N/A'} | Slot: {order.delivery_slot || 'N/A'} |
                        Total: {formatKES(order.total_amount)}
                      </p>
                    </div>
                    <select
                      value={order.status || 'pending'}
                      onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs bg-white"
                    >
                      <option value="pending">pending</option>
                      <option value="confirmed">confirmed</option>
                      <option value="out_for_delivery">out_for_delivery</option>
                      <option value="delivered">delivered</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </div>
                ))}
              </div>
            </section>

            {role === 'ADMIN' && (
              <>
                <section className="bg-white rounded-xl border border-stone-200 p-4 sm:p-6 space-y-4">
                  <h2 className="text-lg font-bold">Add New Product</h2>
                  <form onSubmit={handleCreateProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      value={newProduct.name}
                      onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                      placeholder="Product name"
                      className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <input
                      value={newProduct.category}
                      onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                      placeholder="Category (e.g. Skincare)"
                      className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      type="number"
                      value={newProduct.price}
                      onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                      placeholder="Price in KES"
                      className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      value={newProduct.stock_quantity}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, stock_quantity: e.target.value })
                      }
                      placeholder="Initial stock quantity"
                      className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      value={newProduct.low_stock_threshold}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, low_stock_threshold: e.target.value })
                      }
                      placeholder="Low stock alert threshold"
                      className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <input
                      value={newProduct.image_url}
                      onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
                      placeholder="Image URL (https://...)"
                      className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <textarea
                      value={newProduct.description}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, description: e.target.value })
                      }
                      placeholder="Short description"
                      rows={2}
                      className="sm:col-span-2 rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 rounded-lg bg-stone-900 text-white py-2 text-sm font-semibold"
                    >
                      Save Product
                    </button>
                  </form>

                  <div className="pt-3 border-t border-stone-100 space-y-2">
                    <h3 className="text-sm font-semibold">Quick Stock Adjustment</h3>
                    {products.map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-sm py-1">
                        <span className="truncate pr-2">
                          {p.name} ({formatKES(p.price)})
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickStockUpdate(p.id, Number(p.stock_quantity || 0) - 1)
                            }
                            className="px-2 py-0.5 rounded bg-stone-100 font-bold"
                          >
                            -
                          </button>
                          <span className="w-8 text-center">{p.stock_quantity ?? 0}</span>
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickStockUpdate(p.id, Number(p.stock_quantity || 0) + 1)
                            }
                            className="px-2 py-0.5 rounded bg-stone-100 font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-white rounded-xl border border-stone-200 p-4 sm:p-6 space-y-3">
                  <h2 className="text-lg font-bold">Store Settings & Delivery Fee</h2>
                  <form onSubmit={handleSaveSettings} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      value={settings.store_name}
                      onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                      placeholder="Store name"
                      className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      value={settings.delivery_fee}
                      onChange={(e) => setSettings({ ...settings, delivery_fee: e.target.value })}
                      placeholder="Delivery fee (KES)"
                      className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <input
                      value={settings.announcement}
                      onChange={(e) => setSettings({ ...settings, announcement: e.target.value })}
                      placeholder="Top banner announcement (optional)"
                      className="sm:col-span-2 rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 rounded-lg bg-emerald-700 text-white py-2 text-sm font-semibold"
                    >
                      Save Store Settings
                    </button>
                  </form>
                </section>

                <section className="bg-white rounded-xl border border-stone-200 p-4 sm:p-6 space-y-3">
                  <h2 className="text-lg font-bold">Admin Password Security</h2>
                  <form onSubmit={handlePasswordUpdate} className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="password"
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      placeholder="New strong password (8+ chars, A-z, 0-9)"
                      className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-stone-900 text-white px-4 py-2 text-sm font-semibold"
                    >
                      Update Password
                    </button>
                  </form>
                  {passwordMessage ? (
                    <p className="text-xs text-emerald-800">{passwordMessage}</p>
                  ) : null}
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
                    }
                                      
                             
