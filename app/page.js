'use client';

import React, { useState, useEffect } from 'react';

const UNCLE_WHATSAPP_NUMBER = '254741245804';
const MPESA_PAYMENT_INFO =
  'M-Pesa Send Money: 0722 550 361 (Douglas Kathurima) — enter your M-Pesa code below or pay on delivery.';

const DEFAULT_PRODUCTS = [
  { id: 'def-1', name: 'Multi Collagen Peptides (454g)', category: 'Supplements', price: 3200, oldPrice: 3800, badge: '-16%', tag: 'Collagen Peptides' },
  { id: 'def-2', name: 'Wins Town Slim Plus Fat Burner', category: 'Supplements', price: 1800, oldPrice: 2200, badge: '-18%', tag: 'Slim Plus' },
  { id: 'def-3', name: 'Wins Town 28 Days Detox Tea', category: 'Supplements', price: 1650, oldPrice: 2000, badge: '-18%', tag: '28 Days Detox' },
  { id: 'def-4', name: 'Wins Town Skin Whitening Pills', category: 'Supplements', price: 2100, oldPrice: 2500, badge: '-16%', tag: 'Whitening Pills' },
  { id: 'def-5', name: 'Wins Town Butt Booster (60 Caps)', category: 'Supplements', price: 2200, oldPrice: 2600, badge: '-15%', tag: 'Butt Booster' },
  { id: 'def-6', name: 'Wins Town Collagen Cranberry Powder', category: 'Supplements', price: 1950, oldPrice: 2300, badge: '-15%', tag: 'Cranberry Powder' },
  { id: 'def-7', name: 'Gluta Master Glutathione + Vit C (1kg)', category: 'Supplements', price: 3500, oldPrice: 4100, badge: '-15%', tag: 'Gluta Master' },
  { id: 'def-8', name: 'Gluta Master Shake Weight Gain (1kg)', category: 'Supplements', price: 3400, oldPrice: 4000, badge: '-15%', tag: 'Weight Gain' },
  { id: 'def-9', name: 'Turmeric Dark Spot Corrector Cream', category: 'Skincare', price: 1200, oldPrice: 1500, badge: '-20%', tag: 'Turmeric Cream' },
  { id: 'def-10', name: 'Vitamin C Brightening Facial Serum', category: 'Skincare', price: 1350, oldPrice: 1700, badge: '-21%', tag: 'Vitamin C Serum' },
  { id: 'def-11', name: 'Kojic Acid & Papaya Whitening Soap', category: 'Skincare', price: 650, oldPrice: 850, badge: '-24%', tag: 'Kojic Soap' },
  { id: 'def-12', name: 'Retinol Anti-Aging Night Moisturizer', category: 'Skincare', price: 1600, oldPrice: 2000, badge: '-20%', tag: 'Retinol Cream' },
  { id: 'def-13', name: 'Hyaluronic Acid Deep Hydration Gel', category: 'Skincare', price: 1400, oldPrice: 1750, badge: '-20%', tag: 'Hyaluronic Gel' },
  { id: 'def-14', name: 'Portable Rechargeable Mini Hand Fan', category: 'Gadgets', price: 950, oldPrice: 1300, badge: '-27%', tag: 'Mini Hand Fan' },
  { id: 'def-15', name: 'LED Selfie Ring Light with Tripod', category: 'Gadgets', price: 1500, oldPrice: 1900, badge: '-21%', tag: 'LED Ring Light' },
  { id: 'def-16', name: 'Wireless Bluetooth Earbuds Pro', category: 'Gadgets', price: 1850, oldPrice: 2400, badge: '-23%', tag: 'Wireless Earbuds' },
  { id: 'def-17', name: 'Digital Smart Body Weight Scale', category: 'Gadgets', price: 2300, oldPrice: 2800, badge: '-18%', tag: 'Smart Scale' },
];

const DELIVERY_ZONES = [
  { id: 'cbd_pickup', label: 'Nairobi CBD Pickup Point', fee: 0 },
  { id: 'thika_town', label: 'Thika Town / Makongeni', fee: 150 },
  { id: 'nairobi_estates', label: 'Nairobi Estates (Westlands, Kilimani, Roysambu, Embakasi)', fee: 250 },
  { id: 'juja_ruiru', label: 'Juja / Ruiru / Kahawa Sukari', fee: 200 },
  { id: 'upcountry', label: 'Upcountry Courier (Mombasa, Kisumu, Nakuru, Eldoret, etc.)', fee: 350 },
];

function mapDbProduct(row) {
  return {
    id: `db-${row.id}`,
    name: row.name || 'Untitled Product',
    category: row.category || 'Supplements',
    price: Number(row.price || 0),
    oldPrice: row.old_price ? Number(row.old_price) : null,
    badge: row.badge || 'NEW',
    tag: row.tag || row.name || 'New Item',
    imageUrl: row.image_url || '',
  };
  }
