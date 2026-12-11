'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import {
  useCart,
  NAIROBI_METRO_AREAS,
  calculateDeliveryFee,
} from '@/context/CartContext';

// Update these two constants with your store's exact M-Pesa & WhatsApp details
const STORE_PAYMENT_DETAILS = {
  mpesaLabel: 'M-Pesa Buy Goods / Send Money',
  mpesaNumber: '0748875338',
  accountName: 'Agani Stores',
  whatsappNumber: '254748875338', // international format without '+'
  whatsappDisplay: '0748 875 338',
};

export default function CheckoutPaymentsPage() {
  const router = useRouter();
  const { cart, updateQty, subtotal, clearCart, hydrated } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [regionType, setRegionType] = useState('nairobi_metro'); // 'nairobi_metro' | 'outside_nairobi'
  const [metroArea, setMetroArea] = useState(NAIROBI_METRO_AREAS[0]);
  const [exactEstate, setExactEstate] = useState('');
  const [deliverySlot, setDeliverySlot] = useState('Afternoon (12pm - 4pm)');
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa / Online Payment');
  const [mpesaCode, setMpesaCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const user = data?.user;
      if (user) {
        if (user.user_metadata?.full_name) setCustomerName(user.user_metadata.full_name);
        if (user.user_metadata?.phone) setCustomerPhone(user.user_metadata.phone);
      }
    });
  }, []);

  const deliveryFee = calculateDeliveryFee(regionType);
  const totalAmount = subtotal + deliveryFee;

  async function handlePlaceOrder(e) {
    e.preventDefault();
    if (cart.length === 0) return;

    setSubmitting(true);
    setErrorMsg('');

    const fullLocation =
      regionType === 'nairobi_metro'
        ? `${metroArea}${exactEstate.trim() ? ` - ${exactEstate.trim()}` : ''}`
        : `Outside Nairobi - ${exactEstate.trim() || 'Upcountry Delivery'}`;

    const paymentSummary = mpesaCode.trim()
      ? `${paymentMethod} (Ref: ${mpesaCode.trim().toUpperCase()})`
      : paymentMethod;

    const orderPayload = {
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      delivery_zone: fullLocation,
      delivery_area: fullLocation,
      delivery_slot: deliverySlot,
      payment_method: paymentSummary,
      items: cart,
      subtotal,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      status: 'pending',
    };

    const { data, error } = await supabase
      .from('orders')
      .insert([orderPayload])
      .select()
      .single();

    if (error) {
      setErrorMsg(error.message);
      setSubmitting(false);
      return;
    }

    // Save receipt details for the Order Received page
    try {
      sessionStorage.setItem(
        'agani_last_order',
        JSON.stringify({
          id: data?.id || 'CONFIRMED',
          ...orderPayload,
        })
      );
    } catch {
      // ignore
    }

    clearCart();
    router.push(`/order-received?id=${data?.id || ''}`);
  }

  if (!hydrated) {
    return (
      <div className="py-12 text-center text-blue-700 font-semibold">
        Loading your cart...
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-md mx-auto py-12 animate-fade-up">
        <div className="rounded-3xl bg-white border border-blue-100 p-8 text-center shadow-sm space-y-4">
          <h1 className="text-xl font-extrabold text-blue-950">
            Your Cart is Empty
          </h1>
          <p className="text-xs text-slate-500">
            Add products from the catalogue before proceeding to payments.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-3 rounded-2xl btn-blue-press font-bold text-sm"
          >
            Back to Products Catalogue
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-blue-950">
            Payments & Delivery
          </h1>
          <p className="text-xs text-slate-600">
            Confirm your items, delivery zone, and payment details
          </p>
        </div>
        <Link
          href="/"
          className="px-3.5 py-2 rounded-xl btn-blue-outline text-xs font-bold"
        >
          + Add More Items
        </Link>
      </div>

      {/* Cart Items Summary */}
      <div className="rounded-3xl bg-white border border-blue-100 p-5 shadow-sm space-y-3">
        <h2 className="font-extrabold text-blue-950 text-sm">Order Items</h2>
        {cart.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-blue-50/60"
          >
            <div>
              <p className="font-bold text-blue-950 text-sm">{item.name}</p>
              <p className="text-xs text-blue-700">
                KES {item.price.toLocaleString()} each
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateQty(item.id, -1)}
                className="w-8 h-8 rounded-full btn-blue-outline font-bold text-sm"
              >
                -
              </button>
              <span className="font-extrabold text-sm w-5 text-center">
                {item.qty}
              </span>
              <button
                type="button"
                onClick={() => updateQty(item.id, 1)}
                className="w-8 h-8 rounded-full btn-blue-press font-bold text-sm"
              >
                +
              </button>
              <span className="font-extrabold text-blue-950 text-sm ml-2">
                KES {(item.price * item.qty).toLocaleString()}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Payment & WhatsApp Information Card */}
      <div className="rounded-3xl animate-blue-hero text-white p-5 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-base">
            💳 Payment & WhatsApp Details
          </h2>
          <span className="px-2.5 py-1 rounded-full bg-white/20 text-[11px] font-bold">
            Fast Confirmation
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-white/15 space-y-1">
            <p className="text-blue-100 font-semibold">
              {STORE_PAYMENT_DETAILS.mpesaLabel}
            </p>
            <p className="text-lg font-extrabold tracking-wide">
              {STORE_PAYMENT_DETAILS.mpesaNumber}
            </p>
            <p className="text-blue-100">
              Name: <strong>{STORE_PAYMENT_DETAILS.accountName}</strong>
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/15 space-y-1">
            <p className="text-blue-100 font-semibold">
              WhatsApp Support & Receipts
            </p>
            <p className="text-lg font-extrabold tracking-wide">
              {STORE_PAYMENT_DETAILS.whatsappDisplay}
            </p>
            <a
              href={`https://wa.me/${STORE_PAYMENT_DETAILS.whatsappNumber}?text=${encodeURIComponent(
                `Hello Agani Stores! I am placing an order worth KES ${totalAmount.toLocaleString()}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-1 px-3 py-1 rounded-xl bg-white text-blue-700 font-bold hover:bg-blue-50 active:scale-95 transition-all"
            >
              Chat on WhatsApp →
            </a>
          </div>
        </div>
      </div>

      {/* Delivery & Payment Form */}
      <form
        onSubmit={handlePlaceOrder}
        className="rounded-3xl bg-white border border-blue-100 p-6 shadow-sm space-y-4"
      >
        <h2 className="font-extrabold text-blue-950 text-base">
          Delivery Zone & Customer Details
        </h2>

        {/* Delivery Zone Selector: KES 100 vs KES 350 */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-blue-950">
            Select Delivery Region
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRegionType('nairobi_metro')}
              className={`p-3.5 rounded-2xl border text-left transition-all active:scale-95 ${
                regionType === 'nairobi_metro'
                  ? 'bg-blue-600 text-white border-blue-600 shadow'
                  : 'bg-blue-50/60 text-blue-950 border-blue-200 hover:bg-blue-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm">
                  Nairobi & Metropolitan
                </span>
                <span className="font-extrabold text-sm">KES 100</span>
              </div>
              <p
                className={`text-[11px] mt-1 ${
                  regionType === 'nairobi_metro'
                    ? 'text-blue-100'
                    : 'text-slate-600'
                }`}
              >
                Nairobi, Rongai, Thika, Juja, Mlolongo, Bypass, Kitengela
              </p>
            </button>

            <button
              type="button"
              onClick={() => setRegionType('outside_nairobi')}
              className={`p-3.5 rounded-2xl border text-left transition-all active:scale-95 ${
                regionType === 'outside_nairobi'
                  ? 'bg-blue-600 text-white border-blue-600 shadow'
                  : 'bg-blue-50/60 text-blue-950 border-blue-200 hover:bg-blue-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm">
                  Outside Nairobi Region
                </span>
                <span className="font-extrabold text-sm">KES 350</span>
              </div>
              <p
                className={`text-[11px] mt-1 ${
                  regionType === 'outside_nairobi'
                    ? 'text-blue-100'
                    : 'text-slate-600'
                }`}
              >
                Mombasa, Nakuru, Kisumu, Eldoret & all other counties
              </p>
            </button>
          </div>
        </div>

        {regionType === 'nairobi_metro' && (
          <div>
            <label className="block text-xs font-bold text-blue-950 mb-1">
              Nairobi / Metropolitan Area
            </label>
            <select
              value={metroArea}
              onChange={(e) => setMetroArea(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {NAIROBI_METRO_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-blue-950 mb-1">
            {regionType === 'nairobi_metro'
              ? 'Exact Estate / Road / Landmark'
              : 'Town / County & Pick-up Stage'}
          </label>
          <input
            type="text"
            required
            value={exactEstate}
            onChange={(e) => setExactEstate(e.target.value)}
            placeholder={
              regionType === 'nairobi_metro'
                ? 'e.g. Tuskys Stage, Ongata Rongai'
                : 'e.g. Mombasa CBD, Nyali'
            }
            className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-blue-950 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your full name"
              className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-blue-950 mb-1">
              Phone / WhatsApp Number
            </label>
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="e.g. 0748875338"
              className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-blue-950 mb-1">
              Preferred Delivery Time
            </label>
            <select
              value={deliverySlot}
              onChange={(e) => setDeliverySlot(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Morning (9am - 12pm)">Morning (9am - 12pm)</option>
              <option value="Afternoon (12pm - 4pm)">Afternoon (12pm - 4pm)</option>
              <option value="Evening (4pm - 7pm)">Evening (4pm - 7pm)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-blue-950 mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="M-Pesa / Online Payment">
                M-Pesa (Pay Now to {STORE_PAYMENT_DETAILS.mpesaNumber})
              </option>
              <option value="Pay on Delivery">Pay on Delivery</option>
            </select>
          </div>
        </div>

        {paymentMethod.includes('M-Pesa') && (
          <div>
            <label className="block text-xs font-bold text-blue-950 mb-1">
              M-Pesa Transaction Code (Optional if paying on delivery)
            </label>
            <input
              type="text"
              value={mpesaCode}
              onChange={(e) => setMpesaCode(e.target.value)}
              placeholder="e.g. SLB89X2K10"
              className="w-full px-4 py-3 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        {/* Totals Breakdown */}
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-700">
            <span>Subtotal</span>
            <span className="font-bold">KES {subtotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-blue-800">
            <span>
              Delivery Fee (
              {regionType === 'nairobi_metro'
                ? 'Nairobi & Metro'
                : 'Outside Nairobi'}
              )
            </span>
            <span className="font-bold">
              KES {deliveryFee.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-base font-extrabold text-blue-950 pt-2 border-t border-blue-200">
            <span>Total Payable</span>
            <span>KES {totalAmount.toLocaleString()}</span>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-3 rounded-xl">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-4 rounded-2xl btn-blue-press font-extrabold text-base"
        >
          {submitting
            ? 'Confirming Order...'
            : `Complete Order • KES ${totalAmount.toLocaleString()}`}
        </button>
      </form>
    </div>
  );
      }
    
