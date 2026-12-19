import { useMemo } from 'react';
import { occurrenceInYear } from '../../utils/dates.js';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const TYPE_COLORS = { birthday: 'birthday', anniversary: 'anniversary', memorial: 'memorial', other: 'other' };

function keyForDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function MonthCalendar({ month, events, selectedDate, onSelectDate, onChangeMonth }) {
  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const mondayOffset = (first.getDay() + 6) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - mondayOffset);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      const key = keyForDate(date);
      const matches = events.filter(event => {
        const [, eventMonth, eventDay] = event.date.split('-').map(Number);
        const observed = occurrenceInYear(eventMonth, eventDay, date.getFullYear());
        return observed.getMonth() === date.getMonth() && observed.getDate() === date.getDate();
      });
      return { date, key, inMonth: date.getMonth() === month.getMonth(), matches };
    });
  }, [month, events]);

  const monthLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(month);
  const todayKey = keyForDate(new Date());

  return <section className="calendar-panel" aria-label="Месячный календарь">
    <div className="calendar-header">
      <div><p className="eyebrow">ПЛАНИРУЙТЕ ЗАРАНЕЕ</p><h2>{monthLabel}</h2></div>
      <div className="calendar-controls">
        <button className="icon-button" onClick={() => onChangeMonth(-1)} aria-label="Предыдущий месяц">‹</button>
        <button className="button secondary compact" onClick={() => onChangeMonth(0)}>Сегодня</button>
        <button className="icon-button" onClick={() => onChangeMonth(1)} aria-label="Следующий месяц">›</button>
      </div>
    </div>
    <div className="calendar-grid calendar-weekdays">{WEEKDAYS.map(day => <div key={day}>{day}</div>)}</div>
    <div className="calendar-grid calendar-days">{days.map(day => <button
      key={day.key}
      className={`calendar-day ${day.inMonth ? '' : 'outside'} ${day.key === todayKey ? 'today' : ''} ${day.key === selectedDate ? 'selected' : ''} ${day.matches.length ? 'has-events' : ''}`}
      onClick={() => onSelectDate(day.key)}
      aria-label={`${day.date.toLocaleDateString('ru-RU')}, событий: ${day.matches.length}`}
      aria-pressed={day.key === selectedDate}
    ><span className="day-number">{day.date.getDate()}</span>{day.matches.length > 0 && <span className="day-dots">{day.matches.slice(0, 3).map((event, index) => <i key={`${event.id}-${index}`} className={`dot type-${TYPE_COLORS[event.type] || 'other'}`} />)}</span>}</button>)}</div>
    <div className="calendar-legend"><span><i className="dot type-birthday"/> День рождения</span><span><i className="dot type-anniversary"/> Годовщина</span><span><i className="dot type-memorial"/> Памятная дата</span></div>
  </section>;
}
