"use client";
import React, { useState } from "react";
import { ShoppingCart, Search, MapPin, Plus, Minus, X, CheckCircle, Phone } from "lucide-react";

const INITIAL_PRODUCTS = [
  { id: 1, name: "Multi Collagen Peptides (454g)", category: "Supplements", price: 3200, oldPrice: 3800, badge: "-16%", img: "https://placehold.co/300x300/fff7ed/f68b1e?text=Collagen+Peptides" },
  { id: 2, name: "Wins Town Slim Plus Fat Burner", category: "Supplements", price: 1800, oldPrice: 2200, badge: "-18%", img: "https://placehold.co/300x300/fff7ed/f68b1e?text=Slim+Plus" },
  { id: 3, name: "Wins Town 28 Days Detox Plus", category: "Supplements", price: 1650, oldPrice: 2000, badge: "-17%", img: "https://placehold.co/300x300/fff7ed/f68b1e?text=28+Days+Detox" },
  { id: 4, name: "Wins Town Skin Whitening Pills", category: "Supplements", price: 2100, oldPrice: 2500, badge: "-16%", img: "https://placehold.co/300x300/fff7ed/f68b1e?text=Whitening+Pills" },
  { id: 5, name: "Wins Town Butt Booster (60 Caps)", category: "Supplements", price: 2200, oldPrice: 2600, badge: "-15%", img: "https://placehold.co/300x300/fff7ed/f68b1e?text=Butt+Booster" },
  { id: 6, name: "Wins Town Collagen Cranberry Powder", category: "Supplements", price: 1950, oldPrice: 2300, badge: "-15%", img: "https://placehold.co/300x300/fff7ed/f68b1e?text=Cranberry+Powder" },
  { id: 7, name: "Gluta Master Glutathione + VC (1kg)", category: "Supplements", price: 3500, oldPrice: 4200, badge: "-17%", img: "https://placehold.co/300x300/fff7ed/f68b1e?text=Gluta+Master" },
  { id: 8, name: "Gluta Master Shake Weight Gain (1kg)", category: "Supplements", price: 3400, oldPrice: 4000, badge: "-15%", img: "https://placehold.co/300x300/fff7ed/f68b1e?text=Weight+Gain" },
  { id: 9, name: "Agani Tummy Slimming Tea", category: "Supplements", price: 1200, oldPrice: 1500, badge: "-20%", img: "https://placehold.co/300x300/fff7ed/f68b1e?text=Agani+Tea" },
  { id: 10, name: "White Horse Omega 3 Fish Oil (120s)", category: "Supplements", price: 1850, oldPrice: 2200, badge: "-16%", img: "https://placehold.co/300x300/fff7ed/f68b1e?text=Omega+3" },
  { id: 11, name: "TWG Turmeric+ Vitamin C Face Cream", category: "Skincare", price: 1100, oldPrice: 1400, badge: "-21%", img: "https://placehold.co/300x300/fef2f2/ea580c?text=TWG+Turmeric" },
  { id: 12, name: "Beastieus C30 Vitamin C Serum (30ml)", category: "Skincare", price: 1350, oldPrice: 1700, badge: "-20%", img: "https://placehold.co/300x300/fef2f2/ea580c?text=C30+Serum" },
  { id: 13, name: "Roushun Turmeric Powder Mask", category: "Skincare", price: 950, oldPrice: 1200, badge: "-21%", img: "https://placehold.co/300x300/fef2f2/ea580c?text=Roushun+Powder" },
  { id: 14, name: "Roushun Vitamin C + Turmeric Cream", category: "Skincare", price: 1050, oldPrice: 1300, badge: "-19%", img: "https://placehold.co/300x300/fef2f2/ea580c?text=Roushun+Cream" },
  { id: 15, name: "Dr. Rashel Brightening Sheet Mask", category: "Skincare", price: 350, oldPrice: 500, badge: "-30%", img: "https://placehold.co/300x300/fef2f2/ea580c?text=Sheet+Mask" },
  { id: 16, name: "Luna Ocean Breeze Shower Gel (400ml)", category: "Skincare", price: 850, oldPrice: 1100, badge: "-23%", img: "https://placehold.co/300x300/fef2f2/ea580c?text=Luna+Shower+Gel" },
  { id: 17, name: "Portable 3-Speed Handheld Mini Fan", category: "Gadgets", price: 900, oldPrice: 1250, badge: "-28%", img: "https://placehold.co/300x300/f3e8ff/7e22ce?text=Mini+Fan" },
];

