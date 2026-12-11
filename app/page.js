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
  const [activeTab, setActiveTab] = useState('shop');
    const [session, setSession] = useState(null);
  const [role, setRole] = useState('CUSTOMER');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryZone, setDeliveryZone] = useState('');
  const [deliverySlot, setDeliverySlot] = useState('Afternoon (12pm - 4pm)');
  const [paymentMethod, setPaymentMethod] = useState('pay_on_delivery');
  const [checkoutMessage, setCheckoutMessage] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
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
    if (maxStock <= 0 || product.in_stock === false) return;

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
    async function handleAddProduct(e) {
    e.preventDefault();
    setAdminMessage('');

    const name = sanitizeText(newProduct.name).trim();
    const category = sanitizeText(newProduct.category || 'Skincare').trim();
    const price = Number(newProduct.price);
    const stockQty = Math.max(0, Math.floor(Number(newProduct.stock_quantity ?? 0)));
    const lowStock = Math.max(0, Math.floor(Number(newProduct.low_stock_threshold ?? 3)));
    const cleanImage = sanitizeUrl(newProduct.image_url);
    const description = sanitizeText(newProduct.description).trim();

    if (!name || !Number.isFinite(price) || price <= 0) {
      setAdminMessage('Enter a valid product name and price.');
      return;
    }

    const { error } = await supabase.from('products').insert({
      name,
      category,
      price,
      stock_quantity: stockQty,
      low_stock_threshold: lowStock,
      in_stock: stockQty > 0,
      image_url: cleanImage || null,
      description: description || null,
    });

    if (error) {
      setAdminMessage(error.message);
    } else {
      setAdminMessage('Product published to storefront.');
      setNewProduct({
        name: '',
        category: 'Skincare',
        price: '',
        stock_quantity: '10',
        low_stock_threshold: '3',
        image_url: '',
        description: '',
      });
      setSelectedCategory('All');
      setActiveTab('shop');
      await loadStorefrontData();
    }
        }
    return (
    <main className="min-h-screen bg-stone-50 text-stone-900 p-4 max-w-5xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-xl font-bold">{sanitizeText(settings.store_name)}</h1>
          {settings.announcement ? (
            <p className="text-xs text-emerald-700">{sanitizeText(settings.announcement)}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              activeTab === 'shop' ? 'bg-stone-900 text-white' : 'bg-white border border-stone-300'
            }`}
          >
            Shop ({products.length})
          </button>
          <button
            type="button"
            onClick={loadStorefrontData}
            className="px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-sm"
          >
            Refresh
          </button>
        </div>
      </header>
                    <section className="space-y-3">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search products..."
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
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
        {filteredProducts.length === 0 ? (
          <p className="text-sm text-stone-600 col-span-full">No products found.</p>
        ) : (
          filteredProducts.map((product) => {
            const stock = Number(product.stock_quantity ?? 0);
            const threshold = Number(product.low_stock_threshold ?? 3);
            const outOfStock = stock <= 0 || product.in_stock === false;
            const safeImg = sanitizeUrl(product.image_url);
                      return (
              <article
                key={product.id}
                className="bg-white rounded-xl border border-stone-200 p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  {safeImg ? (
                    <img
                      src={safeImg}
                      alt={sanitizeText(product.name || 'Product')}
                      className="w-full h-40 object-cover rounded-lg bg-stone-100"
                    />
                  ) : null}
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-base">{sanitizeText(product.name)}</h2>
                    <span className="font-bold text-sm text-emerald-700 shrink-0">
                      {formatKES(product.price)}
                    </span>
                  </div>
                  {product.description ? (
                    <p className="text-xs text-stone-600 line-clamp-2">
                      {sanitizeText(product.description)}
                    </p>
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
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addToCart(product)}
                  className="w-full py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium disabled:bg-stone-300"
                >
                  {outOfStock ? 'Out of Stock' : 'Add to Cart'}
                </button>
              </article>
            );
          })
        )}
      </section>
                        <section className="bg-white rounded-xl border border-stone-200 p-4 space-y-3">
        <h2 className="font-semibold text-base">Cart & Checkout</h2>
        {cart.length === 0 ? (
          <p className="text-sm text-stone-500">Your cart is empty.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {cart.map((item) => (
              <div key={item.product_id} className="flex items-center justify-between gap-2">
                <span>
                  {sanitizeText(item.name)} × {item.quantity}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.product_id, -1)}
                    className="px-2 py-0.5 rounded border"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.product_id, 1)}
                    className="px-2 py-0.5 rounded border"
                  >
                    +
                  </button>
                  <span className="font-medium">
                    {formatKES(Number(item.price) * Number(item.quantity))}
                  </span>
                </div>
              </div>
            ))}
            <p className="text-xs text-stone-600">Subtotal: {formatKES(subtotal)}</p>
            <p className="text-xs text-stone-600">Delivery: {formatKES(deliveryFee)}</p>
            <p className="font-bold pt-1 border-t">Total: {formatKES(grandTotal)}</p>
          </div>
        )}
                            <form onSubmit={handleCheckout} className="space-y-2 pt-2">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="Phone number"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={deliveryZone}
            onChange={(e) => setDeliveryZone(e.target.value)}
            placeholder="Delivery area / zone"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={placingOrder}
            className="w-full py-2.5 rounded-lg bg-stone-900 text-white text-sm font-medium disabled:bg-stone-400"
          >
            {placingOrder ? 'Placing Order...' : 'Place Order'}
          </button>
          {checkoutMessage ? (
            <p className="text-sm text-emerald-700">{checkoutMessage}</p>
          ) : null}
        </form>
      </section>
    </main>
  );
}
