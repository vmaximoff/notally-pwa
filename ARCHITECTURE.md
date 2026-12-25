# Архитектура Jotally PWA / Jotally PWA Architecture



[Русский](#русский) | [English](#english)

---

## Русский

### 1. Общие принципы
* **Zero-Build / Vanilla Stack:** Приложение построено без фреймворков, бандлеров и транспиляторов (ES6+ Vanilla JS, модульный CSS). Это обеспечивает мгновенный запуск, минимальный вес и простоту хостинга на любом статическом сервере.
* **Local-First & Offline-First:** Все операции чтения и записи выполняются мгновенно против локальной базы `IndexedDB`. Облачная синхронизация работает асинхронно в фоне с дебаунсом (`3.5 сек` после последнего изменения).
* **Кэширование и автообновление (Service Worker):** Файл `sw.js` использует стратегию *Cache-First* для статических ассетов приложения с `{ ignoreSearch: true }` (для корректной работы PWA Shortcuts и Web Share Target в офлайне). Запросы к API облачных провайдеров (`github.com`, `yandex.net`, `yandex.ru`, `dropboxapi.com`, `workers.dev`) исключены из перехвата кэшем. При открытии бокового меню выполняется тихая фоновая проверка `reg.update()`, и кнопка «Обновить приложение» появляется в меню только при выходе новой версии `sw.js`.

### 2. Модель данных (`IndexedDB`)

База данных `notally_pwa_db` содержит два хранилища объектов (`objectStores`):

#### Хранилище `notes` (ключ: `id`)
```json
{
  "id": "note_1733580000000",
  "title": "Заголовок заметки",
  "body": "## Подзаголовок\n- Пункт\n[ ] Задача\n> Цитата с **жирным** и `кодом`\n// 11.12.26 | Сворачиваемый комментарий",
  "tags": ["#работа", "#идеи"],
  "links": ["note_1733570000000"],
  "images": ["a1b2c3d4e5f6..."],
  "color": "#ffffff",
  "pinned": false,
  "archived": false,
  "deleted": false,
  "purged": false,
  "createdAt": 1733580000000,
  "updatedAt": 1733580123456,
   "attachments": [{ "hash": "...", "name": "document.pdf", "size": 1048576 }]
}
```
* `body`: Хранится в чистом текстовом/Markdown-представлении, что упрощает сквозной поиск, diff-синхронизацию и бэкапы.
* `createdAt` и `updatedAt`: Первичная метка времени создания заметки (для старых заметок вычисляется из `id` функцией `getNoteCreatedTimestamp()`) и метка последнего изменения для разрешения конфликтов при слиянии.
* `archived`: Флаг перемещения заметки в **Архив** (скрывается из общей ленты, но остаётся доступной при поиске и фильтрации по тегам).
* `deleted` и `purged`: Реализация паттерна *Tombstones* (надгробий). При обычном удалении ставится `deleted: true` (заметка видна в **Корзине** и может быть восстановлена). При окончательном стирании контент и картинки удаляются, а в базе остаётся лёгкий маркер `{ id, deleted: true, purged: true, updatedAt }` для передачи сигнала удаления на другие устройства.

#### Хранилище `images` (ключ: `hash`)
```json
{
  "hash": "sha256_or_fnv_hash",
  "dataUrl": "data:image/webp;base64,...",
  "base64": "...",
  "synced_github_enc": true,
  "synced_yandex_plain": true
}
```
* Изображения при добавлении сжимаются через `<canvas>` в формат `image/webp` (ширина до `1280px`, качество `0.8`), дедуплицируются по контентному хэшу и отслеживаются флагами `synced_<provider>_<enc|plain>`.

### 3. Модульная структура и потоки данных

#### Слой данных, криптографии и утилит
* **`db.js`**: Инициализация `IndexedDB` (`notally_pwa_db` с fallback в память при ограничениях приватного режима), CRUD-операции, сжатие фото в `WebP`, подсчёт статистики хранилища и локальная очистка осиротевших картинок (`cleanupOrphanLocalImages`).
* **`crypto.js`**: Клиентское сквозное шифрование (E2EE) на базе встроенного Web Crypto API (`PBKDF2` с 100 000 итераций SHA-256 + `AES-256-GCM` со случайным 12-байтным `IV`) для индекса заметок (`__encrypted`) и отдельных медиафайлов (`images/<hash>.enc`).
* **`utils.js`**: Парсинг тегов, форматирование относительных и полных дат (`formatEditDate`, `formatFullDateDDMMYYYY`, `getNoteCreatedTimestamp`), хронологическая группировка (`getDateGroupInfo`), маппинг пастельных E-Ink и Telegram-цветов (`DARK_COLOR_MAP`), безопасный DOM-парсер inline-разметки (`renderRichInline` для URL, `**bold**`, `` `code` ``).
* **`backup.js`**: Сериализация активных заметок (включая `createdAt` и `archived`) и связанных `base64`-изображений в единый JSON-файл и слияние при импорте (`incoming.updatedAt > local.updatedAt`).
* **`qrcode.js`**: Полностью автономный оффлайн-генератор QR-кодов в векторном SVG (`window.renderQrSvg`) без зависимости от внешних CDN.
* **`backup.js`**: Покусочная сборка экспорта через нативный `new Blob(chunks)` (без формирования гигантской единой строки в JS) и потоковый парсер импорта порциями по `2 МБ` (`file.slice()`), снимающий лимиты длины строк V8 и позволяющий восстанавливать архивы объёмом > 500 МБ на мобильных устройствах.
* **`i18n.js`**: Слой Zero-Touch локализации интерфейса (`RU ↔ EN`) на базе `MutationObserver`, словаря точных совпадений (`EXACT_DICT`), регулярных выражений для динамических мета-строк (`REGEX_RULES`) и фильтра исключений (`isUserContentNode`), защищающего пользовательский контент от перевода.


#### Слой 2-фазной синхронизации и сборки мусора (`sync.js`)
1. **Локальный GC:** Перед началом синхронизации удаляет из `IndexedDB` картинки, на которые не ссылается ни одна активная, архивная или находящаяся в корзине заметка.
2. **Фаза 1 — Быстрый обмен текстовым индексом (`notally_index.json`, 1–2 сек):**
   * Загружает удалённый индекс (GitHub REST API, Яндекс Диск OAuth / CORS-прокси или Dropbox OAuth PKCE) и при наличии `__encrypted` расшифровывает его мастер-паролем.
   * **Очистка старых надгробий (TTL 30 дней):** Записи с `deleted: true` старше 30 суток физически удаляются из `IndexedDB` и `remoteMap`.
   * **Merge:** Сравнение записей по `updatedAt` (Last-Write-Wins). Более свежие локальные записи пушатся в облако, более свежие облачные сохраняются локально, после чего сразу вызывается `renderNotes()` для мгновенного отображения текста на экране.
3. **Фаза 2 — Параллельный медиа-пайплайн (4 потока):**
   * Сверка существующих файлов в облачной папке `images/` и параллельная выгрузка (`toUpload`) / скачивание (`toDownload`) изображений пулом `runParallelPool(..., 4)`.
   * **Дедупликация и приоритетная подгрузка (`ensureCloudImageLocal`):** Словарь `inFlightImages` предотвращает повторные запросы, если пользователь открыл заметку до окончания фоновой докачки её фотографий.
4. **Облачный GC и сжатие истории GitHub (`squashGitHubHistory`):**
   * Удаляет осиротевшие файлы из облачной папки `images/`.
   * Для GitHub автоматически (раз в 14 дней) или вручную из настроек пересоздаёт корневой коммит без родителей (`parents: []`) поверх актуального `tree.sha` и обновляет ветку (`force: true`), освобождая место от удалённых ревизий.

#### Слой представления и контроллеров
* **`app.js`**: Точка входа — регистрация и отслеживание обновлений `sw.js`, запрос `navigator.storage.persist()`, инициализация UI/БД, перехват `setStatus` для дублирования статуса в мобильный редактор и обработка параметров запуска (`?action=new|tasks|important` и `share_target`).
* **`ui.js`**: Единая регистрация обработчиков событий DOM, управление боковым меню (`Drawer`), темой, видом сетки, настройками провайдеров и QR-переносом конфигурации (`JOTALLY_CFG:...` + сканер `BarcodeDetector`).
* **`feed.js`**: Отрисовка хронологических групп и карточек заметок (`renderNotes`), интерактивное переключение чекбоксов прямо из ленты, а также рендер экрана галереи **«Фото»** (`renderPhotosGallery`, сетка 4×N с сортировкой по дате создания или изменения).
* **`editor.js`**: Управление модальным окном заметки, строками-блоками (`contentEditable`), сохранением исходного Markdown в `dataset.rawText` при переключении в режим чтения, статусными плашками (`ВАЖНОЕ`, `АРХИВ`, `КОРЗИНА`), автодополнением тегов, двусторонними ссылками (backlinks) и нижней мета-строкой (`Исх. ДД.ММ.ГГГГ`).
* **`tasks.js`**: Маршрутизация экранов (`switchScreen`), агрегация чекбоксов (`renderTasksScreen`), каталог тегов (`renderTagsScreen`) и обновление бейджей в меню (`updatePhotosBadge`, `updateMenuBadges`).
* **`graph.js`**: Интерактивный граф связей на HTML5 Canvas с пространственной сеткой (`Spatial Grid`, сложность $O(N)$), авто-сном физики (`alpha`), раздельным масштабированием координат без раздувания шрифта (`worldToScreen`) и семантическим скрытием подписей на дальнем зуме (`LOD`).


### Мультиоблачная синхронизация, Conflict Copy и Общий канал (`sync.js`)
* **Оркестрация нескольких облаков (`syncWithCloud`):** последовательно обходит все настроенные провайдеры (`ЯДиск`, `GitHub`, `Dropbox`). Для GitHub выгрузка медиафайлов выполняется в 1 поток (`uploadConcurrency = 1`) во избежание гонки коммитов (`HTTP 409 Conflict`), для остальных провайдеров — в 4 параллельных потока. При получении изменений из вторичных облаков выполняется автоматический второй проход для выравнивания первого провайдера.
* **Разрешение конфликтов (`Conflict Copy`):** при расхождении локальной и облачной версий одной заметки после `last_sync_ts` локальная версия сохраняется как отдельная копия с временной меткой `(конфликтная копия ДД.ММ ЧЧ:ММ)`, предотвращая тихую перезапись данных.
* **Изолированный командный контур (`syncTeamChannel` / `createTeamDriver`):** синхронизирует только заметки с флагом `shared: true` и транзитивно связанные с ними заметки-результаты (`note.links`). Для совместных чекбоксов применяется построчное идемпотентное слияние `mergeSharedNoteBodies()`, сохраняющее статусы выполнения `[x]` от всех участников.
* **Кастомные модальные диалоги и offline-навигация:** системный `window.confirm()` заменён на асинхронный Promise-диалог `appConfirm()`, а `sw.js` использует отказоустойчивое поэлементное кэширование `ASSETS` с гарантированным возвратом `./index.html` для `navigate`-запросов.

### Обработка дат, дедлайнов и печатного макета (`utils.js`, `tasks.js`, `css/editor.css`)
* **Временные метки и дедлайны:** даты создания и изменения (`createdAt`, `updatedAt`) хранятся в Unix Timestamp (мс), общие дедлайны заметок (`dueDate`) — в ISO-строке `YYYY-MM-DD`, а инлайн-метки `@ДД.ММ` разрешаются в `extractInlineDueDate()` с 60-дневным скользящим окном перехода года.
* **Защита метаданных при сохранении (`db.js`):** `saveLocalNote()` наследует `shared`, `assignee`, `owner` и `dueDate` из существующей записи в `IndexedDB`, если они явно не переданы в объекте обновления.
* **Печатный режим (`@media print`):** сбрасывает контейнеры прокрутки и скрывает элементы навигации, дублируя заголовок из `<textarea>` в печатный блок `#printNoteTitle` для корректного переноса многострочных заголовков на бумаге.


---

## English

### 1. Core Principles
* **Zero-Build / Vanilla Stack:** Built without frameworks, bundlers, or transpilers (ES6+ Vanilla JS, modular CSS). This ensures instant startup, minimal footprint, and effortless deployment on any static host.
* **Local-First & Offline-First:** All read/write operations execute immediately against `IndexedDB`. Cloud synchronization runs asynchronously in the background with a `3.5s` debounce after the last edit.
* **Caching & Smart Updates (Service Worker):** `sw.js` uses a *Cache-First* strategy for static app assets with `{ ignoreSearch: true }` (ensuring PWA Shortcuts and Web Share Target work offline). Cloud API endpoints (`github.com`, `yandex.net`, `yandex.ru`, `dropboxapi.com`, `workers.dev`) bypass cache interception. Opening the side drawer triggers a silent `reg.update()` check, revealing the "Update App" button only when a newer Service Worker version is detected.

### 2. Data Model (`IndexedDB`)

The `notally_pwa_db` database consists of two object stores:

#### `notes` Store (keyPath: `id`)
```json
{
  "id": "note_1733580000000",
  "title": "Note Title",
  "body": "## Subheading\n- Bullet item\n[ ] Task\n> Quote with **bold** and `code`\n// 11.12.26 | Collapsible comment",
  "tags": ["#work", "#ideas"],
  "links": ["note_1733570000000"],
  "images": ["a1b2c3d4e5f6..."],
  "color": "#ffffff",
  "pinned": false,
  "archived": false,
  "deleted": false,
  "purged": false,
  "createdAt": 1733580000000,
  "updatedAt": 1733580123456,
   "attachments": [{ "hash": "...", "name": "document.pdf", "size": 1048576 }]
}
```
* `body`: Stored in plain text / lightweight Markdown format for fast full-text search, diff sync, and portable backups.
* `createdAt` & `updatedAt`: Original creation timestamp (backfilled from `id` via `getNoteCreatedTimestamp()` for legacy notes) and last modification timestamp used for conflict resolution.
* `archived`: Moves the note to **Archive** (hidden from the main feed while remaining searchable and accessible via tag filters).
* deleted & purged: Implements the Tombstones pattern. Soft deletion sets deleted: true (visible in Trash and restorable). Permanent purging wipes content and WebP images, leaving a minimal tombstone { id, deleted: true, purged: true, updatedAt } to propagate deletion across devices.

#### images Store (keyPath: hash)

json { "hash": "sha256_or_fnv_hash", "dataUrl": "data:image/webp;base64,...", "base64": "...", "synced_github_enc": true, "synced_yandex_plain": true } 
* Attached images are resized via <canvas> to image/webp (max width 1280px, quality 0.8), deduplicated by content hash, and tracked via synced_<provider>_<enc|plain> flags.

### 3. Modular Architecture & Data Flow


#### Data, Cryptography & Utilities Layer

* db.js: IndexedDB initialization (notally_pwa_db with in-memory fallback for restricted private browsing), CRUD operations, WebP compression, storage usage stats, and local orphaned image cleanup (cleanupOrphanLocalImages).
* crypto.js: Client-side End-to-End Encryption (E2EE) using native Web Crypto API (PBKDF2 with 100,000 SHA-256 iterations + AES-256-GCM with a random 12-byte IV) for both the note index (__encrypted) and individual media files (images/<hash>.enc).
* utils.js: Tag parsing, relative and full date formatting (formatEditDate, formatFullDateDDMMYYYY, getNoteCreatedTimestamp), chronological grouping (getDateGroupInfo), E-Ink / Telegram dark theme palette mapping (DARK_COLOR_MAP), and safe DOM-based inline parser (renderRichInline for URLs, **bold**, `code`).
* backup.js: Serializes active notes (including createdAt and archived) and linked base64 images into a single JSON file and performs timestamp-based merge on import (incoming.updatedAt > local.updatedAt).
* qrcode.js: Zero-dependency offline SVG QR code generator (window.renderQrSvg) requiring no external CDNs.
* **`backup.js`**: Chunked export assembly via native `new Blob(chunks)` (avoiding a single giant JS string in RAM) and a streaming `2 MB` chunked import parser (`file.slice()`), bypassing V8 string length limits and supporting > 500 MB archives on mobile devices.
* **`i18n.js`**: Zero-Touch UI localization layer (`RU ↔ EN`) powered by `MutationObserver`, exact-match dictionary (`EXACT_DICT`), regex rules for dynamic metadata strings (`REGEX_RULES`), and DOM exclusion filtering (`isUserContentNode`) to keep user content untouched.


#### Two-Phase Synchronization & Garbage Collection Layer (sync.js)

1. Local GC: Before syncing, removes any images from IndexedDB not referenced by any active, archived, or trashed note.
2. Phase 1 — Fast Text Index Exchange (notally_index.json, 1–2s):
	* Fetches the remote index (GitHub REST API, Yandex Disk OAuth / CORS proxy, or Dropbox OAuth PKCE) and decrypts it if __encrypted is present.
	* Tombstone Expiry (30-day TTL): Records with deleted: true older than 30 days are physically removed from both IndexedDB and remoteMap.
	* Merge: Compares records by updatedAt (Last-Write-Wins). Newer local notes are pushed to the cloud; newer remote notes are saved locally, followed immediately by renderNotes() so text appears on screen before media transfers finish.
3. Phase 2 — Parallel Media Pipeline (4-Worker Pool):
	* Diffs existing files in the remote images/ folder and runs parallel uploads (toUpload) and downloads (toDownload) via runParallelPool(..., 4).
	* Deduplication & Priority Fetching (ensureCloudImageLocal): inFlightImages prevents duplicate network requests if a user opens a note while its images are still downloading in the background.
4. Cloud GC & GitHub History Squash (squashGitHubHistory):
	* Purges orphaned files from the cloud images/ folder.
	* For GitHub, automatically (every 14 days) or manually from settings, creates an orphan root commit (parents: []) on top of the current tree.sha and force-updates the branch (force: true), reclaiming space from deleted revisions.

#### Presentation & Controllers Layer

* app.js: Entry point — registers and monitors sw.js updates, requests navigator.storage.persist(), initializes UI/DB, hooks setStatus for the mobile editor status bar, and handles launch parameters (?action=new|tasks|important and share_target).
* ui.js: Centralized DOM event binding, side drawer (Drawer) management, theme toggling, layout switching, cloud provider settings, and QR config transfer (JOTALLY_CFG:... + BarcodeDetector camera scanner).
* feed.js: Renders chronological groups and note cards (renderNotes), handles inline checklist toggling from the feed, and renders the Photos gallery (renderPhotosGallery, 4×N grid sortable by creation or modification date).
* editor.js: Controls the note modal, typed contentEditable block rows, raw Markdown preservation in dataset.rawText during read mode, status badges (ВАЖНОЕ, АРХИВ, КОРЗИНА), tag autocomplete, bidirectional links (backlinks), and bottom metadata bar (Исх. DD.MM.YYYY).
* tasks.js: Screen router (switchScreen), checklist aggregator (renderTasksScreen), tag directory (renderTagsScreen), and drawer badge counters (updatePhotosBadge, updateMenuBadges).
* graph.js: Interactive HTML5 Canvas relationship graph with $O(N)$ Spatial Grid physics, auto-sleep (alpha), decoupled coordinate scaling (worldToScreen) to keep labels crisp on zoom, and semantic Level-of-Detail (LOD) label culling.

### Multi-Cloud Sync, Conflict Copy & Shared Channel (`sync.js`)
* **Multi-Provider Orchestration (`syncWithCloud`):** Sequentially iterates through all configured cloud providers (`Yandex Disk`, `GitHub`, `Dropbox`). Media uploads to GitHub run sequentially (`uploadConcurrency = 1`) to prevent branch ref race conditions (`HTTP 409 Conflict`), while other providers use a 4-worker parallel pool. A conditional second pass propagates incoming changes from secondary providers back to the primary provider.
* **Conflict Resolution (`Conflict Copy`):** When both local and remote versions of a note are modified after `last_sync_ts` with differing content, the local version is preserved as a separate note suffixed with `(conflict copy DD.MM HH:MM)` instead of being silently overwritten.
* **Isolated Team Channel (`syncTeamChannel` / `createTeamDriver`):** Syncs only notes marked with `shared: true` along with transitively linked result notes (`note.links`). Shared checklists use line-by-line idempotent merging (`mergeSharedNoteBodies()`) to preserve `[x]` completion states across concurrent edits.
* **Custom Dialogs & Offline Navigation:** Native `window.confirm()` calls are replaced by an async Promise-based `appConfirm()` modal, and `sw.js` caches each asset independently with guaranteed `./index.html` fallback for `navigate` requests.

### Date Handling, Deadlines & Print Stylesheet (`utils.js`, `tasks.js`, `css/editor.css`)
* **Timestamps & Due Dates:** Note timestamps (`createdAt`, `updatedAt`) are stored as Unix milliseconds, note-level deadlines (`dueDate`) as ISO `YYYY-MM-DD` strings, and inline `@DD.MM` tags are resolved via `extractInlineDueDate()` using a 60-day year-rollover window.
* **Metadata Preservation (`db.js`):** `saveLocalNote()` preserves `shared`, `assignee`, `owner`, and `dueDate` fields from existing `IndexedDB` records whenever omitted during partial updates.
* **Print Media Layout (`@media print`):** Resets scroll containers, hides app chrome, and mirrors `<textarea>` titles into `#printNoteTitle` so multi-line headings wrap cleanly when printed.

