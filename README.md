# Jotally
### Open. Jot. Done. 
### Everything jotted, nothing lost!


# Jotally — минималистичный Local-First блокнот (PWA) / Minimalist Local-First Notes (PWA)

<img width="1654" height="994" alt="image" src="https://github.com/user-attachments/assets/51bd0ea0-672c-4b50-9708-dc8b153d5878" />
<img width="494" height="996" alt="image" src="https://github.com/user-attachments/assets/cc32e574-eada-4609-b908-22ecc28e27a6" />



[Русский](#русский) | [English](#english)

---

## Русский

Лёгкое автономное (Local-First) PWA-приложение для ведения заметок, задач и личной базы знаний в стиле Google Keep / Notally с поддержкой сквозного шифрования (E2EE) и синхронизацией через собственные облачные хранилища. Установка PWA - https://vmaximoff.github.io/notally-pwa/

**Инструкция для пользователей:** [Руководство по установке и работе (USER_GUIDE.md)](./USER_GUIDE.md)

### Основные возможности

#### Редактор и организация заметок
- **Блочный редактор:** обычные абзацы, подзаголовки (`##`), маркированные списки (`-`), интерактивные чек-листы (`[ ]` / `[x]`), цитаты (`>`), сворачиваемые датированные комментарии (`// ДД.ММ.ГГ | текст`), инлайн-форматирование (`**жирный**`, `` `код` `` с копированием по клику) и кликабельные ссылки.
- **Статусы и навигация:** разделы «Все заметки», «Важные» (закреплённые), «Задачи» (единый агрегатор всех невыполненных чек-листов), «Теги» (каталог с сортировкой по популярности и алфавиту), **«Фото»** (галерея всех изображений 4 в ряд), «Карта связей», «Архив» и «Корзина» (с мягким удалением и полным стиранием).
- **Плашки статусов и метаданные:** в редакторе отображаются цветные статусные плашки (`ВАЖНОЕ`, `АРХИВ`, `КОРЗИНА`), живая мета-строка с временем изменения, количеством фото и слов, а в нижней служебной строке — дата первичного создания заметки (`Исх. ДД.ММ.ГГГГ`).
- **Медиа и галерея:** пакетная загрузка изображений из галереи и съёмка с камеры с автоматическим сжатием в `WebP` на клиенте, просмотр в лайтбоксе с копированием в буфер обмена, а также отдельный экран **«Фото»** (сетка 4×N с группировкой по датам и переключателем сортировки по дате создания или изменения).
- **Двусторонние связи и Карта связей (Graph View):** связывание заметок между собой с отображением исходящих и входящих ссылок (backlinks). Интерактивный граф на HTML5 Canvas с раздельной шкалой масштабирования координат, семантическим скрытием подписей на дальнем зуме (LOD), фильтрами `# Теги` и `Связанные`.
- **PDF-документы и раздел «Документы»:** прикрепление PDF-файлов (до 20 МБ) в виде плашек под полоской заголовка заметки (с E2EE-шифрованием и синхронизацией в облако), а также отдельный экран **«Документы»** со счётчиком в меню и сортировкой по дате или алфавиту.
- **Локализация на лету (`RU ↔ EN`):** мгновенное переключение языка интерфейса в боковом меню (`i18n.js`) без перезагрузки и без затрагивания пользовательских заметок и имён файлов.
- **Потоковые резервные копии (`Blob chunks`):** экспорт и импорт полного JSON-бэкапа порциями без ограничения на размер файла и без риска нехватки памяти на мобильных устройствах.

### Горячие клавиши (для десктопа)
* **`Ctrl / Cmd + K`** или **`/`** *(вне поля ввода)* — мгновенный переход в строку поиска.
* **`Ctrl / Cmd + N`** или **`N`** *(вне поля ввода, работает на любой раскладке)* — создать новую заметку.
* **`Esc`** — поочерёдно закрывает диалог подтверждения, просмотрщик PDF, лайтбокс фото, сбрасывает массовое выделение карточек или закрывает текущую заметку.



#### Облачная синхронизация и приватность
- **Три облачных провайдера на выбор:** GitHub (REST API), Яндекс Диск (OAuth + опциональный CORS-прокси) и Dropbox (OAuth PKCE).
- **Сквозное шифрование (E2EE):** опциональное клиентское шифрование заметок и изображений (`AES-256-GCM` + `PBKDF2` на базе встроенного Web Crypto API) перед отправкой в облако.
- **Быстрая 2-фазная синхронизация:** мгновенная загрузка и слияние текстового индекса (`notally_index.json`) за 1–2 секунды с последующей параллельной загрузкой/выгрузкой изображений в 4 потока и ленивой подгрузкой фото при открытии заметки.
- **Автоочистка истории GitHub:** автоматическое (раз в 14 дней) и ручное сжатие истории репозитория до 1 актуального корневого коммита (`squash`) для освобождения места и удаления старых ревизий фото.
- **Перенос настроек по QR-коду:** встроенный автономный генератор QR-кодов (`qrcode.js`, SVG без внешних CDN) и сканер камерой (`BarcodeDetector`) для быстрого переноса токенов облака и мастер-пароля на новое устройство.
- **Резервное копирование:** полный экспорт и импорт базы заметок и изображений в локальный JSON-файл.

#### Интерфейс и PWA
- **Три режима отображения ленты:** плитка (2 колонки), список с превью и компактный текстовый режим.
- **Темы оформления:** светлая тема и тёмная тема в эстетике Telegram (`#17212b` / `#242f3d`) с сохранением контрастных пастельных E-Ink карточек и адаптацией системных панелей iOS / Android WebAPK.
- **Полная автономность:** кэширование статики через Service Worker (`sw.js`), тихая фоновая проверка обновлений при открытии меню и отображение кнопки «Обновить приложение» только при появлении новой версии.

### Структура проекта

```text
├── index.html              # Разметка экранов, бокового меню, редактора и модальных окон
├── manifest.json           # Манифест PWA (иконки, standalone-режим, системные цвета)
├── sw.js                   # Service Worker (оффлайн-кэш статики и управление версиями)
├── app.js                  # Точка входа, инициализация базы, фоновая регистрация и проверка SW
├── db.js                   # Обёртка над IndexedDB (хранилища notes и images, очистка мусора)
├── utils.js                # Сжатие в WebP, форматирование дат (createdAt/updatedAt), палитры, инлайн-разметка
├── crypto.js               # Клиентское E2EE-шифрование (Web Crypto API: PBKDF2 + AES-GCM)
├── sync.js                 # Драйверы GitHub / Яндекс Диск / Dropbox, 2-фазный merge, пул фото, GitHub squash
├── qrcode.js               # Автономный оффлайн-генератор QR-кодов в SVG (Zero-Dependencies)
├── feed.js                 # Рендер ленты заметок с группировкой по датам и галереи «Фото»
├── editor.js               # Блочный редактор, режим чтения/правки, backlinks, шаринг и мета-панель
├── tasks.js                # Роутер экранов (switchScreen), агрегатор задач, каталог тегов и бейджи меню
├── graph.js                # Интерактивный граф связей (Canvas, Spatial Grid, LOD)
├── ui.js                   # Обработчики интерфейса, темы, QR-сканер, модальные окна настроек
├── backup.js               # Экспорт и импорт полного JSON-бэкапа
|── i18n.js                 # Автоматическая локализация интерфейса RU <-> EN на лету (MutationObserver)
├── WORKSPACES_SPEC.md      # ТЗ на будущий релиз: общие пространства (Workspaces) и блокировка lockedBy
├── MESSENGER_CONCEPT.md    # Концепт-документ децентрализованного E2EE-мессенджера на базе движка
└── css/
    ├── base.css            # Базовые переменные, типографика, сетка и нижняя статус-строка
    ├── cards.css           # Стили карточек, режимов отображения (плитка/список/компакт) и галереи «Фото»
    ├── editor.css          # Стили блочного редактора, тулбара, статусных плашек и лайтбокса
    ├── navigation.css      # Стили шапки, бокового меню (Drawer) и элементов управления графом
    └── themes.css          # Тёмная тема (палитра Telegram) и контрастные стили E-Ink карточек
```

### Быстрый старт

1. Разместите файлы на любом статическом хостинге с HTTPS (например, GitHub Pages) или запустите локальный HTTP-сервер.
2. Откройте приложение в браузере и при необходимости установите на домашний экран («На экран Домой» / «Установить приложение»).
3. Для облачной синхронизации откройте **Меню → Настройки облака**, выберите провайдера (GitHub, Яндекс Диск или Dropbox), укажите ключи доступа и при желании включите E2EE-шифрование.

---
<img width="499" height="997" alt="image" src="https://github.com/user-attachments/assets/9668f04e-ba74-4a19-b4ee-4370bbff9082" />
## English

A lightweight, offline-first (Local-First) PWA for notes, tasks, and personal knowledge management inspired by Google Keep / Notally, featuring end-to-end encryption (E2EE) and synchronization via your own cloud storage. Setup as PWA - https://vmaximoff.github.io/notally-pwa/

**User Guide:** [Installation & Beginner's Guide (USER_GUIDE.md)](./USER_GUIDE.md)


### Key Features

#### Editor & Note Organization
- **Block-Based Editor:** plain paragraphs, subheadings (`##`), bulleted lists (`-`), interactive checklists (`[ ]` / `[x]`), quotes (`>`), collapsible dated comments (`// DD.MM.YY | text`), inline formatting (`**bold**`, click-to-copy `` `code` ``), and clickable URLs.
- **Views & Navigation:** All Notes, Important (pinned), Tasks (unified aggregator of all uncompleted checklist items), Tags (directory sorted by popularity or alphabetically), **Photos** (4-column media gallery), Graph View, Archive, and Trash (soft delete and permanent purge).
- **Status Badges & Metadata:** color-coded status badges in the editor (`ВАЖНОЕ` / Important, `АРХИВ` / Archive, `КОРЗИНА` / Trash), a live metadata bar showing last edit time, photo count, and word count, plus the original creation date (`Исх. DD.MM.YYYY`) in the bottom status bar.
- **Media & Photos Gallery:** batch image picking from gallery and camera capture with client-side `WebP` compression, lightbox viewer with clipboard copy, and a dedicated **Photos** gallery (4 square tiles per row, grouped by date with a toggle between creation date and modification date).
- **Bidirectional Links & Graph View:** note-to-note linking with outgoing links and backlinks. Interactive HTML5 Canvas graph with decoupled coordinate scaling, semantic Level-of-Detail (LOD) label filtering, and `# Tags` / `Connected` filters.
- **PDF Attachments & "Documents" Directory:** attach PDF files (up to 20 MB) as chips beneath the note title (with E2EE and cloud sync), plus a dedicated **Documents** screen with a drawer counter and sorting by date or alphabetically.
- **On-the-Fly Localization (`RU ↔ EN`):** instant UI language switching in the side drawer (`i18n.js`) without page reloads and without altering user note content or filenames.
- **Streaming Chunked Backups (`Blob chunks`):** export and import full JSON backups in chunks with no file size ceiling and zero mobile OOM risk.

### Keyboard Shortcuts (Desktop)
* **`Ctrl / Cmd + K`** or **`/`** *(when not typing)* — focus the search bar instantly.
* **`Ctrl / Cmd + N`** or **`N`** *(when not typing, layout-independent)* — create a new note.
* **`Esc`** — sequentially closes confirmation dialogs, the PDF viewer, photo lightbox, clears multi-selection, or closes the active note editor.


#### Cloud Sync & Privacy
- **Three Cloud Providers:** GitHub (REST API), Yandex Disk (OAuth + optional CORS proxy), and Dropbox (OAuth PKCE).
- **End-to-End Encryption (E2EE):** optional client-side encryption for both notes and images (`AES-256-GCM` + `PBKDF2` via native Web Crypto API) before uploading to the cloud.
- **Fast 2-Phase Sync:** instant text index (`notally_index.json`) sync and merge in 1–2 seconds, followed by a 4-worker parallel image upload/download pool and on-demand lazy image fetching when opening a note.
- **GitHub History Squash:** automatic (every 14 days) and manual repository history squashing down to a single root commit (`parents: []`) to reclaim storage and purge deleted image revisions.
- **QR Code Config Transfer:** built-in zero-dependency SVG QR generator (`qrcode.js`) and camera scanner (`BarcodeDetector`) to transfer cloud tokens and master passwords to another device in seconds.
- **Local Backup:** full JSON export and import of notes and images.

#### Interface & PWA
- **Three Feed Layouts:** 2-column Masonry/Grid, List with thumbnails, and Compact text view.
- **Themes:** Light theme and Telegram-inspired Dark theme (`#17212b` / `#242f3d`) preserving high-contrast pastel E-Ink cards and native iOS / Android WebAPK system bar styling.
- **Full Offline Support:** static asset caching via Service Worker (`sw.js`), silent update checks when opening the drawer, and a dynamic "Update App" button shown only when a new version is available.

### Quick Start

1. Host the static files on any HTTPS server (e.g., GitHub Pages) or run a local HTTP server.
2. Open the app in your browser and install it to your home screen ("Add to Home Screen" / "Install App").
3. Open **Menu → Cloud Settings**, choose a provider (GitHub, Yandex Disk, or Dropbox), enter your credentials, and optionally enable E2EE.

---

## Лицензия / License

**Jotally PWA** распространяется по модели двойного лицензирования (**Dual Licensing**):
* **GNU AGPLv3** — бесплатно для личного использования и open-source проектов при условии сохранения открытости исходного кода ([LICENSE](./LICENSE)).
* **Коммерческая лицензия** — для встраивания в закрытые коммерческие продукты и сервисы без обязательств AGPLv3 ([COMMERCIAL-LICENSE.md](./COMMERCIAL-LICENSE.md)).

**Jotally PWA** is dual-licensed:
* **GNU AGPLv3** — free for personal and open-source use under the terms of the [GNU Affero General Public License v3.0](./LICENSE).
* **Commercial License** — required for integration into proprietary commercial products without AGPLv3 copyleft obligations ([COMMERCIAL-LICENSE.md](./COMMERCIAL-LICENSE.md)).
