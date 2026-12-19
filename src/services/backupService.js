import { getAllEvents, replaceAllEvents } from '../database/db.js';

const BACKUP_FORMAT = 'momento-backup';
const BACKUP_VERSION = 1;

export async function exportBackup() {
  const payload = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    events: await getAllEvents(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `momento-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return payload.events.length;
}

export function parseBackupFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл.'));
    reader.onload = () => {
      try {
        const payload = JSON.parse(String(reader.result));
        if (payload?.format !== BACKUP_FORMAT || payload?.version !== BACKUP_VERSION || !Array.isArray(payload.events)) {
          throw new Error('Файл не является резервной копией Momento поддерживаемого формата.');
        }
        const ids = new Set();
        const validEvents = payload.events.every(event => {
          if (!event || typeof event.id !== 'string' || !event.id || ids.has(event.id) ||
              typeof event.name !== 'string' || !event.name.trim() ||
              typeof event.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(event.date) ||
              ['birthday', 'anniversary', 'memorial', 'other'].includes(event.type) === false ||
              (event.note !== undefined && typeof event.note !== 'string')) return false;
          const [year, month, day] = event.date.split('-').map(Number);
          const parsed = new Date(Date.UTC(year, month - 1, day));
          if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() + 1 !== month || parsed.getUTCDate() !== day) return false;
          ids.add(event.id);
          return true;
        });
        if (!validEvents) throw new Error('В резервной копии есть записи с некорректными полями.');
        resolve(payload.events);
      } catch (error) {
        reject(error instanceof Error ? error : new Error('Некорректный JSON-файл.'));
      }
    };
    reader.readAsText(file);
  });
}

export async function importBackup(events) {
  return replaceAllEvents(events);
}
