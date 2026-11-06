import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { sendOrderConfirmationEmail } from '@/lib/email';

const CASHFREE_APP_ID = process.env.NEXT_PUBLIC_CASHFREE_APP_ID || '';
const CASHFREE_SECRET_KEY = process.env.CASHFREE_SECRET_KEY || '';
const CASHFREE_ENV = (process.env.NEXT_PUBLIC_CASHFREE_ENVIRONMENT || '').toUpperCase() === 'PRODUCTION' ? 'production' : 'sandbox';
const CASHFREE_BASE_URL = CASHFREE_ENV === 'production'
  ? 'https://api.cashfree.com/pg'
  : 'https://sandbox.cashfree.com/pg';

export async function POST(req: Request) {
  try {
    const { orderId } = await req.json();

    console.log('[Cashfree Verify] Checking order:', orderId);

    // Fetch order payments from Cashfree REST API
    const response = await fetch(`${CASHFREE_BASE_URL}/orders/${orderId}/payments`, {
      method: 'GET',
      headers: {
        'x-client-id': CASHFREE_APP_ID,
        'x-client-secret': CASHFREE_SECRET_KEY,
        'x-api-version': '2023-08-01',
      },
    });

    const payments = await response.json();
    console.log('[Cashfree Verify] Payments:', JSON.stringify(payments));

    const isPaid = Array.isArray(payments) && payments.some((p: any) => p.payment_status === 'SUCCESS');
    console.log('[Cashfree Verify] isPaid:', isPaid);

    // Update Supabase using service role key (bypasses RLS, works for guest orders too)
    if (isPaid && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || '',
        process.env.SUPABASE_SERVICE_ROLE_KEY
      );

      // Fetch order details first to check status and get items for email
      const { data: orderData } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            quantity,
            price_at_purchase,
            products ( name )
          )
        `)
        .eq('payment_intent_id', orderId)
        .single();

      if (orderData && orderData.payment_status !== 'paid') {
        const { error } = await supabase
          .from('orders')
          .update({ payment_status: 'paid', status: 'processing' })
          .eq('payment_intent_id', orderId);

        if (error) {
          console.error('[Cashfree Verify] Supabase update error:', error);
        } else {
          console.log('[Cashfree Verify] Supabase updated successfully to paid');
        }

        // Send confirmation email directly from the server
        try {
          const items = orderData.order_items?.map((item: any) => ({
            name: item.products?.name || 'Product',
            quantity: item.quantity,
            price: item.price_at_purchase
          })) || [];

          const emailRes = await sendOrderConfirmationEmail({
            email: orderData.shipping_address?.email,
            customerName: orderData.shipping_address?.full_name,
            orderId: orderId,
            totalAmount: orderData.total_amount,
            items: items,
            paymentMode: 'online'
          });

          console.log('[Cashfree Verify] Confirmation email result:', emailRes);
        } catch (emailErr) {
          console.error('[Cashfree Verify] Error sending confirmation email:', emailErr);
        }
      } else {
        console.log('[Cashfree Verify] Order already processed or not found:', orderId);
      }
    }

    return NextResponse.json({ isPaid, payments, orderId });
  } catch (error: any) {
    console.error('Cashfree Verify Error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
