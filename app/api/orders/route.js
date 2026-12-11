import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkRateLimit, sanitizeText } from '@/lib/security';

function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Server Supabase configuration is missing.');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function POST(req) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const limit = checkRateLimit(`orders:${ip}`, 15, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many order requests. Try again in ${limit.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const customerName = sanitizeText(body?.customer_name, 120);
    const customerPhone = sanitizeText(body?.customer_phone, 40);
    const deliveryZone = sanitizeText(body?.delivery_zone, 120);
    const deliverySlot = sanitizeText(body?.delivery_slot, 120);
    const paymentMethod = sanitizeText(body?.payment_method, 40) || 'pay_on_delivery';
    const items = Array.isArray(body?.items) ? body.items : [];

    if (!customerName || !customerPhone || items.length === 0) {
      return NextResponse.json(
        { error: 'Customer name, phone number, and at least one item are required.' },
        { status: 400 }
      );
    }

    const supabaseAdmin = getAdminSupabase();

    // Load store settings for delivery fee if needed
    const { data: settings } = await supabaseAdmin
      .from('store_settings')
      .select('delivery_fee')
      .limit(1)
      .maybeSingle();

    const deliveryFee = Number(settings?.delivery_fee ?? 0);

    // Fetch current product prices and stock from database (never trust client prices)
    const productIds = [...new Set(items.map((i) => i?.product_id).filter(Boolean))];
    if (productIds.length === 0) {
      return NextResponse.json({ error: 'Invalid cart items.' }, { status: 400 });
    }

    const { data: dbProducts, error: productsError } = await supabaseAdmin
      .from('products')
      .select('id, name, price, stock_quantity')
      .in('id', productIds);

    if (productsError || !dbProducts || dbProducts.length === 0) {
      return NextResponse.json({ error: 'Could not verify products.' }, { status: 400 });
    }

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    let subtotal = 0;
    const verifiedItems = [];

    for (const rawItem of items) {
      const qty = Math.floor(Number(rawItem?.quantity ?? 0));
      const product = productMap.get(rawItem?.product_id);
      if (!product || qty < 1) {
        return NextResponse.json({ error: 'Invalid product or quantity.' }, { status: 400 });
      }
      const currentStock = Number(product.stock_quantity ?? 0);
      if (currentStock < qty) {
        return NextResponse.json(
          { error: `Insufficient stock for ${product.name}. Available: ${currentStock}.` },
          { status: 409 }
        );
      }
      const unitPrice = Number(product.price ?? 0);
      subtotal += unitPrice * qty;
      verifiedItems.push({
        product_id: product.id,
        name: product.name,
        quantity: qty,
        unit_price: unitPrice,
        next_stock: currentStock - qty,
      });
    }

    const totalAmount = subtotal + deliveryFee;

    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .insert({
        customer_name: customerName,
        customer_phone: customerPhone,
        delivery_zone: deliveryZone,
        delivery_slot: deliverySlot,
        payment_method: paymentMethod,
        delivery_fee: deliveryFee,
        subtotal,
        total_amount: totalAmount,
        status: 'pending',
        items: verifiedItems,
      })
      .select()
      .single();

    if (orderError) {
      return NextResponse.json({ error: orderError.message || 'Failed to place order.' }, { status: 500 });
    }

    // Decrement product stock safely
    for (const item of verifiedItems) {
      await supabaseAdmin
        .from('products')
        .update({ stock_quantity: item.next_stock })
        .eq('id', item.product_id);
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Unexpected server error.' },
      { status: 500 }
    );
  }
                                   }
