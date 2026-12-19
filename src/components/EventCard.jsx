import { anniversaryLabel, daysLabel, formatDate } from '../utils/dates.js';

const TYPE_LABELS = { birthday: 'День рождения', anniversary: 'Годовщина', memorial: 'Памятная дата', other: 'Другое' };

export default function EventCard({ event, timing, onEdit, onDelete }) {
  const symbol = event.type === 'birthday' ? '✳' : event.type === 'anniversary' ? '∞' : event.type === 'memorial' ? '♡' : '✦';
  return <article className="event-card">
    <div className={`event-symbol type-${event.type}`} aria-hidden="true">{symbol}</div>
    <div className="event-main">
      <div className="event-title-row"><h3>{event.name}</h3><span className="event-type">{TYPE_LABELS[event.type]}</span></div>
      <p className="event-date">{formatDate(timing.nextDate)}{event.type !== 'other' && timing.anniversary > 0 ? <span className="anniversary"> · {anniversaryLabel(event, timing.anniversary)}</span> : null}</p>
      {event.note && <p className="event-note">{event.note}</p>}
    </div>
    <div className="event-countdown"><strong>{timing.daysLeft === 0 ? 'Сегодня' : timing.daysLeft}</strong><span>{timing.daysLeft === 0 ? 'ваш день' : daysLabel(timing.daysLeft).replace(/^через /, '')}</span></div>
    <div className="event-actions"><button className="icon-button" onClick={() => onEdit(event)} aria-label={`Редактировать ${event.name}`} title="Редактировать">✎</button><button className="icon-button danger" onClick={() => onDelete(event)} aria-label={`Удалить ${event.name}`} title="Удалить">⌫</button></div>
  </article>;
}