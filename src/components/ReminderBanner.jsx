export default function ReminderBanner({ events, days, onDismiss }) {
  if (!events.length) return null;
  return <section className="reminder-banner" role="status">
    <div className="reminder-icon">♧</div>
    <div className="reminder-copy"><strong>{events.length === 1 ? 'Не забудьте о важной дате' : `В ближайшие ${days} ${days === 1 ? 'день' : 'дней'} — важные даты`}</strong><p>{events.map(e => e.name).join(', ')}{events.length === 1 ? ' — событие уже скоро.' : ' — события уже скоро.'}</p></div>
    <button className="icon-button" onClick={onDismiss} aria-label="Скрыть напоминание">×</button>
  </section>;
}