import Fastify from 'fastify';
import cors from '@fastify/cors';
import pg from 'pg';
import webpush from 'web-push';

const { Pool } = pg;
const app = Fastify({ logger: true });
const port = Number(process.env.PORT || 10000);
const databaseUrl = process.env.DATABASE_URL;
const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'https://dskuzniatsou.github.io';

if (!databaseUrl) throw new Error('DATABASE_URL is required');
if (!vapidPublicKey || !vapidPrivateKey) throw new Error('VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are required');

const pool = new Pool({ connectionString: databaseUrl, ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined });
webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

await app.register(cors, { origin: [frontendOrigin], methods: ['GET', 'POST', 'DELETE', 'OPTIONS'] });

await pool.query(`CREATE TABLE IF NOT EXISTS push_subscriptions (
  id BIGSERIAL PRIMARY KEY,
  endpoint TEXT UNIQUE NOT NULL,
  subscription JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`);

app.get('/api/health', async () => ({ status: 'ok', service: 'momento-push-api', timestamp: new Date().toISOString() }));
app.get('/api/push/public-key', async () => ({ publicKey: vapidPublicKey }));

app.post('/api/push/subscriptions', async (request, reply) => {
  const subscription = request.body?.subscription;
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return reply.code(400).send({ error: 'A valid Web Push subscription is required.' });
  }
  await pool.query(`INSERT INTO push_subscriptions(endpoint, subscription)
    VALUES($1, $2::jsonb)
    ON CONFLICT(endpoint) DO UPDATE SET subscription = EXCLUDED.subscription, updated_at = NOW()`,
  [subscription.endpoint, JSON.stringify(subscription)]);
  return reply.code(201).send({ subscribed: true });
});

app.delete('/api/push/subscriptions', async (request, reply) => {
  const endpoint = request.body?.endpoint;
  if (typeof endpoint !== 'string' || !endpoint) return reply.code(400).send({ error: 'endpoint is required.' });
  await pool.query('DELETE FROM push_subscriptions WHERE endpoint = $1', [endpoint]);
  return reply.send({ unsubscribed: true });
});

app.post('/api/push/test', async (request, reply) => {
  const token = process.env.PUSH_ADMIN_TOKEN;
  if (!token || request.headers['x-admin-token'] !== token) return reply.code(401).send({ error: 'Unauthorized.' });
  const { rows } = await pool.query('SELECT id, subscription FROM push_subscriptions');
  const payload = JSON.stringify({ title: 'Momento', body: 'Тестовое Push-уведомление.', url: frontendOrigin + '/momento/' });
  let sent = 0;
  let removed = 0;
  for (const row of rows) {
    try {
      await webpush.sendNotification(row.subscription, payload);
      sent += 1;
    } catch (error) {
      if (error.statusCode === 404 || error.statusCode === 410) {
        await pool.query('DELETE FROM push_subscriptions WHERE id = $1', [row.id]);
        removed += 1;
      } else {
        request.log.warn({ err: error }, 'Push delivery failed');
      }
    }
  }
  return reply.send({ sent, removed, total: rows.length });
});

app.addHook('onClose', async () => pool.end());
app.listen({ host: '0.0.0.0', port });
