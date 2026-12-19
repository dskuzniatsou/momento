# Momento 2.0

Личный календарь дней рождения и важных дат. Frontend — React + Vite + PWA; локальные события и настройки хранятся в IndexedDB. Версия 2.0 начинается с чистой базы: данные прежней версии из localStorage намеренно не мигрируются.

## Frontend: development

```bash
npm ci
npm run dev
```

Сборка для GitHub Pages проекта `momento`:

```bash
npm run build
npm run preview
```

Vite `base` настроен на `/momento/`; deploy выполняется через `.github/workflows/deploy.yml`.

## Возможности

- CRUD событий: день рождения, годовщина, памятная дата и другое.
- Месячный календарь и список событий выбранного дня (с ежегодным повторением month/day).
- Поиск, фильтрация и сортировка по ближайшей дате.
- IndexedDB-хранение событий и настроек напоминаний.
- JSON backup: экспорт и проверенный импорт с заменой локального списка.
- PWA precaching/offline shell, поддержка обработчика Push и клика по уведомлению.
- Адаптивная мобильная раскладка и поддержка prefers-reduced-motion.

## Данные и приватность

События хранятся локально в браузере. Для переноса используйте backup-файл. Очистка данных сайта удалит локальные записи — создавайте резервные копии регулярно. Push backend хранит только endpoint подписки браузера; даты событий не выгружаются.

## Push API на Render

Backend находится в `server/`; `render.yaml` подготавливает Node web service и PostgreSQL. API предоставляет health, VAPID public key, subscribe/unsubscribe и защищённый admin test-push endpoint. Это фундамент API, а не полноценный scheduler дат: при local-only хранении сервер не знает даты событий. Для запланированных серверных уведомлений потребуется отдельное решение о передаче напоминаний на сервер.

1. Создайте Render Blueprint по `render.yaml`.
2. Сгенерируйте VAPID ключи командой `npx web-push generate-vapid-keys`; private key храните только в Render secret.
3. Установите `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `PUSH_ADMIN_TOKEN` на Render.
4. В GitHub repository Settings → Secrets and variables → Actions → Variables добавьте `VITE_PUSH_API_URL` (URL Render service) и `VITE_VAPID_PUBLIC_KEY` (public key). Workflow передаёт их в Vite при сборке.
5. Установите `FRONTEND_ORIGIN` в `https://dskuzniatsou.github.io`.

Кнопка подписки на Push появляется только после задания обеих frontend variables.

## Backup format

JSON формата `momento-backup`, версия `1`, с полями `exportedAt` и `events`. Импорт валидирует формат и атомарно заменяет event store после подтверждения пользователя.