export default function Home() {
  const [products, setProducts] = useState(DEFAULT_PRODUCTS);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [originHub, setOriginHub] = useState('Nairobi CBD Hub');
  const [zoneId, setZoneId] = useState('cbd_pickup');
  const [mpesaCode, setMpesaCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) return;

    let active = true;
    (async () => {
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
        if (!res.ok) return;
        const rows = await res.json();
        if (active && Array.isArray(rows) && rows.length > 0) {
          const liveItems = rows
            .filter((r) => r.in_stock !== false)
            .map(mapDbProduct);
          setProducts([...liveItems, ...DEFAULT_PRODUCTS]);
        }
      } catch (err) {
        console.error('Failed to fetch live products:', err);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const filtered = products.filter((p) => {
    const matchCat = category === 'All' || p.category === category;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const selectedZone = DELIVERY_ZONES.find((z) => z.id === zoneId) || DELIVERY_ZONES[0];
  const totalAmount = subtotal + (cart.length > 0 ? selectedZone.fee : 0);
  const totalItems = cart.reduce((sum, i) => sum + i.qty, 0);
    const buildWhatsAppLink = (orderData) => {
    const itemsText = (orderData.items || [])
      .map((i) => `- ${i.qty}x ${i.name} (KES ${(i.price * i.qty).toLocaleString()})`)
      .join('%0A');

    const text =
      `*NEW ORDER - AGANI STORES*%0A` +
      `Customer: ${encodeURIComponent(orderData.customer_name)}%0A` +
      `Phone: ${encodeURIComponent(orderData.customer_phone)}%0A` +
      `Dispatch Hub: ${encodeURIComponent(orderData.origin_hub)}%0A` +
      `Delivery Zone: ${encodeURIComponent(orderData.delivery_area)} (KES ${orderData.delivery_fee})%0A` +
      `Items:%0A${itemsText}%0A` +
      `Total: *KES ${Number(orderData.total_amount || 0).toLocaleString()}*%0A` +
      `M-Pesa Ref: ${encodeURIComponent(orderData.payment_reference || 'None')}`;

    return `https://wa.me/${UNCLE_WHATSAPP_NUMBER}?text=${text}`;
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Please enter your name and M-Pesa phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseKey) {
        throw new Error('Missing Supabase environment variables in Vercel.');
      }

      const orderPayload = {
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        origin_hub: originHub,
        delivery_area: selectedZone.label,
        delivery_fee: selectedZone.fee,
        items: cart.map((i) => ({ id: i.id, name: i.name, qty: i.qty, price: i.price })),
        total_amount: totalAmount,
        payment_reference: mpesaCode.trim() || 'Pay on Delivery / Pending',
        payment_status: mpesaCode.trim() ? 'mpesa_submitted' : 'pending_mpesa',
      };

      const res = await fetch(`${supabaseUrl}/rest/v1/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify(orderPayload),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Failed to save order in Supabase.');
      }

      setOrderSuccess(orderPayload);
      setCart([]);
      setMpesaCode('');
    } catch (err) {
      setErrorMsg(err.message || 'Could not submit order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };
  

  const handleQuickWhatsApp = () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Please enter your name and phone number first to send via WhatsApp.');
      return;
    }
    setErrorMsg('');
    const previewOrder = {
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      origin_hub: originHub,
      delivery_area: selectedZone.label,
      delivery_fee: selectedZone.fee,
      items: cart.map((i) => ({ id: i.id, name: i.name, qty: i.qty, price: i.price })),
      total_amount: totalAmount,
      payment_reference: mpesaCode.trim() || 'Pay via M-Pesa / On Delivery',
    };
    window.open(buildWhatsAppLink(previewOrder), '_blank', 'noopener,noreferrer');
  };
    return (
    <div className="min-h-screen bg-gray-100 text-gray-800 font-sans">
      <div className="bg-orange-600 text-white text-xs py-1.5 px-4 flex justify-between items-center">
        <span>Same-Day Dispatch from Nairobi CBD & Thika</span>
        <span className="font-semibold">Call / WhatsApp to Order</span>
      </div>

      <header className="bg-white shadow-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-2xl font-extrabold tracking-tight">
            <span className="text-gray-900">AGANI</span>
            <span className="text-orange-500">STORES</span>
          </div>

          <div className="flex-1 min-w-[200px] max-w-md">
            <input
              type="text"
              placeholder="Search collagen, turmeric, slimming tea, fans..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <button
            onClick={() => {
              setOrderSuccess(null);
              setCartOpen(true);
            }}
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-4 py-2 rounded-md text-sm flex items-center gap-2"
          >
            <span>Cart</span>
            <span className="bg-white text-orange-600 rounded-full px-2 py-0.5 text-xs font-bold">
              {totalItems}
            </span>
          </button>
        </div>

        <div className="max-w-6xl mx-auto px-4 pb-2 flex gap-2 overflow-x-auto">
          {['All', 'Supplements', 'Skincare', 'Gadgets'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                category === cat
                  ? 'bg-orange-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filtered.map((product) => (
            <div
              key={product.id}
              className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative bg-orange-50 h-36 flex items-center justify-center p-3 text-center overflow-hidden">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-orange-600 font-bold text-base">{product.tag}</span>
                  )}
                  <span className="absolute top-2 right-2 bg-orange-100 text-orange-600 text-[11px] font-bold px-1.5 py-0.5 rounded">
                    {product.badge}
                  </span>
                </div>
                <div className="p-3">
                  <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
                    {product.category}
                  </p>
                  <h3 className="text-sm font-semibold text-gray-800 line-clamp-2 mt-0.5">
                    {product.name}
                  </h3>
                  <div className="mt-2">
                    <span className="text-base font-bold text-gray-900">
                      KES {product.price.toLocaleString()}
                    </span>
                    {product.oldPrice ? (
                      <span className="text-xs text-gray-400 line-through ml-2">
                        KES {product.oldPrice.toLocaleString()}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="p-3 pt-0">
                <button
                  onClick={() => addToCart(product)}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs py-2.5 rounded uppercase tracking-wide"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
      {cartOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-5 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center border-b pb-3">
                <h2 className="text-lg font-bold">Your Cart & Checkout</h2>
                <button
                  onClick={() => setCartOpen(false)}
                  className="text-gray-500 hover:text-gray-800 text-sm font-bold px-2 py-1"
                >
                  Close ✕
                </button>
              </div>

              {orderSuccess ? (
                <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-900 space-y-2.5">
                  <p className="font-bold text-base text-green-700">Order Confirmed & Saved!</p>
                  <p>
                    Thank you, <strong>{orderSuccess.customer_name}</strong>. Your order for{' '}
                    <strong>KES {orderSuccess.total_amount.toLocaleString()}</strong> from{' '}
                    <strong>{orderSuccess.origin_hub}</strong> has been recorded.
                  </p>
                  <p className="text-xs text-green-700">
                    Delivery: {orderSuccess.delivery_area}
                  </p>
                  <a
                    href={buildWhatsAppLink(orderSuccess)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded text-xs uppercase"
                  >
                    Send Order Receipt on WhatsApp
                  </a>
                  <button
                    onClick={() => {
                      setOrderSuccess(null);
                      setCartOpen(false);
                    }}
                    className="w-full bg-gray-800 text-white font-bold py-2 rounded text-xs"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <p className="text-gray-500 text-sm mt-8 text-center">Your cart is empty.</p>
              ) : (
                <>
                  <div className="divide-y my-3">
                    {cart.map((item) => (
                      <div key={item.id} className="py-2.5 flex justify-between items-center gap-2">
                        <div className="text-xs">
                          <p className="font-semibold text-gray-800">{item.name}</p>
                          <p className="text-orange-600 font-bold">
                            KES {(item.price * item.qty).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQty(item.id, -1)}
                            className="w-6 h-6 bg-gray-200 rounded font-bold text-xs"
                          >
                            -
                          </button>
                          <span className="text-xs font-bold">{item.qty}</span>
                          <button
                            onClick={() => updateQty(item.id, 1)}
                            className="w-6 h-6 bg-orange-500 text-white rounded font-bold text-xs"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleCheckout} className="space-y-3 border-t pt-3 text-xs">
                    <div>
                      <label className="block font-semibold mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Jane Wanjiku"
                        className="w-full border rounded px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">M-Pesa / WhatsApp Phone *</label>
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="e.g. 0712345678"
                        className="w-full border rounded px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Dispatch From</label>
                      <select
                        value={originHub}
                        onChange={(e) => setOriginHub(e.target.value)}
                        className="w-full border rounded px-3 py-2 bg-white"
                      >
                        <option value="Nairobi CBD Hub">Nairobi CBD Shop</option>
                        <option value="Thika Hub">Thika Town Shop</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Delivery Location</label>
                      <select
                        value={zoneId}
                        onChange={(e) => setZoneId(e.target.value)}
                        className="w-full border rounded px-3 py-2 bg-white"
                      >
                        {DELIVERY_ZONES.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.label} (+KES {z.fee})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="bg-orange-50 border border-orange-200 rounded p-2.5 space-y-1.5">
                      <p className="font-bold text-orange-800">M-Pesa Payment Info</p>
                      <p className="text-[11px] text-gray-700 leading-relaxed">
                        {MPESA_PAYMENT_INFO}
                      </p>
                      <input
                        type="text"
                        value={mpesaCode}
                        onChange={(e) => setMpesaCode(e.target.value)}
                        placeholder="M-Pesa Code e.g. SLK89X21P (Optional)"
                        className="w-full border rounded px-2.5 py-1.5 bg-white uppercase"
                      />
                    </div>

                    <div className="bg-gray-50 p-3 rounded space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span>KES {subtotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Delivery Fee:</span>
                        <span>KES {selectedZone.fee.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between font-bold text-sm border-t pt-1 text-gray-900">
                        <span>Total:</span>
                        <span>KES {totalAmount.toLocaleString()}</span>
                      </div>
                    </div>

                    {errorMsg && (
                      <p className="text-red-600 font-semibold text-xs">{errorMsg}</p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-2.5 rounded text-xs uppercase"
                    >
                      {submitting ? 'Saving Order...' : 'Place Order'}
                    </button>

                    <button
                      type="button"
                      onClick={handleQuickWhatsApp}
                      className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded text-xs uppercase"
                    >
                      Order on WhatsApp
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
                      }
                
                                  
