const API_URL = import.meta.env.VITE_PUSH_API_URL?.replace(/\/$/, '');
const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

function decodeBase64Url(value) {
  const padding = '='.repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from(raw, char => char.charCodeAt(0));
}

export function isPushConfigured() {
  return Boolean(API_URL && VAPID_PUBLIC_KEY);
}

export async function subscribeToPush() {
  if (!isPushConfigured()) throw new Error('Push API ещё не настроен. Укажите VITE_PUSH_API_URL и VITE_VAPID_PUBLIC_KEY в окружении сборки frontend.');
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('Этот браузер не поддерживает Web Push.');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Разрешение на уведомления не получено.');

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeBase64Url(VAPID_PUBLIC_KEY) });

  const response = await fetch(`${API_URL}/api/push/subscriptions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: subscription.toJSON() }),
  });
  if (!response.ok) throw new Error(`Сервер Push вернул ошибку (${response.status}).`);
  return subscription;
}
