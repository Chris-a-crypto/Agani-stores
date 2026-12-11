'use client';

import React, { useState, useEffect, useCallback } from 'react';

const ADMIN_PIN = '2540'; // Change this PIN to whatever your uncle wants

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
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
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

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const fetchOrders = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/orders?select=*&order=created_at.desc`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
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
  }, [supabaseUrl, supabaseKey]);

  const fetchProducts = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey) return;
    setLoadingProducts(true);
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/products?select=*&order=created_at.desc`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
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
  }, [supabaseUrl, supabaseKey]);

  useEffect(() => {
    if (unlocked) {
      fetchOrders();
      fetchProducts();
    }
  }, [unlocked, fetchOrders, fetchProducts]);

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError('Incorrect PIN. Try again.');
    }
  };

  const updateOrderStatus = async (orderId, nextStatus) => {
    if (!supabaseUrl || !supabaseKey) return;
    setUpdatingId(orderId);
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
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
    if (!supabaseUrl || !supabaseKey) return;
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
              Authorization: `Bearer ${supabaseKey}`,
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
          Authorization: `Bearer ${supabaseKey}`,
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
    if (!supabaseUrl || !supabaseKey) return;
    if (!window.confirm(`Remove "${productName}" from the store?`)) return;

    setDeletingProductId(productId);
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(productId)}`,
        {
          method: 'DELETE',
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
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

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 font-sans">
        <div className="bg-white rounded-xl shadow-md p-6 w-full max-w-sm border border-gray-200">
          <div className="text-center mb-5">
            <div className="text-2xl font-extrabold tracking-tight">
              <span className="text-gray-900">AGANI</span>
              <span className="text-orange-500">ADMIN</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Enter store PIN to manage orders & products
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter PIN (default: 2540)"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-center text-base tracking-widest focus:outline-none focus:border-orange-500"
            />
            {pinError && <p className="text-red-600 text-xs font-semibold text-center">{pinError}</p>}
            <button
              type="submit"
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 rounded-lg text-sm uppercase"
            >
              Unlock Dashboard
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
    <div className="min-h-screen bg-gray-100 text-gray-800 font-sans pb-10">
      <header className="bg-gray-900 text-white sticky top-0 z-20 shadow">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight">
              AGANI <span className="text-orange-400">ADMIN</span>
            </h1>
            <p className="text-[11px] text-gray-300">Nairobi CBD & Thika Store Manager</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                fetchOrders();
                fetchProducts();
              }}
              className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded"
            >
              {loading || loadingProducts ? 'Refreshing...' : 'Refresh'}
            </button>
            <a
              href="/"
              className="bg-gray-700 hover:bg-gray-600 text-white text-xs font-semibold px-3 py-1.5 rounded"
            >
              Storefront
            </a>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 flex border-t border-gray-800 text-xs font-bold">
          <button
            onClick={() => setActiveTab('orders')}
            className={`flex-1 py-2.5 text-center border-b-2 transition ${
              activeTab === 'orders'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`flex-1 py-2.5 text-center border-b-2 transition ${
              activeTab === 'products'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Add / Manage Products ({products.length})
          </button>
        </div>
      </header>

      {activeTab === 'orders' ? (
        <main className="max-w-4xl mx-auto px-4 pt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-lg p-3.5 shadow-sm border border-gray-100">
              <p className="text-[11px] uppercase font-bold text-gray-400">Showing Orders</p>
              <p className="text-xl font-extrabold text-gray-900 mt-0.5">{filteredOrders.length}</p>
            </div>
            <div className="bg-white rounded-lg p-3.5 shadow-sm border border-gray-100">
              <p className="text-[11px] uppercase font-bold text-gray-400">Orders Value</p>
              <p className="text-xl font-extrabold text-orange-600 mt-0.5">
                KES {totalRevenue.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-100 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="font-bold text-gray-500 shrink-0">Hub:</span>
              {['All', 'Nairobi CBD Hub', 'Thika Hub'].map((hub) => (
                <button
                  key={hub}
                  onClick={() => setHubFilter(hub)}
                  className={`px-3 py-1 rounded-full font-semibold whitespace-nowrap ${
                    hubFilter === hub
                      ? 'bg-gray-900 text-white'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {hub}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="font-bold text-gray-500 shrink-0">Status:</span>
              {[
                { id: 'All', label: 'All' },
                { id: 'pending_mpesa', label: 'Pending' },
                { id: 'mpesa_submitted', label: 'M-Pesa Code Sent' },
                { id: 'paid', label: 'Paid' },
                { id: 'dispatched', label: 'Dispatched' },
                { id: 'delivered', label: 'Delivered' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1 rounded-full font-semibold whitespace-nowrap ${
                    statusFilter === st.id
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {loading && orders.length === 0 ? (
            <p className="text-center text-sm text-gray-500 py-8">Loading orders from Supabase...</p>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white rounded-lg p-8 text-center text-sm text-gray-500 shadow-sm">
              No orders match this filter yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order, idx) => {
                const itemsList = Array.isArray(order.items) ? order.items : [];
                const waPhone = formatPhoneForWhatsApp(order.customer_phone);
                const waMessage = encodeURIComponent(
                  `Hello ${order.customer_name}, this is Agani Stores regarding your order of KES ${Number(
                    order.total_amount || 0
                  ).toLocaleString()} (${order.delivery_area}).`
                );

                return (
                  <div
                    key={order.id || idx}
                    className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 space-y-2.5 text-xs"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-bold text-sm text-gray-900">{order.customer_name}</p>
                        <p className="text-gray-600 font-medium">{order.customer_phone}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-extrabold text-sm text-orange-600">
                          KES {Number(order.total_amount || 0).toLocaleString()}
                        </p>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-gray-100 text-gray-800 font-semibold">
                          {order.payment_status || 'pending_mpesa'}
                        </span>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded p-2.5 space-y-1">
                      <p>
                        <span className="font-semibold">Dispatch Hub:</span>{' '}
                        {order.origin_hub || 'Nairobi CBD Hub'}
                      </p>
                      <p>
                        <span className="font-semibold">Delivery Zone:</span>{' '}
                        {order.delivery_area} (Fee: KES {Number(order.delivery_fee || 0)})
                      </p>
                      <p>
                        <span className="font-semibold">M-Pesa Ref:</span>{' '}
                        {order.payment_reference || 'None'}
                      </p>
                    </div>

                    {itemsList.length > 0 && (
                      <div className="border-t pt-2">
                        <p className="font-semibold text-gray-700 mb-1">Items Ordered:</p>
                        <ul className="list-disc list-inside space-y-0.5 text-gray-700">
                          {itemsList.map((item, i) => (
                            <li key={i}>
                              {item.qty}x {item.name} — KES{' '}
                              {Number((item.price || 0) * (item.qty || 1)).toLocaleString()}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 pt-2 border-t">
                      <a
                        href={`tel:${order.customer_phone}`}
                        className="bg-gray-800 text-white font-semibold px-3 py-1.5 rounded"
                      >
                        Call Buyer
                      </a>
                      <a
                        href={`https://wa.me/${waPhone}?text=${waMessage}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-green-600 text-white font-semibold px-3 py-1.5 rounded"
                      >
                        WhatsApp Buyer
                      </a>
                      <button
                        disabled={updatingId === order.id}
                        onClick={() => updateOrderStatus(order.id, 'paid')}
                        className="bg-blue-600 text-white font-semibold px-3 py-1.5 rounded disabled:opacity-50"
                      >
                        Mark Paid
                      </button>
                      <button
                        disabled={updatingId === order.id}
                        onClick={() => updateOrderStatus(order.id, 'dispatched')}
                        className="bg-orange-500 text-white font-semibold px-3 py-1.5 rounded disabled:opacity-50"
                      >
                        Mark Dispatched
                      </button>
                      <button
                        disabled={updatingId === order.id}
                        onClick={() => updateOrderStatus(order.id, 'delivered')}
                        className="bg-emerald-700 text-white font-semibold px-3 py-1.5 rounded disabled:opacity-50"
                      >
                        Mark Delivered
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      ) : (
                        <main className="max-w-4xl mx-auto px-4 pt-4 space-y-4">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
            <h2 className="text-base font-extrabold text-gray-900 mb-1">Add New Product</h2>
            <p className="text-xs text-gray-500 mb-4">
              Photos are automatically compressed so the store loads fast for buyers.
            </p>

            <form onSubmit={handleAddProduct} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Forever Aloe Vera Gel (1L)"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-orange-500"
                  >
                    <option value="Supplements">Supplements</option>
                    <option value="Skincare">Skincare</option>
                    <option value="Gadgets">Gadgets</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Badge (Optional)</label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="e.g. NEW or HOT"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Selling Price (KES) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="e.g. 3800"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Old Price (Optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={oldPrice}
                    onChange={(e) => setOldPrice(e.target.value)}
                    placeholder="e.g. 4500"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Short Benefit / Tag (Optional)
                </label>
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="e.g. Digestion & Immunity Boost"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="bg-gray-50 p-3 rounded-lg border border-dashed border-gray-300 space-y-2">
                <label className="block font-bold text-gray-700">
                  Product Photo (Pick from Phone Gallery)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="block w-full text-xs text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-bold file:bg-orange-500 file:text-white hover:file:bg-orange-600"
                />

                {photoPreview && (
                  <div className="pt-1">
                    <img
                      src={photoPreview}
                      alt="Preview"
                      className="h-24 w-24 object-cover rounded border border-gray-200"
                    />
                  </div>
                )}

                <div className="pt-1">
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                    Or paste image link instead (optional):
                  </label>
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {productNotice.text && (
                <div
                  className={`p-2.5 rounded font-semibold ${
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
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-3 rounded-lg text-sm uppercase tracking-wide"
              >
                {savingProduct ? 'Compressing & Saving Product...' : 'Save & Publish Product'}
              </button>
            </form>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-extrabold text-gray-900">
              Uploaded Store Products ({products.length})
            </h3>

            {loadingProducts && products.length === 0 ? (
              <p className="text-center text-xs text-gray-500 py-6">Loading products...</p>
            ) : products.length === 0 ? (
              <div className="bg-white rounded-lg p-6 text-center text-xs text-gray-500 shadow-sm">
                No uploaded products yet. Use the form above to add your uncle&apos;s first product!
              </div>
            ) : (
              products.map((prod) => (
                <div
                  key={prod.id}
                  className="bg-white rounded-lg p-3 shadow-sm border border-gray-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {prod.image_url ? (
                      <img
                        src={prod.image_url}
                        alt={prod.name}
                        className="w-14 h-14 rounded object-cover border border-gray-100 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-400 shrink-0">
                        No Photo
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-gray-900 truncate">{prod.name}</p>
                      <p className="text-gray-500">{prod.category}</p>
                      <p className="font-extrabold text-orange-600 mt-0.5">
                        KES {Number(prod.price || 0).toLocaleString()}
                        {prod.old_price ? (
                          <span className="text-gray-400 line-through font-normal ml-1.5">
                            KES {Number(prod.old_price).toLocaleString()}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <button
                    disabled={deletingProductId === prod.id}
                    onClick={() => handleDeleteProduct(prod.id, prod.name)}
                    className="bg-red-50 hover:bg-red-100 text-red-600 font-bold px-3 py-1.5 rounded border border-red-200 shrink-0 disabled:opacity-50"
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
                                 
      
                     