const DELIVERY_ZONES = [
  { id: "cbd-pick", hub: "Nairobi CBD", label: "Nairobi CBD Pickup / Rider (1-3 hrs)", fee: 150 },
  { id: "cbd-est", hub: "Nairobi CBD", label: "Nairobi Estates (Same Day)", fee: 300 },
  { id: "thika-town", hub: "Thika", label: "Thika Town & Makongeni (1-2 hrs)", fee: 150 },
  { id: "thika-road", hub: "Thika", label: "Juja / Ruiru / Kahawa Sukari (Same Day)", fee: 250 },
  { id: "upcountry", hub: "Nairobi CBD", label: "Upcountry Courier / Matatu (Next Day)", fee: 450 },
];

export default function StoreFront() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedZone, setSelectedZone] = useState(DELIVERY_ZONES[0]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [orderPlaced, setOrderPlaced] = useState(false);

  const filteredProducts = INITIAL_PRODUCTS.filter((p) => {
    const matchesCat = category === "All" || p.category === category;
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: Math.max(0, item.qty + delta) } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const grandTotal = subtotal > 0 ? subtotal + selectedZone.fee : 0;

  const handleCheckout = (e) => {
    e.preventDefault();
    if (!customerName || !customerPhone) return;
    setOrderPlaced(true);
  };

  return (
    <div className="min-h-screen pb-16">
      {/* Top Jumia Orange Header */}
      <header className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="bg-jumia text-white text-xs py-1.5 px-3 flex justify-between items-center font-medium">
          <span className="flex items-center gap-1"><MapPin size={14} /> Dispatching from Nairobi CBD & Thika</span>
          <span>Same-Day Delivery</span>
        </div>

        <div className="max-w-5xl mx-auto px-3 py-3 flex items-center justify-between gap-3">
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900">
            UNCLE<span className="text-jumia">MART</span>
          </h1>

          <button
            onClick={() => { setCartOpen(true); setOrderPlaced(false); }}
            className="relative bg-jumia text-white px-3 py-2 rounded-lg flex items-center gap-2 font-semibold text-sm shadow"
          >
            <ShoppingCart size={18} />
            <span>Cart</span>
            {totalCount > 0 && (
              <span className="bg-gray-900 text-white text-xs rounded-full px-1.5 py-0.5">
                {totalCount}
              </span>
            )}
          </button>
        </div>

        {/* Search Bar */}
        <div className="max-w-5xl mx-auto px-3 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search collagen, turmeric, slimming tea, fan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-jumia"
            />
          </div>

          {/* Category Pills */}
          <div className="flex gap-2 overflow-x-auto pt-3 no-scrollbar">
            {["All", "Supplements", "Skincare", "Gadgets"].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                  category === cat ? "bg-jumia text-white" : "bg-gray-100 text-gray-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Product Grid */}
      <main className="max-w-5xl mx-auto px-3 pt-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {filteredProducts.map((product) => (
            <div key={product.id} className="bg-white rounded-lg shadow-sm overflow-hidden flex flex-col justify-between border border-gray-100">
              <div className="relative">
                <img src={product.img} alt={product.name} className="w-full h-40 object-cover" />
                <span className="absolute top-2 right-2 bg-orange-100 text-jumia text-xs font-bold px-1.5 py-0.5 rounded">
                  {product.badge}
                </span>
              </div>

              <div className="p-2.5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] text-gray-400 uppercase font-semibold">{product.category}</p>
                  <h2 className="text-xs sm:text-sm font-medium text-gray-800 line-clamp-2 mt-0.5">{product.name}</h2>
                  <div className="mt-2">
                    <span className="text-sm sm:text-base font-bold text-gray-900">KES {product.price.toLocaleString()}</span>
                    <span className="block text-xs text-gray-400 line-through">KES {product.oldPrice.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  onClick={() => addToCart(product)}
                  className="mt-3 w-full bg-jumia active:bg-jumiaDark text-white text-xs font-bold py-2.5 rounded shadow-sm uppercase tracking-wide"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Mobile Slide-Over Cart & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between overflow-y-auto p-4">
            <div>
              <div className="flex items-center justify-between border-b pb-3">
                <h2 className="text-lg font-bold">Your Cart ({totalCount})</h2>
                <button onClick={() => setCartOpen(false)} className="p-1 text-gray-500">
                  <X size={24} />
                </button>
              </div>

              {orderPlaced ? (
                <div className="py-10 text-center space-y-3">
                  <CheckCircle className="mx-auto text-green-600" size={48} />
                  <h3 className="text-lg font-bold">Frontend Checkout Ready!</h3>
                  <p className="text-sm text-gray-600">
                    Next step: we will connect Supabase & M-Pesa STK Push so <b>{customerPhone}</b> receives the payment prompt automatically.
                  </p>
                  <button
                    onClick={() => { setCart([]); setCartOpen(false); setOrderPlaced(false); }}
                    className="mt-4 bg-jumia text-white px-6 py-2.5 rounded-lg font-bold text-sm"
                  >
                    Back to Shop
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <p className="text-center text-gray-500 py-12 text-sm">Your cart is empty. Add items from the shop!</p>
              ) : (
                <div className="space-y-4 mt-4">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between border-b pb-3">
                      <div className="pr-2">
                        <p className="text-sm font-semibold text-gray-800">{item.name}</p>
                        <p className="text-xs text-jumia font-bold">KES {(item.price * item.qty).toLocaleString()}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateQty(item.id, -1)} className="p-1 bg-gray-100 rounded"><Minus size={14} /></button>
                        <span className="text-sm font-bold w-5 text-center">{item.qty}</span>
                        <button onClick={() => updateQty(item.id, 1)} className="p-1 bg-jumia text-white rounded"><Plus size={14} /></button>
                      </div>
                    </div>
                  ))}

                  {/* Delivery Zone Selector (Nairobi CBD or Thika) */}
                  <div className="bg-orange-50 p-3 rounded-lg space-y-2">
                    <label className="block text-xs font-bold text-gray-700 uppercase">
                      Select Dispatch & Delivery Zone
                    </label>
                    <select
                      value={selectedZone.id}
                      onChange={(e) => setSelectedZone(DELIVERY_ZONES.find((z) => z.id === e.target.value))}
                      className="w-full p-2.5 bg-white border border-gray-300 rounded text-xs font-medium"
                    >
                      {DELIVERY_ZONES.map((zone) => (
                        <option key={zone.id} value={zone.id}>
                          [{zone.hub}] {zone.label} — KES {zone.fee}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Customer Info Form */}
                  <form onSubmit={handleCheckout} className="space-y-3 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Jane Wanjiku"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full p-2.5 border rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">M-Pesa Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-3 text-gray-400" size={16} />
                        <input
                          type="tel"
                          required
                          placeholder="0712345678"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 border rounded-lg text-sm"
                        />
                      </div>
                    </div>

                    <div className="border-t pt-3 space-y-1 text-sm">
                      <div className="flex justify-between text-gray-600">
                        <span>Subtotal</span>
                        <span>KES {subtotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-gray-600">
                        <span>Delivery ({selectedZone.hub})</span>
                        <span>KES {selectedZone.fee.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-base font-extrabold text-gray-900 pt-1">
                        <span>Total to Pay</span>
                        <span className="text-jumia">KES {grandTotal.toLocaleString()}</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-jumia text-white font-bold py-3 rounded-lg shadow text-sm uppercase tracking-wide"
                    >
                      Proceed to M-Pesa Payment
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
              }
