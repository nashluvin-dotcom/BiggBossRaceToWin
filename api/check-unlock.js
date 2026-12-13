import { createClient } from '@supabase/supabase-js';
import { createHmac } from 'node:crypto';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false } }
);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { deviceId } = req.body || {};

    if (
      typeof deviceId !== 'string' ||
      deviceId.length < 20 ||
      deviceId.length > 200
    ) {
      return res.status(400).json({ error: 'Invalid device ID' });
    }

    const deviceHash = createHmac(
      'sha256',
      process.env.DEVICE_HASH_SECRET
    ).update(deviceId).digest('hex');

    const { data, error } = await supabase
      .from('device_unlocks')
      .select('id')
      .eq('device_hash', deviceHash)
      .eq('payment_status', 'paid')
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    return res.status(200).json({
      unlocked: Boolean(data)
    });

  } catch (error) {
    console.error('Check unlock error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
}
