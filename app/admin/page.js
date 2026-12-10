'use client';

import React, { useState, useEffect, useCallback } from 'react';

const ADMIN_PIN = '2540'; // Change this PIN to whatever your uncle wants

export default function AdminDashboard() {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hubFilter, setHubFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [updatingId, setUpdatingId] = useState(null);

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

  useEffect(() => {
    if (unlocked) {
      fetchOrders();
    }
  }, [unlocked, fetchOrders]);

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
              Enter store PIN to view orders & dispatches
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
            <p className="text-[11px] text-gray-300">Nairobi CBD & Thika Dispatch Manager</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchOrders}
              className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
            <a
              href="/"
              className="bg-gray-700 hover:bg-gray-600 text-white text-xs font-semibold px-3 py-1.5 rounded"
            >
              Storefront
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-4 space-y-4">
        {/* Summary Cards */}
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

        {/* Filters */}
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

        {/* Orders List */}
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
    </div>
  );
      }
                
