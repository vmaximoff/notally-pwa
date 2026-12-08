# Jotally
### Open. Jot. Done. 
### Everything jotted, nothing lost!
[English](#english) | [Русский](#русский)

# Jotally — минималистичный Local-First блокнот (PWA) / Minimalist Local-First Notes (PWA)

[Русский](#русский) | [English](#english)

---

## Русский

**Jotally** — лёгкое, быстрое и полностью автономное прогрессивное веб-приложение (PWA) для заметок, чек-листов и личной базы знаний в духе Notally / Google Keep и упрощённого Obsidian. Работает на iOS, iPadOS, Android и десктопах без бэкенд-сервера.

### Ключевые возможности

#### Редактор и форматирование
* **Блочная структура:** Обычный текст, подзаголовки (`##`), маркированные списки (`-`), интерактивные чек-листы (`[ ]` / `[x]`) и цитаты/выноски (`>`).
* **Лёгкое inline-форматирование:** Выделение **жирным** (`**текст**`), моноширинный `` `код` `` (с копированием в один тап в режиме чтения) и автоматическое распознавание внешних URL-ссылок.
* **Режим чтения и редактирования:** Заметки открываются в безопасном режиме просмотра без случайных нажатий; переключатель в шапке переводит в режим правки.
* **Палитра карточек:** Пастельные E-Ink оттенки с автоматической адаптацией контраста в светлой и тёмной темах.

#### Организация и навигация
* **Хронологическая лента:** Автоматическая группировка заметок по дате последнего изменения (`Сегодня`, `Вчера`, `Неделя`, `Месяц`, `Месяц-Год`) с переключением вида **Плитка / Список**.
* **Важное (Pin):** Закрепление приоритетных заметок кнопкой в шапке редактора, оранжевая индикация в ленте и отдельный раздел в меню.
* **Мои задачи:** Единый агрегатор всех открытых пунктов чек-листов из всех заметок с переходом к исходной заметке.
* **Каталог тегов и автодополнение:** Отдельный раздел со всеми тегами (группировка по алфавиту или популярности со счётчиками) + умные подсказки в редакторе с разворачиваемым облаком для 100+ тегов.
* **Двусторонние ссылки (Backlinks):** Связывание заметок между собой по ID с отображением исходящих и обратных ссылок.
* **Корзина и автоочистка:** Удалённые заметки попадают в Корзину с возможностью восстановления или полного физического затирания контента и фото. Записи старше 30 дней удаляются автоматически.

#### Медиа, PWA и резервное копирование
* **Фото и камера:** Сжатие изображений на клиенте в `WebP` (до 1280px), Hero-обложка, полноэкранный лайтбокс, выбор между съёмкой на камеру и галереей, фоновая очистка неиспользуемых файлов.
* **Быстрые действия (PWA):** Ярлыки при удержании иконки приложения (*Новая заметка*, *Мои задачи*, *Важное*) и приём текста/ссылок через системное меню «Поделиться» (Android).
* **Автономные бэкапы:** Полный экспорт и умный импорт (merge по дате изменения) в единый `.json` файл вместе с вложенными изображениями.

### Облачная синхронизация (Serverless)

Приложение хранит все данные локально в `IndexedDB` и при наличии сети синхронизируется с выбранным облаком (разрешение конфликтов по принципу *Last-Write-Wins* по полю `updatedAt`).

#### Вариант 1: GitHub (Приватный репозиторий)
1. Создайте пустой **приватный** репозиторий на GitHub (например, `jotally-data`).
2. Выпустите **Fine-grained Personal Access Token** с правами **Contents: Read and write** только для этого репозитория.
3. В **Меню → Настройки облака** выберите провайдер **GitHub**, укажите владельца, имя репозитория и токен.

#### Вариант 2: Яндекс Диск (Папка приложения)
1. Зарегистрируйте приложение на [oauth.yandex.ru](https://yandex.ru) с правом доступа **`cloud_api:disk.app_folder`**.
2. В настройках Jotally выберите провайдер **Яндекс Диск**, вставьте **ClientID** и получите **OAuth-токен**.
3. **CORS-прокси для скачивания:** Поскольку CDN-серверы скачивания Яндекс Диска (`downloader.disk.yandex.ru`) не отдают заголовок `Access-Control-Allow-Origin`, для работы в браузере требуется лёгкий CORS-прокси (например, бесплатный Cloudflare Worker, проксирующий запросы вида `/?url=<encoded_yandex_url>`). Укажите его адрес в поле **CORS-прокси URL**.

---

## English

**Jotally** is a lightweight, fast, and fully offline Progressive Web App (PWA) for notes, checklists, and personal knowledge management inspired by Notally, Google Keep, and a streamlined Obsidian. It runs on iOS, iPadOS, Android, and desktop browsers with zero backend servers.

### Key Features

#### Editor & Formatting
* **Block-Based Structure:** Plain text, subheadings (`##`), bulleted lists (`-`), interactive checklists (`[ ]` / `[x]`), and blockquotes/callouts (`>`).
* **Lightweight Inline Formatting:** **Bold** (`**text**`), monospace `` `code` `` (tap to copy in read mode), and automatic external URL detection.
* **Read & Edit Modes:** Notes open in a safe read-only mode to prevent accidental edits; a header toggle switches to editing.
* **Card Color Palette:** Pastel E-Ink shades with automatic contrast adaptation across light and dark themes.

#### Organization & Navigation
* **Chronological Feed:** Automatic grouping by last modified date (`Today`, `Yesterday`, `Week`, `Month`, `Month-Year`) with a **Grid / List** view toggle.
* **Important (Pin):** Pin priority notes from the editor header, highlighted with an orange star in the feed and a dedicated menu view.
* **My Tasks:** Unified aggregator of all unchecked checklist items across all notes with direct navigation to the source note.
* **Tags Directory & Autocomplete:** Dedicated view listing all tags (grouped alphabetically or by popularity with counters) plus smart editor suggestions with an expandable tag cloud built for 100+ tags.
* **Bidirectional Links (Backlinks):** Link notes together by ID with outgoing and incoming backlink chips.
* **Trash & Auto-Cleanup:** Deleted notes move to Trash where they can be restored or permanently purged (wiping text and WebP images). Tombstones older than 30 days are automatically purged.

#### Media, PWA & Backups
* **Photos & Camera:** Client-side `WebP` compression (up to 1280px), hero cover image, full-screen lightbox, camera/gallery picker popover, and background cleanup of orphaned images.
* **PWA Quick Actions:** Home screen icon long-press shortcuts (*New Note*, *My Tasks*, *Important*) and Web Share Target support (Android) to capture text/links from other apps.
* **Offline Backups:** Full export and smart timestamp-based merge import in a single `.json` file including embedded images.

### Cloud Synchronization (Serverless)

All data is stored locally in `IndexedDB` and synced asynchronously with your chosen cloud provider when online (conflict resolution via *Last-Write-Wins* using `updatedAt`).

#### Option 1: GitHub (Private Repository)
1. Create an empty **private** repository on GitHub (e.g., `jotally-data`).
2. Generate a **Fine-grained Personal Access Token** with **Contents: Read and write** permission scoped to that repository.
3. Open **Menu → Cloud Settings**, select **GitHub**, and enter the owner, repository name, and token.

#### Option 2: Yandex Disk (App Folder)
1. Register an app at [oauth.yandex.ru](https://yandex.ru) with the **`cloud_api:disk.app_folder`** scope.
2. In Jotally Cloud Settings, select **Yandex Disk**, enter your **ClientID**, and obtain an **OAuth token**.
3. **Download CORS Proxy:** Because Yandex Disk download CDN servers (`downloader.disk.yandex.ru`) omit the `Access-Control-Allow-Origin` header, browser downloads require a lightweight CORS proxy (e.g., a free Cloudflare Worker forwarding `/?url=<encoded_yandex_url>`). Enter its URL in the **CORS Proxy URL** field.

---

## Project Structure / Структура файлов

Zero-build Vanilla JS / HTML5 / CSS3 stack. Deploy directly to any HTTPS static host (GitHub Pages, Netlify, Vercel, etc.):

```text
/
├── index.html          # Main markup, modals, drawer menu, script/CSS imports
├── manifest.json       # PWA manifest, icon, app shortcuts, and share_target
├── sw.js               # Service Worker for offline caching and API bypass
├── icon.svg            # Vector app icon
├── db.js               # IndexedDB layer (notes, WebP compression, local GC)
├── utils.js            # Date formatting, grouping, safe inline Markdown/URL parser
├── sync.js             # Cloud sync drivers (GitHub API, Yandex Disk API) & cloud GC
├── editor.js           # Block editor, tag autocomplete, backlinks, read/edit modes
├── feed.js             # Chronological notes feed & card rendering
├── tasks.js            # Tasks aggregator, Tags directory, screen router & badges
├── backup.js           # Full JSON backup export & smart merge import
├── ui.js               # DOM event bindings, themes, drawer navigation, popovers
├── app.js              # Entry point, SW registration, launch/share URL handling
└── css/
    ├── base.css        # CSS variables, header, status bar, buttons, dialogs
    ├── cards.css       # Card grid, list view, tasks view, and tags directory
    ├── editor.css      # Editor modal, blocks, meta footer, tag suggestion bar
    ├── navigation.css  # Side drawer, image gallery, lightbox, backlink picker
    └── themes.css      # Dark theme (body.dark) and E-Ink pastel card overrides
```


---

## Лицензия / License

**Jotally PWA** распространяется по модели двойного лицензирования (**Dual Licensing**):
* **GNU AGPLv3** — бесплатно для личного использования и open-source проектов при условии сохранения открытости исходного кода ([LICENSE](./LICENSE)).
* **Коммерческая лицензия** — для встраивания в закрытые коммерческие продукты и сервисы без обязательств AGPLv3 ([COMMERCIAL-LICENSE.md](./COMMERCIAL-LICENSE.md)).

**Jotally PWA** is dual-licensed:
* **GNU AGPLv3** — free for personal and open-source use under the terms of the [GNU Affero General Public License v3.0](./LICENSE).
* **Commercial License** — required for integration into proprietary commercial products without AGPLv3 copyleft obligations ([COMMERCIAL-LICENSE.md](./COMMERCIAL-LICENSE.md)).
