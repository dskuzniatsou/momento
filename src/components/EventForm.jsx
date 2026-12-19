import { useEffect, useState } from 'react';

const TYPES = [
  ['birthday', 'День рождения'],
  ['anniversary', 'Годовщина'],
  ['memorial', 'Памятная дата'],
  ['other', 'Другое']
];

export default function EventForm({ initial, onSave, onCancel }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [type, setType] = useState(initial?.type ?? 'birthday');
  const [date, setDate] = useState(initial?.date ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [error, setError] = useState('');

  useEffect(() => {
    setName(initial?.name ?? '');
    setType(initial?.type ?? 'birthday');
    setDate(initial?.date ?? '');
    setNote(initial?.note ?? '');
    setError('');
  }, [initial]);

  function submit(e) {
    e.preventDefault();
    if (!name.trim()) return setError('Укажите имя или название события.');
    if (!date) return setError('Выберите дату события.');
    const parsed = new Date(`${date}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return setError('Проверьте корректность даты.');
    onSave({ id: initial?.id ?? crypto.randomUUID(), name: name.trim(), type, date, note: note.trim() });
  }

  return <form className="event-form" onSubmit={submit}>
    <div className="form-heading"><div><p className="eyebrow">{initial ? 'ИЗМЕНИТЬ ЗАПИСЬ' : 'НОВОЕ СОБЫТИЕ'}</p><h2>{initial ? 'Редактирование' : 'Добавить дату'}</h2></div><button type="button" className="icon-button" onClick={onCancel} aria-label="Закрыть">×</button></div>
    <label>Имя или название<input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Например, Анна" maxLength={100} /></label>
    <label>Тип события<select value={type} onChange={e => setType(e.target.value)}>{TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    <label>Дата<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
    <label>Заметка <span className="optional">необязательно</span><textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Идеи для подарка, детали…" rows="3" maxLength={500} /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-actions"><button type="button" className="button secondary" onClick={onCancel}>Отмена</button><button type="submit" className="button primary">{initial ? 'Сохранить' : 'Добавить событие'}</button></div>
  </form>;
}