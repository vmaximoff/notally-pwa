# Notally PWA Project Architecture

**Notally PWA** is a lightweight, cross-platform note-taking web application (iOS, iPadOS, Android, Desktop) built on a **Local-First** architecture with serverless background synchronization via a private GitHub repository.

---

## 1. Repository File Structure

```text
notally-pwa/
├── index.html       # UI skeleton and modal dialogs
├── style.css        # Styling, responsive grid/list layouts, and dark theme
├── manifest.json    # PWA manifest for "Add to Home Screen" installation
├── sw.js            # Service Worker for offline support and asset caching
├── db.js            # Local IndexedDB storage and WebP image compression
├── utils.js         # Color palettes, relative date formatting, and tag parser
├── sync.js          # Two-way synchronization engine via GitHub API
├── editor.js        # Block-based note editor and fullscreen image lightbox
├── feed.js          # Main note feed (grid/list) and tag filtering bar
├── ui.js            # Side drawer menu, theme/view toggles, and dialogs
├── app.js           # Application entry point and initialization
└── ARCHITECTURE.md  # Project architecture documentation (this file)
```

---

## 2. File Responsibilities

### Skeleton, Styles, and PWA Infrastructure
* **`index.html`** — Contains clean HTML markup: top header with search bar, tag filter bar, main note container, slide-out side drawer menu, and modal overlays (note editor, GitHub settings, delete confirmation dialog, and fullscreen image lightbox).
* **`style.css`** — Handles all Material Design styling: fixed-height card grid (`245px` height, centered `960px` max-width on wide screens), compact list view, visual editor blocks, and full dark theme support (`body.dark`).
* **`manifest.json`** — PWA metadata (app name, `standalone` display mode without browser address bar, and embedded Base64 PNG icons for reliable installation on Android and iOS).
* **`sw.js`** — Intercepts network requests (excluding `://github.com`) and serves cached assets (`CACHE_NAME`) for instant offline startup. *Note: Increment `CACHE_NAME` whenever any project file is modified.*

### JavaScript Modules (Strict Load Order in `index.html`)
1. **`db.js`** — Local persistence layer:
   * Initializes `IndexedDB` (`NotallyLocalDB`) with two object stores: `notes` and `images`.
   * Provides an in-memory fallback if `IndexedDB` is restricted by the browser.
   * Compresses uploaded images via `<canvas>` down to `1280px` max width in `WebP` format (`0.8` quality).
2. **`utils.js`** — Helpers and UI state:
   * Manages active view mode (`grid` / `list`), theme (`light` / `dark`), and tag filter state.
   * Maps light pastel note colors to dark-mode equivalents (`DARK_COLOR_MAP`).
   * Formats last-edited timestamps ("today", "yesterday", "X days ago" up to 30 days, then `DD.MM.YYYY`) and normalizes `#tags`.
3. **`sync.js`** — Serverless cloud sync engine:
   * Uploads unsynced local images to `images/{hash}.webp` in the private GitHub repository.
   * Fetches `notally_index.json`, resolves conflicts using `updatedAt` timestamps (latest edit wins), and downloads missing images.
   * Triggers automatically 3.5 seconds after note edits (`scheduleSync`) or manually from the side drawer.
4. **`editor.js`** — Visual block editor:
   * Parses Markdown syntax (`## `, `- `, `[ ] `, `[x] `) into interactive editable rows inside a single `contentEditable` container (allowing multi-line text selection and deletion).
   * Handles `Enter` (auto-continues lists/checklists) and `Backspace` (exits list formatting).
   * Manages note color selection and fullscreen image previews (`openLightbox`).
5. **`feed.js`** — Main screen and search:
   * Renders the clickable tag filter bar (`renderTagsBar`).
   * Filters notes by search query (title, body, tags) and active tag.
   * Renders note cards with uniform thumbnail cropping (`object-fit: cover`), the first 5 non-empty lines, interactive checkboxes, and last-edited dates.
6. **`ui.js`** — Controls and modal bindings:
   * Binds header buttons, slide-out drawer menu, Grid/List toggle, Dark/Light theme toggle, delete confirmation dialog, and GitHub settings form.
7. **`app.js`** — Entry point:
   * Registers the Service Worker, requests persistent storage (`navigator.storage.persist()`), applies saved theme and view preferences, initializes `IndexedDB`, renders the feed, and runs initial sync.

---

## 3. Data Schema

### Note Object (Stored in `IndexedDB` and `notally_index.json`)
```json
{
  "id": "note_1733172000000",
  "title": "Note Title",
  "body": "## Subheading\n[ ] Unchecked item\n[x] Checked item\n- Bullet item",
  "tags": ["#work", "#ideas"],
  "color": "#fff475",
  "images": ["img_1733172005123_a1b2c"],
  "updatedAt": 1733172010000,
  "deleted": false
}
```

### Private Data Repository (`notally-data`) Layout
* `notally_index.json` — Master JSON dictionary of all notes (retains `deleted: true` flags to propagate deletions across devices).
* `images/img_*.webp` — Binary compressed WebP image files.


# Архитектура проекта Notally PWA

**Notally PWA** — лёгкое кроссплатформенное веб-приложение для заметок (iOS, iPadOS, Android, Desktop), работающее по принципу **Local-First** с фоновой бессерверной синхронизацией через приватный репозиторий GitHub.

---

## 1. Структура файлов репозитория

