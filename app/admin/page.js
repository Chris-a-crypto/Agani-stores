'use client';

import React, { useState, useEffect, useCallback } from 'react';

const ALLOWED_ADMINS = ['chriskobia17@gmail.com','douglasrukunga2@gmail.com',
  'aganiafrica@gmail.com',];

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
export default function AdminDashboard() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Auth state
  const [session, setSession] = useState(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'products'

  // Orders state
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hubFilter, setHubFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [updatingId, setUpdatingId] = useState(null);
    // Products state
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState(null);
  const [productNotice, setProductNotice] = useState({ type: '', text: '' });

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Supplements');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [badge, setBadge] = useState('NEW');
  const [tag, setTag] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const userEmail = session?.user?.email?.toLowerCase() || '';
  const isAuthorizedAdmin = Boolean(session?.access_token) && ALLOWED_ADMINS.includes(userEmail);
  const bearerToken = session?.access_token || supabaseKey;
    const fetchOrders = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey || !isAuthorizedAdmin) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/orders?select=*&order=created_at.desc`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );
      if (res.ok) {
        const data = await res.json();
        setOrders(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
    }
  }, [supabaseUrl, supabaseKey, isAuthorizedAdmin, session]);
      const fetchProducts = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey) return;
    setLoadingProducts(true);
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/products?select=*&order=created_at.desc`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${bearerToken}`,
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
  }, [supabaseUrl, supabaseKey, bearerToken]);

  useEffect(() => {
    if (isAuthorizedAdmin) {
      fetchOrders();
      fetchProducts();
    }
  }, [isAuthorizedAdmin, fetchOrders, fetchProducts]);
    const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!supabaseUrl || !supabaseKey) {
      setAuthError('Missing Supabase environment variables.');
      return;
    }

    setSigningIn(true);
    setAuthError('');

    try {
      const cleanEmail = emailInput.trim().toLowerCase();
      const res = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseKey,
        },
        body: JSON.stringify({
          email: cleanEmail,
          password: passwordInput,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error_description || data.msg || 'Invalid email or password.');
      }

      const signedInEmail = (data.user?.email || cleanEmail).toLowerCase();
      if (!ALLOWED_ADMINS.includes(signedInEmail)) {
        setAuthError('This account is not authorized for admin access.');
        return;
      }

      setSession(data);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err.message || 'Sign in failed.');
    } finally {
      setSigningIn(false);
    }
  };
    const handleLogout = () => {
    setSession(null);
    setOrders([]);
  };

  const updateOrderStatus = async (orderId, nextStatus) => {
    if (!supabaseUrl || !supabaseKey || !isAuthorizedAdmin) return;
    setUpdatingId(orderId);
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            apikey: supabaseKey,
            Authorization: `Bearer ${session.access_token}`,
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({ payment_status: nextStatus }),
        }
      );
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, payment_status: nextStatus } : o))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };
       const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!supabaseUrl || !supabaseKey || !isAuthorizedAdmin) {
      setProductNotice({ type: 'error', text: 'Please sign in as admin first.' });
      return;
    }
    if (!name.trim() || !price) {
      setProductNotice({ type: 'error', text: 'Please enter product name and price.' });
      return;
    }

    setSavingProduct(true);
    setProductNotice({ type: '', text: '' });

    try {
      let finalImageUrl = imageUrlInput.trim();

      if (photoFile) {
        const compressed = await compressImage(photoFile);
        const uploadPath = encodeURIComponent(compressed.name);
        const uploadRes = await fetch(
          `${supabaseUrl}/storage/v1/object/product-images/${uploadPath}`,
          {
            method: 'POST',
            headers: {
              apikey: supabaseKey,
              Authorization: `Bearer ${session.access_token}`,
              'Content-Type': 'image/jpeg',
              'x-upsert': 'false',
            },
            body: compressed,
          }
        );

        if (!uploadRes.ok) {
          const errText = await uploadRes.text();
          throw new Error(`Photo upload failed: ${errText}`);
        }

        finalImageUrl = `${supabaseUrl}/storage/v1/object/public/product-images/${uploadPath}`;
      }
            const payload = {
        name: name.trim(),
        category: category || 'Supplements',
        price: Number(price),
        old_price: oldPrice ? Number(oldPrice) : null,
        badge: badge.trim() || 'NEW',
        tag: tag.trim() || null,
        image_url: finalImageUrl,
        in_stock: true,
      };

      const insertRes = await fetch(`${supabaseUrl}/rest/v1/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseKey,
          Authorization: `Bearer ${session.access_token}`,
          Prefer: 'return=representation',
        },
        body: JSON.stringify(payload),
      });

      if (!insertRes.ok) {
        const errText = await insertRes.text();
        throw new Error(`Save failed: ${errText}`);
      }

      const created = await insertRes.json();
      if (Array.isArray(created) && created[0]) {
        setProducts((prev) => [created[0], ...prev]);
      } else {
        fetchProducts();
      }

      setName('');
      setPrice('');
      setOldPrice('');
      setBadge('NEW');
      setTag('');
      setImageUrlInput('');
      setPhotoFile(null);
      setPhotoPreview('');
      setProductNotice({ type: 'success', text: 'Product added! It is now live on the store.' });
    } catch (err) {
      setProductNotice({
        type: 'error',
        text: err.message || 'Could not add product. Check connection and try again.',
      });
    } finally {
      setSavingProduct(false);
    }
  };
    const handleDeleteProduct = async (productId, productName) => {
    if (!supabaseUrl || !supabaseKey || !isAuthorizedAdmin) return;
    if (!window.confirm(`Remove "${productName}" from the store?`)) return;

    setDeletingProductId(productId);
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(productId)}`,
        {
          method: 'DELETE',
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== productId));
      }
    } finally {
      setDeletingProductId(null);
    }
  };

  const formatPhoneForWhatsApp = (phone) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.startsWith('0')) return `254${digits.slice(1)}`;
    if (digits.startsWith('254')) return digits;
    return `254${digits}`;
  };

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-blue-50 text-blue-700 ring-1 ring-blue-200';
      case 'mpesa_submitted':
        return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200';
      case 'dispatched':
        return 'bg-orange-50 text-orange-700 ring-1 ring-orange-200';
      case 'delivered':
        return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200';
      default:
        return 'bg-slate-100 text-slate-700 ring-1 ring-slate-200';
    }
  };
    if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 flex items-center justify-center p-4 font-sans">
        <div className="bg-white/95 backdrop-blur rounded-2xl shadow-2xl p-7 w-full max-w-sm border border-slate-200/80">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 text-white font-black text-xl shadow-md shadow-orange-500/30 mb-3">
              A
            </div>
            <div className="text-2xl font-black tracking-tight">
              <span className="text-slate-900">AGANI</span>
              <span className="text-orange-500">ADMIN</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Sign in with your verified Supabase admin credentials
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="williamsamoei@gmail.com"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition"
              />
            </div>

            {authError && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-xs font-semibold rounded-xl px-3 py-2 text-center">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-60 text-white font-bold py-3 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-orange-500/25 transition active:scale-[0.99]"
            >
              {signingIn ? 'Verifying Session...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
    }
      const filteredOrders = orders.filter((o) => {
    const matchHub = hubFilter === 'All' || o.origin_hub === hubFilter;
    const currentStatus = o.payment_status || 'pending_mpesa';
    const matchStatus = statusFilter === 'All' || currentStatus === statusFilter;
    return matchHub && matchStatus;
  });

  const totalRevenue = filteredOrders.reduce(
    (sum, o) => sum + Number(o.total_amount || 0),
    0
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-12">
      <header className="bg-slate-900/95 backdrop-blur-md text-white sticky top-0 z-20 shadow-lg border-b border-slate-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center font-black text-sm text-white shrink-0">
              A
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black tracking-tight leading-tight">
                AGANI <span className="text-orange-400">ADMIN</span>
              </h1>
              <p className="text-[11px] text-slate-400 truncate">{userEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                fetchOrders();
                fetchProducts();
              }}
              className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm transition active:scale-95"
            >
              {loading || loadingProducts ? 'Syncing...' : 'Refresh'}
            </button>
            <a
              href="/"
              className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg transition"
            >
              Store
            </a>
            <button
              onClick={handleLogout}
              className="bg-slate-800/70 hover:bg-red-950/60 hover:text-red-300 border border-slate-700 text-slate-300 text-xs font-semibold px-3 py-1.5 rounded-lg transition"
            >
              Log out
            </button>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 flex border-t border-slate-800/80 text-xs font-bold">
          <button
            onClick={() => setActiveTab('orders')}
            className={`flex-1 py-3 text-center border-b-2 transition ${
              activeTab === 'orders'
                ? 'border-orange-500 text-orange-400 bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`flex-1 py-3 text-center border-b-2 transition ${
              activeTab === 'products'
                ? 'border-orange-500 text-orange-400 bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Products ({products.length})
          </button>
        </div>
      </header>
      {activeTab === 'orders' ? (
        <main className="max-w-4xl mx-auto px-4 pt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/70">
              <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                Showing Orders
              </p>
              <p className="text-2xl font-black text-slate-900 mt-1">{filteredOrders.length}</p>
            </div>
            <div className="bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl p-4 shadow-sm text-white">
              <p className="text-[11px] uppercase tracking-wider font-bold text-orange-100">
                Orders Value
              </p>
              <p className="text-xl sm:text-2xl font-black mt-1">
                KES {totalRevenue.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-200/70 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="font-bold text-slate-500 shrink-0">Hub:</span>
              {['All', 'Nairobi CBD Hub', 'Thika Hub'].map((hub) => (
                <button
                  key={hub}
                  onClick={() => setHubFilter(hub)}
                  className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition ${
                    hubFilter === hub
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  {hub}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="font-bold text-slate-500 shrink-0">Status:</span>
              {[
                { id: 'All', label: 'All' },
                { id: 'pending_mpesa', label: 'Pending' },
                { id: 'mpesa_submitted', label: 'M-Pesa Sent' },
                { id: 'paid', label: 'Paid' },
                { id: 'dispatched', label: 'Dispatched' },
                { id: 'delivered', label: 'Delivered' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition ${
                    statusFilter === st.id
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
                      {loading && orders.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 shadow-sm border border-slate-200/70">
              Loading orders from Supabase...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 shadow-sm border border-slate-200/70">
              No orders match this filter yet.
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredOrders.map((order, idx) => {
                const itemsList = Array.isArray(order.items) ? order.items : [];
                const waPhone = formatPhoneForWhatsApp(order.customer_phone);
                const waMessage = encodeURIComponent(
                  `Hello ${order.customer_name}, this is Agani Stores regarding your order of KES ${Number(
                    order.total_amount || 0
                  ).toLocaleString()} (${order.delivery_area}).`
                );
                const currentStatus = order.payment_status || 'pending_mpesa';

                return (
                  <div
                    key={order.id || idx}
                    className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80 space-y-3 text-xs transition hover:shadow-md"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-extrabold text-sm text-slate-900">
                          {order.customer_name}
                        </p>
                        <p className="text-slate-500 font-medium mt-0.5">{order.customer_phone}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-sm text-orange-600">
                          KES {Number(order.total_amount || 0).toLocaleString()}
                        </p>
                        <span
                          className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getStatusBadgeStyle(
                            currentStatus
                          )}`}
                        >
                          {currentStatus.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                                        <div className="bg-slate-50 rounded-xl p-3 space-y-1 border border-slate-100">
                      <p className="text-slate-700">
                        <span className="font-bold text-slate-900">Dispatch Hub:</span>{' '}
                        {order.origin_hub || 'Nairobi CBD Hub'}
                      </p>
                      <p className="text-slate-700">
                        <span className="font-bold text-slate-900">Delivery Zone:</span>{' '}
                        {order.delivery_area} (Fee: KES {Number(order.delivery_fee || 0)})
                      </p>
                      <p className="text-slate-700">
                        <span className="font-bold text-slate-900">M-Pesa Ref:</span>{' '}
                        <span className="font-mono font-semibold text-slate-800">
                          {order.payment_reference || 'None'}
                        </span>
                      </p>
                    </div>

                    {itemsList.length > 0 && (
                      <div className="border-t border-slate-100 pt-2.5">
                        <p className="font-bold text-slate-700 mb-1">Items Ordered:</p>
                        <ul className="list-disc list-inside space-y-0.5 text-slate-600">
                          {itemsList.map((item, i) => (
                            <li key={i}>
                              <span className="font-semibold text-slate-800">{item.qty}x</span>{' '}
                              {item.name} — KES{' '}
                              {Number((item.price || 0) * (item.qty || 1)).toLocaleString()}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 pt-2.5 border-t border-slate-100">
                      <a
                        href={`tel:${order.customer_phone}`}
                        className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-3 py-1.5 rounded-lg transition"
                      >
                        Call
                      </a>
                      <a
                        href={`https://wa.me/${waPhone}?text=${waMessage}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg transition"
                      >
                        WhatsApp
                      </a>
                      <button
                        disabled={updatingId === order.id}
                        onClick={() => updateOrderStatus(order.id, 'paid')}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-lg disabled:opacity-50 transition"
                      >
                        Paid
                      </button>
                      <button
                        disabled={updatingId === order.id}
                        onClick={() => updateOrderStatus(order.id, 'dispatched')}
                        className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-3 py-1.5 rounded-lg disabled:opacity-50 transition"
                      >
                        Dispatched
                      </button>
                      <button
                        disabled={updatingId === order.id}
                        onClick={() => updateOrderStatus(order.id, 'delivered')}
                        className="bg-teal-700 hover:bg-teal-800 text-white font-bold px-3 py-1.5 rounded-lg disabled:opacity-50 transition"
                      >
                        Delivered
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
                  ) : (
        <main className="max-w-4xl mx-auto px-4 pt-5 space-y-5">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80">
            <h2 className="text-base font-black text-slate-900">Add New Product</h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Photos are automatically compressed so the store loads fast on mobile data.
            </p>

            <form onSubmit={handleAddProduct} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Forever Aloe Vera Gel (1L)"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500 transition"
                  >
                    <option value="Supplements">Supplements</option>
                    <option value="Skincare">Skincare</option>
                    <option value="Gadgets">Gadgets</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Badge (Optional)</label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="e.g. NEW or HOT"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500 transition"
                  />
                </div>
              </div>
                                 <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Selling Price (KES) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="e.g. 3800"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500 transition"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Old Price (Optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={oldPrice}
                    onChange={(e) => setOldPrice(e.target.value)}
                    placeholder="e.g. 4500"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Short Benefit / Tag (Optional)
                </label>
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="e.g. Digestion & Immunity Boost"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500 transition"
                />
              </div>
                                 <div className="bg-slate-50 p-3.5 rounded-xl border border-dashed border-slate-300 space-y-2.5">
                <label className="block font-bold text-slate-700">
                  Product Photo (Pick from Phone Gallery)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-orange-500 file:text-white hover:file:bg-orange-600 transition"
                />

                {photoPreview && (
                  <div className="pt-1">
                    <img
                      src={photoPreview}
                      alt="Preview"
                      className="h-24 w-24 object-cover rounded-xl border border-slate-200 shadow-sm"
                    />
                  </div>
                )}

                <div className="pt-1">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Or paste image link instead (optional):
                  </label>
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {productNotice.text && (
                <div
                  className={`p-3 rounded-xl font-semibold ${
                    productNotice.type === 'error'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {productNotice.text}
                </div>
              )}

              <button
                type="submit"
                disabled={savingProduct}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-orange-500/20 transition active:scale-[0.99]"
              >
                {savingProduct ? 'Compressing & Saving Product...' : 'Save & Publish Product'}
              </button>
            </form>
          </div>
                    
          <div className="space-y-3">
            <h3 className="text-sm font-black text-slate-900 px-0.5">
              Uploaded Store Products ({products.length})
            </h3>

            {loadingProducts && products.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-6">Loading products...</p>
            ) : products.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 shadow-sm border border-slate-200/70">
                No uploaded products yet. Use the form above to add your first product!
              </div>
            ) : (
              products.map((prod) => (
                <div
                  key={prod.id}
                  className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-200/80 flex items-center justify-between gap-3 text-xs transition hover:shadow-md"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {prod.image_url ? (
                      <img
                        src={prod.image_url}
                        alt={prod.name}
                        className="w-14 h-14 rounded-xl object-cover border border-slate-100 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0">
                        No Photo
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-extrabold text-sm text-slate-900 truncate">{prod.name}</p>
                      <p className="text-slate-500">{prod.category}</p>
                      <p className="font-black text-orange-600 mt-0.5">
                        KES {Number(prod.price || 0).toLocaleString()}
                        {prod.old_price ? (
                          <span className="text-slate-400 line-through font-normal ml-1.5">
                            KES {Number(prod.old_price).toLocaleString()}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <button
                    disabled={deletingProductId === prod.id}
                    onClick={() => handleDeleteProduct(prod.id, prod.name)}
                    className="bg-red-50 hover:bg-red-100 text-red-600 font-bold px-3.5 py-2 rounded-xl border border-red-200 shrink-0 disabled:opacity-50 transition"
                  >
                    {deletingProductId === prod.id ? '...' : 'Delete'}
                  </button>
                </div>
              ))
            )}
          </div>
        </main>
      )}
    </div>
  );
                  }
              
