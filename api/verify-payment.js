import { createClient } from '@supabase/supabase-js';
import { createHmac } from 'node:crypto';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false } }
);

const headers = {
  Accept: 'application/json',
  'x-client-id': process.env.CASHFREE_CLIENT_ID,
  'x-client-secret': process.env.CASHFREE_CLIENT_SECRET,
  'x-api-version': '2025-01-01'
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { orderId, deviceId } = req.body || {};

    if (
      typeof orderId !== 'string' ||
      !/^race_[a-f0-9]{32}$/.test(orderId) ||
      typeof deviceId !== 'string' ||
      deviceId.length < 20 ||
      deviceId.length > 200
    ) {
      return res.status(400).json({ error: 'Invalid request' });
    }

    const deviceHash = createHmac(
      'sha256',
      process.env.DEVICE_HASH_SECRET
    ).update(deviceId).digest('hex');

    const { data: record, error: recordError } = await supabase
      .from('device_payments')
      .select('cashfree_order_id, device_hash, amount_paise')
      .eq('cashfree_order_id', orderId)
      .eq('device_hash', deviceHash)
      .maybeSingle();

    if (recordError) throw recordError;

    if (!record || record.amount_paise !== 500) {
      return res.status(404).json({ error: 'Payment order not found' });
    }

    const { data: existing, error: lookupError } = await supabase
      .from('device_unlocks')
      .select('id')
      .eq('device_hash', deviceHash)
      .eq('payment_status', 'paid')
      .limit(1)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (existing) {
      return res.status(200).json({ unlocked: true });
    }

    const base = 'https://sandbox.cashfree.com/pg/orders/';

    const orderResponse = await fetch(
      base + encodeURIComponent(orderId),
      { method: 'GET', headers }
    );

    const order = await orderResponse.json();

    if (!orderResponse.ok) {
      console.error('Cashfree order lookup failed:', order);
      return res.status(502).json({ error: 'Could not verify order' });
    }

    if (
      order.order_id !== orderId ||
      Number(order.order_amount) !== 5 ||
      order.order_currency !== 'INR' ||
      order.order_status !== 'PAID'
    ) {
      return res.status(200).json({
        unlocked: false,
        message: 'Payment is not confirmed yet'
      });
    }

    const paymentResponse = await fetch(
      base + encodeURIComponent(orderId) + '/payments',
      { method: 'GET', headers }
    );

    const payments = await paymentResponse.json();

    if (!paymentResponse.ok || !Array.isArray(payments)) {
      console.error('Cashfree payment lookup failed:', payments);
      return res.status(502).json({ error: 'Could not verify payment' });
    }

    const successfulPayment = payments.find(payment =>
      payment.order_id === orderId &&
      payment.payment_status === 'SUCCESS' &&
      Number(payment.payment_amount) === 5
    );

    if (!successfulPayment) {
      return res.status(200).json({
        unlocked: false,
        message: 'Successful payment not found'
      });
    }

    const paidAt = new Date().toISOString();

    const { error: updateError } = await supabase
      .from('device_payments')
      .update({
        payment_status: 'paid',
        paid_at: paidAt
      })
      .eq('cashfree_order_id', orderId)
      .eq('device_hash', deviceHash);

    if (updateError) throw updateError;

    const { error: unlockError } = await supabase
      .from('device_unlocks')
      .upsert({
        device_hash: deviceHash,
        cashfree_order_id: orderId,
        payment_status: 'paid',
        unlocked_at: paidAt
      }, {
        onConflict: 'device_hash'
      });

    if (unlockError) throw unlockError;

    return res.status(200).json({ unlocked: true });

  } catch (error) {
    console.error('Verify payment error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
}