```text
notally-pwa/
├── index.html       # Каркас интерфейса и модальные окна
├── style.css        # Стили, адаптивная сетка и тёмная тема
├── manifest.json    # PWA-манифест для установки на экран «Домой»
├── sw.js            # Service Worker для офлайн-работы и кэширования
├── db.js            # Локальная база IndexedDB и сжатие фото в WebP
├── utils.js         # Цветовые палитры, даты и парсер тегов
├── sync.js          # Двусторонняя синхронизация с GitHub API
├── editor.js        # Блочный редактор заметок и просмотрщик фото
├── feed.js          # Главная лента карточек/списка и фильтр по тегам
├── ui.js            # Боковое меню, переключатели темы/вида и диалоги
├── app.js           # Точка входа и инициализация приложения
└── ARCHITECTURE.md  # Документация архитектуры (этот файл)
```

---

## 2. Назначение каждого файла

### Каркас, стили и PWA-инфраструктура
* **`index.html`** — содержит только чистую HTML-разметку: шапку с поиском, панель тегов, контейнер сетки, выдвижное боковое меню (Drawer) и модальные окна (редактор заметки, настройки GitHub, диалог подтверждения удаления, полноэкранный лайтбокс).
* **`style.css`** — отвечает за весь внешний вид в стиле Material Design: фиксированную сетку карточек (`245px` высотой, ограничение ширины до `960px` на широких экранах), компактный режим списка, визуальные блоки редактора и полную поддержку тёмной темы (`body.dark`).
* **`manifest.json`** — метаданные PWA (название, режим запуска `standalone` без адресной строки браузера, встроенные PNG-иконки в Base64 для стабильной установки на Android и iOS).
* **`sw.js`** — перехватывает сетевые запросы (кроме обращений к `://github.com`) и отдаёт файлы приложения из локального кэша (`CACHE_NAME`), обеспечивая мгновенный запуск в авиарежиме. *При изменении любого файла проекта необходимо поднимать версию `CACHE_NAME`.*

### Модули JavaScript (строгий порядок загрузки в `index.html`)
1. **`db.js`** — слой локального хранения данных:
   * Инициализирует `IndexedDB` (`NotallyLocalDB`) с двумя хранилищами: `notes` (заметки) и `images` (сжатые изображения).
   * Содержит резервное хранение в оперативной памяти, если браузер блокирует `IndexedDB`.
   * Сжимает загружаемые пользователем фотографии через `<canvas>` до `1280px` в формат `WebP` (качество `0.8`).
2. **`utils.js`** — вспомогательные функции и состояние интерфейса:
   * Хранит текущие настройки режима просмотра (`grid` / `list`), темы (`light` / `dark`) и активного фильтра по тегу.
   * Адаптирует светлые пастельные цвета карточек под тёмную тему (`DARK_COLOR_MAP`).
   * Форматирует дату последней правки («сегодня», «вчера», «X дней назад» до 30 дней, далее `DD.MM.YYYY`) и нормализует `#теги`.
3. **`sync.js`** — движок облачной синхронизации без своего сервера:
   * Отправляет несжатые локально картинки в папку `images/{hash}.webp` приватного репозитория.
   * Скачивает индексный файл `notally_index.json`, сравнивает метки времени `updatedAt` (побеждает более свежая версия) и подтягивает недостающие фото.
   * Запускается автоматически через 3.5 секунды после правки заметки (`scheduleSync`) или вручную из меню.
4. **`editor.js`** — визуальный блочный редактор:
   * Преобразует текстовый Markdown-формат (`## `, `- `, `[ ] `, `[x] `) в интерактивные редактируемые строки внутри единого `contentEditable`-поля (позволяет выделять и удалять сразу несколько строк).
   * Обрабатывает клавиши `Enter` (продолжение списка) и `Backspace` (выход из списка).
   * Управляет выбором цвета карточки и полноэкранным просмотром прикреплённых фотографий (`openLightbox`).
5. **`feed.js`** — главный экран и поиск:
   * Отрисовывает горизонтальную/многострочную панель всех используемых тегов (`renderTagsBar`).
   * Фильтрует заметки по поисковому запросу (заголовок, текст, теги) и выбранному тегу.
   * Рендерит карточки с единой обрезкой миниатюр (`object-fit: cover`), первыми 5 строками контента, интерактивными чекбоксами и датой изменения.
6. **`ui.js`** — управление элементами управления и модальными окнами:
   * Связывает кнопки шапки, бокового меню (гамбургер), переключателя «Карточки / Список», переключателя тёмной темы, диалога подтверждения удаления и формы настроек GitHub.
7. **`app.js`** — точка входа:
   * Регистрирует Service Worker, запрашивает у браузера защиту от очистки локальной базы (`navigator.storage.persist()`), применяет сохранённые тему и вид, запускает `initDB()`, отрисовку ленты и первичную синхронизацию.

---

## 3. Схема хранения данных

### Локальная заметка (объект в `IndexedDB` и `notally_index.json`)
```json
{
  "id": "note_1733172000000",
  "title": "Заголовок заметки",
  "body": "## Подзаголовок\n[ ] Невыполненный пункт\n[x] Выполненный пункт\n- Обычный пункт",
  "tags": ["#работа", "#идеи"],
  "color": "#fff475",
  "images": ["img_1733172005123_a1b2c"],
  "updatedAt": 1733172010000,
  "deleted": false
}
```

### Файлы в приватном репозитории данных (`notally-data`)
* `notally_index.json` — единый словарь всех заметок (включая помеченные как `deleted: true` для корректной синхронизации удалений между устройствами).
* `images/img_*.webp` — бинарные файлы сжатых фотографий.
