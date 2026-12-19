import { useMemo, useState, useEffect, useCallback } from 'react';
import EventForm from './components/EventForm.jsx';
import EventCard from './components/EventCard.jsx';
import ReminderBanner from './components/ReminderBanner.jsx';
import MonthCalendar from './components/calendar/MonthCalendar.jsx';
import { getAllEvents, putEvent, deleteEventById, getSetting, putSetting } from './database/db.js';
import { exportBackup, importBackup, parseBackupFile } from './services/backupService.js';
import { isPushConfigured, subscribeToPush } from './services/pushService.js';
import { getEventTiming, occurrenceInYear } from './utils/dates.js';

const FILTERS = [['all', 'Все события'], ['birthday', 'Дни рождения'], ['anniversary', 'Годовщины'], ['memorial', 'Памятные'], ['other', 'Другие']];
const REMINDER_OPTIONS = [1, 3, 7, 14, 30];
const NAV_ITEMS = [['events', 'События', '♧'], ['calendar', 'Календарь', '▦'], ['backup', 'Резервная копия', '↥']];
const dateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export default function App() {
  const [events, setEvents] = useState([]);
  const [reminderDays, setReminderDays] = useState(7);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'));
  const [activeTab, setActiveTab] = useState('events');
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(dateKey());
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState('');
  const [backupMessage, setBackupMessage] = useState('');
  const [backupError, setBackupError] = useState('');
  const [pushStatus, setPushStatus] = useState('');

  const refreshEvents = useCallback(async () => setEvents(await getAllEvents()), []);

  useEffect(() => {
    let mounted = true;
    Promise.all([getAllEvents(), getSetting('reminderDays', 7)]).then(([stored, setting]) => {
      if (!mounted) return;
      setEvents(stored); setReminderDays(setting); setLoading(false);
    }).catch(error => {
      if (!mounted) return;
      setDbError(error.message || 'Не удалось открыть локальную базу.'); setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  const upcoming = useMemo(() => events.map(event => ({ event, timing: getEventTiming(event) })).sort((a, b) => a.timing.daysLeft - b.timing.daysLeft), [events]);
  const filtered = upcoming.filter(({ event }) => (filter === 'all' || event.type === filter) && event.name.toLocaleLowerCase('ru').includes(search.toLocaleLowerCase('ru')));
  const reminderEvents = reminderDays === 0 ? [] : upcoming.filter(({ timing }) => timing.daysLeft >= 0 && timing.daysLeft <= Number(reminderDays)).map(({ event }) => event);
  const selectedDayEvents = events.filter(event => {
    const [, month, day] = event.date.split('-').map(Number);
    const [year, selectedMonth, selectedDay] = selectedDate.split('-').map(Number);
    const observed = occurrenceInYear(month, day, year);
    return observed.getMonth() + 1 === selectedMonth && observed.getDate() === selectedDay;
  }).map(event => ({ event, timing: getEventTiming(event, new Date(`${selectedDate}T00:00:00`)) }));

  useEffect(() => {
    if (dismissed || !reminderEvents.length || notificationPermission !== 'granted' || !('Notification' in window)) return;
    const key = `momento-notified-${dateKey()}`;
    if (sessionStorage.getItem(key)) return;
    new Notification('Momento — скоро важная дата', { body: reminderEvents.map(event => event.name).join(', '), icon: `${import.meta.env.BASE_URL}favicon.svg` });
    sessionStorage.setItem(key, '1');
  }, [reminderEvents.map(event => event.id).join('|'), reminderDays, notificationPermission, dismissed]);

  async function enableNotifications() {
    if (!('Notification' in window)) { alert('Ваш браузер не поддерживает системные уведомления.'); return; }
    setNotificationPermission(await Notification.requestPermission());
  }
  async function enablePush() {
    setPushStatus('');
    try { await subscribeToPush(); setPushStatus('Устройство подписано на Push-уведомления.'); }
    catch (error) { setPushStatus(error.message || 'Не удалось подключить Push.'); }
  }
  async function saveEvent(event) {
    try { await putEvent(event); await refreshEvents(); setShowForm(false); setEditing(null); setDismissed(false); }
    catch (error) { setDbError(error.message || 'Не удалось сохранить событие.'); }
  }
  function editEvent(event) { setEditing(event); setShowForm(true); }
  async function deleteEvent(event) {
    if (!confirm(`Удалить запись «${event.name}»?`)) return;
    try { await deleteEventById(event.id); await refreshEvents(); }
    catch (error) { setDbError(error.message || 'Не удалось удалить событие.'); }
  }
  async function changeReminder(value) {
    setReminderDays(value); setDismissed(false);
    try { await putSetting('reminderDays', value); }
    catch (error) { setDbError(error.message || 'Не удалось сохранить настройку.'); }
  }
  async function handleExport() {
    setBackupError('');
    try { const count = await exportBackup(); setBackupMessage(`Резервная копия создана. Событий: ${count}.`); }
    catch (error) { setBackupMessage(''); setBackupError(error.message || 'Не удалось создать резервную копию.'); }
  }
  async function handleImport(event) {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    setBackupMessage(''); setBackupError('');
    try {
      const restored = await parseBackupFile(file);
      if (!confirm(`Восстановить ${restored.length} событий? Текущие записи будут заменены содержимым файла.`)) return;
      const count = await importBackup(restored); await refreshEvents(); setBackupMessage(`Восстановлено событий: ${count}.`);
    } catch (error) { setBackupError(error.message || 'Не удалось восстановить резервную копию.'); }
  }
  function changeMonth(direction) {
    if (direction === 0) { const now = new Date(); setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDate(dateKey(now)); return; }
    setCalendarMonth(current => new Date(current.getFullYear(), current.getMonth() + direction, 1));
  }

  const today = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(new Date());
  return <div className="app-shell">
    <header className="topbar"><a className="brand" href={import.meta.env.BASE_URL} aria-label="Momento"><span className="brand-mark">m</span><span>momento</span><span className="version-mark">2.0</span></a><div className="topbar-right"><span className="today-label">{today}</span><button className="button primary compact" onClick={() => { setEditing(null); setShowForm(true); }}>＋ Добавить</button></div></header>
    <main>
      <section className="hero"><div className="hero-text"><p className="eyebrow">ВАШ ЛИЧНЫЙ КАЛЕНДАРЬ</p><h1>Важные даты.<br/><em>Тёплые моменты.</em></h1><p className="hero-description">Помните о людях и событиях, которые делают жизнь особенной.</p></div><div className="hero-art" aria-hidden="true"><div className="sun"></div><div className="art-card"><span>✿</span><small>make it<br/>memorable</small></div><div className="art-orbit orbit-one"></div><div className="art-orbit orbit-two"></div></div></section>
      <section className="stats-row"><div className="stat"><span className="stat-number">{events.length}</span><span className="stat-label">событий в календаре</span></div><div className="stat"><span className="stat-number">{upcoming.filter(item => item.timing.daysLeft <= 30).length}</span><span className="stat-label">в ближайшие 30 дней</span></div><div className="stat"><span className="stat-number">{upcoming[0]?.timing.daysLeft ?? '—'}</span><span className="stat-label">дней до ближайшего</span></div></section>
      <section className="reminder-settings"><div><span className="settings-icon">♧</span><div><strong>Напоминать заранее</strong><p>Покажем события при следующем открытии</p></div></div><div className="settings-controls"><select aria-label="Период напоминания" value={reminderDays} onChange={event => changeReminder(Number(event.target.value))}><option value="0">Выключено</option>{REMINDER_OPTIONS.map(days => <option value={days} key={days}>За {days} {days === 1 ? 'день' : 'дней'}</option>)}</select><button className="button secondary compact" onClick={enableNotifications}>{notificationPermission === 'granted' ? '✓ Уведомления включены' : 'Включить уведомления'}</button>{isPushConfigured() && <button className="button secondary compact" onClick={enablePush}>Подключить Push</button>}</div></section>
      {pushStatus && <div className={`app-alert ${pushStatus.includes('подписано') ? 'success' : 'error'}`} role="status">{pushStatus}</div>}
      <ReminderBanner events={reminderEvents} days={reminderDays} onDismiss={() => setDismissed(true)} />
      <nav className="primary-tabs" aria-label="Разделы Momento">{NAV_ITEMS.map(([value, label, icon]) => <button key={value} className={`primary-tab ${activeTab === value ? 'active' : ''}`} onClick={() => setActiveTab(value)}><span aria-hidden="true">{icon}</span>{label}</button>)}</nav>
      {dbError && <div className="app-alert error" role="alert"><span>{dbError}</span><button className="icon-button" onClick={() => setDbError('')} aria-label="Закрыть">×</button></div>}
      {loading && <div className="loading-state"><span className="loading-spinner"/>Открываем вашу локальную базу Momento…</div>}
      {!loading && activeTab === 'events' && <section className="events-section"><div className="section-heading"><div><p className="eyebrow">НЕ ПРОПУСТИТЕ</p><h2>Ближайшие события <span className="count-badge">{events.length}</span></h2></div><button className="button secondary" onClick={() => { setEditing(null); setShowForm(true); }}>＋ Новая дата</button></div>
        <div className="toolbar"><div className="filters" role="group" aria-label="Фильтр по типу">{FILTERS.map(([value, label]) => <button key={value} className={`filter-chip ${filter === value ? 'active' : ''}`} onClick={() => setFilter(value)}>{label}</button>)}</div><label className="search-box"><span>⌕</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Найти человека…" aria-label="Поиск по имени"/></label></div>
        {filtered.length ? <div className="event-list">{filtered.map(({ event, timing }) => <EventCard key={event.id} event={event} timing={timing} onEdit={editEvent} onDelete={deleteEvent}/>)}</div> : <div className="empty-state"><div className="empty-illustration">✿</div><h3>{events.length === 0 ? 'Momento 2.0 начинается здесь' : 'Ничего не найдено'}</h3><p>{events.length === 0 ? 'Добавьте день рождения или памятное событие — Momento поможет не забыть.' : 'Попробуйте изменить фильтр или поисковый запрос.'}</p>{events.length === 0 && <button className="button primary" onClick={() => { setEditing(null); setShowForm(true); }}>＋ Добавить первое событие</button>}</div>}
      </section>}
      {!loading && activeTab === 'calendar' && <section className="events-section calendar-section"><MonthCalendar month={calendarMonth} events={events} selectedDate={selectedDate} onSelectDate={setSelectedDate} onChangeMonth={changeMonth}/><section className="selected-day-events"><div className="section-heading"><div><p className="eyebrow">ВЫБРАННЫЙ ДЕНЬ</p><h2>{new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(new Date(`${selectedDate}T00:00:00`))}<span className="count-badge">{selectedDayEvents.length}</span></h2></div><button className="button secondary compact" onClick={() => { setEditing(null); setShowForm(true); }}>＋ Добавить дату</button></div>{selectedDayEvents.length ? <div className="event-list">{selectedDayEvents.map(({ event, timing }) => <EventCard key={event.id} event={event} timing={timing} onEdit={editEvent} onDelete={deleteEvent}/>)}</div> : <div className="calendar-empty">На этот день событий нет. Можно добавить дату или выбрать другой день.</div>}</section></section>}
      {!loading && activeTab === 'backup' && <section className="events-section backup-section"><div className="section-heading"><div><p className="eyebrow">ВАШИ ДАННЫЕ</p><h2>Резервная копия</h2></div><span className="backup-count">{events.length} {events.length === 1 ? 'событие' : 'событий'}</span></div><div className="backup-card"><div className="backup-icon">↥</div><div className="backup-copy"><h3>Экспортировать данные</h3><p>Сохраните все даты и заметки в JSON-файл. Его можно перенести на другое устройство или хранить отдельно.</p><button className="button primary" onClick={handleExport}>Скачать резервную копию</button></div></div><div className="backup-card"><div className="backup-icon">↧</div><div className="backup-copy"><h3>Восстановить данные</h3><p>Выберите ранее созданный Momento JSON backup. Импорт заменит текущие записи содержимым файла.</p><label className="button secondary file-button">Выбрать файл<input type="file" accept="application/json,.json" onChange={handleImport} hidden/></label></div></div><div className="backup-warning"><strong>Важно</strong><p>Данные хранятся только в этом браузере и на этом устройстве. Очистка данных сайта удалит записи. Регулярно создавайте резервные копии.</p></div>{backupMessage && <div className="app-alert success" role="status">{backupMessage}</div>}{backupError && <div className="app-alert error" role="alert">{backupError}</div>}</section>}
      <footer><span className="footer-brand">momento <span>✿</span></span><p>Ваши даты хранятся локально на устройстве.</p></footer>
    </main>
    {showForm && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) { setShowForm(false); setEditing(null); } }}><div className="modal"><EventForm initial={editing} onSave={saveEvent} onCancel={() => { setShowForm(false); setEditing(null); }}/></div></div>}
  </div>;
}
