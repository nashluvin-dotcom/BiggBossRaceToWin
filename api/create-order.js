import { createClient } from '@supabase/supabase-js';
import { createHmac, randomUUID } from 'node:crypto';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false } }
);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { deviceId, phone } = req.body || {};

    if (
      typeof deviceId !== 'string' ||
      deviceId.length < 20 ||
      deviceId.length > 200 ||
      typeof phone !== 'string' ||
      !/^[6-9]\d{9}$/.test(phone)
    ) {
      return res.status(400).json({ error: 'Invalid device or mobile number' });
    }

    const deviceHash = createHmac(
      'sha256',
      process.env.DEVICE_HASH_SECRET
    ).update(deviceId).digest('hex');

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

    const orderId = `race_${randomUUID().replace(/-/g, '')}`;

    const response = await fetch(
      'https://sandbox.cashfree.com/pg/orders',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'x-client-id': process.env.CASHFREE_CLIENT_ID,
          'x-client-secret': process.env.CASHFREE_CLIENT_SECRET,
          'x-api-version': '2025-01-01'
        },
        body: JSON.stringify({
          order_id: orderId,
          order_amount: 5,
          order_currency: 'INR',
          customer_details: {
            customer_id: deviceHash.slice(0, 40),
            customer_phone: phone
          },
          order_meta: {
            return_url: 'https://biggbossracetowin.vercel.app/?order_id={order_id}'
          }
        })
      }
    );

    const cashfree = await response.json();

    if (!response.ok || !cashfree.payment_session_id) {
      console.error('Cashfree order error:', cashfree);
      return res.status(502).json({ error: 'Could not create payment order' });
    }

    const { error: insertError } = await supabase
      .from('device_payments')
      .insert({
        cashfree_order_id: orderId,
        device_hash: deviceHash,
        phone,
        amount_paise: 500,
        payment_status: 'pending'
      });

    if (insertError) throw insertError;

    return res.status(200).json({
      unlocked: false,
      order_id: orderId,
      payment_session_id: cashfree.payment_session_id
    });

  } catch (error) {
    console.error('Create order error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
}
