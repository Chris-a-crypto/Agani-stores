'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const WHATSAPP_NUMBER = '254748875338';

export default function OrderReceivedPage() {
  const [order, setOrder] = useState(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('agani_last_order');
      if (saved) setOrder(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const whatsappMessage = order
    ? `Hello Agani Stores! I have placed Order #${order.id}.\nName: ${
        order.customer_name
      }\nLocation: ${order.delivery_zone}\nTotal: KES ${Number(
        order.total_amount
      ).toLocaleString()}`
    : 'Hello Agani Stores! I just placed an order on your website.';

  return (
    <div className="max-w-lg mx-auto py-8 animate-fade-up">
      <div className="rounded-3xl bg-white border border-blue-100 p-6 sm:p-8 shadow-md text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-full animate-blue-hero text-white flex items-center justify-center text-3xl font-extrabold shadow-lg animate-float-slow">
          ✓
        </div>

        <div className="space-y-1">
          <span className="inline-block px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
            Order Confirmed
          </span>
          <h1 className="text-2xl font-extrabold text-blue-950">
            Order Received!
          </h1>
          <p className="text-xs text-slate-600">
            Thank you for shopping with Agani Stores. We are preparing your package.
          </p>
        </div>

        {order && (
          <div className="text-left p-4 rounded-2xl bg-blue-50 border border-blue-100 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Order Reference</span>
              <span className="font-extrabold text-blue-950">
                #{String(order.id).slice(0, 8).toUpperCase()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Customer</span>
              <span className="font-bold text-blue-950">
                {order.customer_name} ({order.customer_phone})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Delivery Area</span>
              <span className="font-bold text-blue-950 text-right max-w-[60%]">
                {order.delivery_zone}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Delivery Fee</span>
              <span className="font-bold text-blue-800">
                KES {Number(order.delivery_fee).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-blue-200 text-sm">
              <span className="font-bold text-blue-950">Total Amount</span>
              <span className="font-extrabold text-blue-700">
                KES {Number(order.total_amount).toLocaleString()}
              </span>
            </div>
          </div>
        )}

        <div className="space-y-3 pt-2">
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
              whatsappMessage
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full py-3.5 rounded-2xl btn-blue-press font-extrabold text-sm"
          >
            Send Order Confirmation on WhatsApp
          </a>

          <Link
            href="/"
            className="block w-full py-3.5 rounded-2xl btn-blue-outline font-bold text-sm"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
          }
  
