# Архитектура Jotally PWA / Jotally PWA Architecture

[Русский](#русский) | [English](#english)

---

## Русский

### 1. Общие принципы
* **Zero-Build / Vanilla Stack:** Приложение построено без фреймворков, бандлеров и транспиляторов (ES6+ Vanilla JS, модульный CSS). Это обеспечивает мгновенный запуск, минимальный вес и простоту хостинга на любом статическом сервере.
* **Local-First & Offline-First:** Все операции чтения и записи выполняются мгновенно против локальной базы `IndexedDB`. Облачная синхронизация работает асинхронно в фоне с дебаунсом (`3.5 сек` после последнего изменения).
* **Кэширование (Service Worker):** Файл `sw.js` использует стратегию *Cache-First* для статических ассетов приложения с `{ ignoreSearch: true }` (для корректной работы PWA Shortcuts и Web Share Target в офлайне). Запросы к API облачных провайдеров (`github.com`, `yandex.net`, `yandex.ru`, `workers.dev`) исключены из перехвата кэшем.

### 2. Модель данных (`IndexedDB`)

База данных `notally_pwa_db` содержит два хранилища объектов (`objectStores`):

#### Хранилище `notes` (ключ: `id`)
```json
{
  "id": "note_1733580000000",
  "title": "Заголовок заметки",
  "body": "## Подзаголовок\n- Пункт\n[ ] Задача\n> Цитата с **жирным** и `кодом`",
  "tags": ["#работа", "#идеи"],
  "links": ["note_1733570000000"],
  "images": ["a1b2c3d4e5f6..."],
  "color": "#ffffff",
  "pinned": false,
  "deleted": false,
  "purged": false,
  "updatedAt": 1733580123456
}
```
* `body`: Хранится в чистом текстовом/Markdown-представлении, что упрощает сквозной поиск, diff-синхронизацию и бэкапы.
* `deleted` и `purged`: Реализация паттерна *Tombstones* (надгробий). При обычном удалении ставится `deleted: true` (заметка видна в **Корзине** и может быть восстановлена). При окончательном стирании контент и картинки удаляются, а в базе остаётся лёгкий маркер `{ id, deleted: true, purged: true, updatedAt }` для передачи сигнала удаления на другие устройства.

#### Хранилище `images` (ключ: `hash`)
```json
{
  "hash": "sha256_or_fnv_hash",
  "dataUrl": "data:image/webp;base64,...",
  "base64": "...",
  "synced_github": true,
  "synced_yandex": true
}
```
* Изображения при добавлении сжимаются через `<canvas>` в формат `image/webp` (ширина до `1280px`, качество `0.8`) и дедуплицируются по контентному хэшу.

### 3. Модульная структура и потоки данных

#### Слой данных и утилит
* **`db.js`**: Инициализация `IndexedDB` (с fallback в память при ограничениях приватного режима), CRUD-операции, сжатие фото, подсчёт статистики хранилища и локальная очистка осиротевших картинок (`cleanupOrphanLocalImages`).
* **`utils.js`**: Парсинг тегов, форматирование относительных дат, хронологическая группировка (`getDateGroupInfo`), безопасный DOM-парсер inline-разметки (`renderRichInline` для URL, `**bold**`, `` `code` ``).
* **`backup.js`**: Сериализация активных заметок и связанных `base64`-изображений в единый JSON-файл и слияние при импорте (`incoming.updatedAt > local.updatedAt`).

#### Слой синхронизации и сборки мусора (`sync.js`)
1. **Локальный GC:** Перед началом синхронизации удаляет из `IndexedDB` картинки, на которые не ссылается ни одна активная или находящаяся в корзине заметка.
2. **Выгрузка новых медиа:** Загружает в облако (`images/<hash>.webp`) локальные картинки, у которых отсутствует флаг `synced_<provider>`.
3. **Загрузка и слияние индекса (`notally_index.json`):**
   * **Очистка старых надгробий (TTL 30 дней):** Записи с `deleted: true` старше 30 суток физически удаляются из `IndexedDB` и `remoteMap`.
   * **Merge:** Сравнение записей по `updatedAt` (Last-Write-Wins). Более свежие локальные записи пушатся в облако, более свежие облачные сохраняются локально с докачкой недостающих `.webp`.
4. **Облачный GC:** Сравнивает список файлов в облачной папке `images/` с актуальным `remoteMap` и удаляет осиротевшие картинки из облака.

#### Слой представления и контроллеров
* **`app.js`**: Точка входа — регистрация `sw.js`, запрос `navigator.storage.persist()`, инициализация UI/БД и обработка параметров запуска (`?action=new|tasks|important` и `share_target` `?title=...&text=...&url=...`).
* **`ui.js`**: Единая регистрация обработчиков событий DOM, управление боковым меню (`Drawer`), темой, видом сетки и настройками провайдеров.
* **`feed.js`**: Отрисовка хронологических групп и карточек заметок, интерактивное переключение чекбоксов прямо из ленты.
* **`editor.js`**: Управление модальным окном заметки, строками-блоками (`contentEditable`), сохранением исходного Markdown в `dataset.rawText` при переключении в режим чтения, автодополнением тегов и двусторонними ссылками.
* **`tasks.js`**: Маршрутизация экранов (`switchScreen`), агрегация чекбоксов (`renderTasksScreen`), каталог тегов (`renderTagsScreen`) и обновление бейджей в меню.

---

## English

### 1. Core Principles
* **Zero-Build / Vanilla Stack:** Built without frameworks, bundlers, or transpilers (ES6+ Vanilla JS, modular CSS). This ensures instant startup, minimal footprint, and effortless deployment on any static host.
* **Local-First & Offline-First:** All read/write operations execute immediately against `IndexedDB`. Cloud synchronization runs asynchronously in the background with a `3.5s` debounce after the last edit.
* **Caching (Service Worker):** `sw.js` uses a *Cache-First* strategy for static app assets with `{ ignoreSearch: true }` (ensuring PWA Shortcuts and Web Share Target work offline). Cloud API endpoints (`github.com`, `yandex.net`, `yandex.ru`, `workers.dev`) bypass cache interception.

### 2. Data Model (`IndexedDB`)

The `notally_pwa_db` database consists of two object stores:

#### `notes` Store (keyPath: `id`)
```json
{
  "id": "note_1733580000000",
  "title": "Note Title",
  "body": "## Subheading\n- Bullet item\n[ ] Task\n> Quote with **bold** and `code`",
  "tags": ["#work", "#ideas"],
  "links": ["note_1733570000000"],
  "images": ["a1b2c3d4e5f6..."],
  "color": "#ffffff",
  "pinned": false,
  "deleted": false,
  "purged": false,
  "updatedAt": 1733580123456
}
```
* `body`: Stored in plain text / lightweight Markdown format for fast full-text search, diff sync, and portable backups.
* `deleted` & `purged`: Implements the *Tombstones* pattern. Soft deletion sets `deleted: true` (visible in **Trash** and restorable). Permanent purging wipes content and WebP images, leaving a minimal tombstone `{ id, deleted: true, purged: true, updatedAt }` to propagate deletion across devices.

#### `images` Store (keyPath: `hash`)
```json
{
  "hash": "sha256_or_fnv_hash",
  "dataUrl": "data:image/webp;base64,...",
  "base64": "...",
  "synced_github": true,
  "synced_yandex": true
}
```
* Attached images are resized via `<canvas>` to `image/webp` (max width `1280px`, quality `0.8`) and deduplicated by content hash.

### 3. Modular Architecture & Data Flow

#### Data & Utilities Layer
* **`db.js`**: `IndexedDB` initialization (with in-memory fallback for restricted private browsing), CRUD operations, WebP compression, storage usage stats, and local orphaned image cleanup (`cleanupOrphanLocalImages`).
* **`utils.js`**: Tag parsing, relative date formatting, chronological grouping (`getDateGroupInfo`), and safe DOM-based inline parser (`renderRichInline` for URLs, `**bold**`, `` `code` ``).
* **`backup.js`**: Serializes active notes and linked `base64` images into a single JSON file and performs timestamp-based merge on import (`incoming.updatedAt > local.updatedAt`).

#### Synchronization & Garbage Collection Layer (`sync.js`)
1. **Local GC:** Before syncing, removes any images from `IndexedDB` not referenced by any active or trashed note.
2. **Media Upload:** Uploads local images missing the `synced_<provider>` flag to `images/<hash>.webp`.
3. **Index Download & Merge (`notally_index.json`):**
   * **Tombstone Expiry (30-day TTL):** Records with `deleted: true` older than 30 days are physically removed from both `IndexedDB` and `remoteMap`.
   * **Merge:** Compares records by `updatedAt` (Last-Write-Wins). Newer local notes are pushed to the cloud; newer remote notes are saved locally along with missing `.webp` files.
4. **Cloud GC:** Compares files in the cloud `images/` folder against the active `remoteMap` and deletes orphaned remote images.

#### Presentation & Controllers Layer
* **`app.js`**: Entry point — registers `sw.js`, requests `navigator.storage.persist()`, initializes UI/DB, and handles launch parameters (`?action=new|tasks|important` and `share_target` `?title=...&text=...&url=...`).
* **`ui.js`**: Central DOM event bindings, side drawer management, theme/view toggles, and cloud provider settings.
* **`feed.js`**: Renders chronological note groups and cards, including direct checklist toggling from the feed.
* **`editor.js`**: Manages the note editor modal, `contentEditable` block rows, preserving raw Markdown in `dataset.rawText` during read mode, tag autocomplete, and bidirectional links.
* **`tasks.js`**: Screen router (`switchScreen`), checklist aggregator (`renderTasksScreen`), tags directory (`renderTagsScreen`), and drawer badge counters.
