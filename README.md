# Jotally
### Open. Jot. Done. 
### Everything jotted, nothing lost!
[Русский](#русский) | [English](#english)

# Jotally — минималистичный Local-First блокнот (PWA) / Minimalist Local-First Notes (PWA)

Jotally — это идеальный гибрид простоты Google Keep и мощности Notion, но без лишней мишуры, подписок и слежки. Вот почему оно реально лучшее для заметок и дел:
- Полная автономность (Local-First): Работает как полноценное приложение прямо из браузера (PWA) даже в самолёте без интернета. Открыл, записал, закрыл — никаких долгих загрузок.
- Твои данные — только твои: Никаких сторонних серверов и чужих облаков. Всё лежит у тебя на устройстве, а синхронизируется напрямую через твой личный GitHub, Яндекс Диск или Dropbox. Плюс есть сквозное шифрование (E2EE) — даже провайдер облака не прочитает твои записи.
- Умный порядок без усилий: Можно накидывать чек-листы в любые заметки, а приложение само соберёт все невыполненные дела в единый список «Задачи». Плюс есть теги, двусторонние ссылки и крутая интерактивная «Карта связей» (как в Obsidian), чтобы видеть, как твои мысли переплетаются.
- Ничего лишнего, но всё под рукой: Удобный блочный редактор, сжатие фото на лету, прикрепление PDF-документов, тёмная тема в стиле Telegram и перенос всех настроек на новый телефон за пару секунд по QR-коду.

  
Короче, это лёгкий, быстрый и полностью бесплатный блокнот с открытым кодом, который не пытается продать тебе подписку и уважает твою приватность.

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

### Новые возможности и совместная работа
* **Мультиоблачная зеркальная синхронизация:** при заполнении учётных данных нескольких провайдеров (Яндекс Диск, GitHub, Dropbox) приложение автоматически синхронизирует заметки и вложения по всем активным облакам с защитой от перезаписи при одновременном редактировании (`Conflict Copy`).
* **Общий канал (Команда и вики):**
  * Изолированный канал обмена совместными заметками и задачами поверх отдельного репозитория GitHub или папки Яндекс Диска / Dropbox с собственным паролем шифрования команды (`AES-256-GCM`) и QR-приглашением (`JOTALLY_TEAM:...`).
  * **Режим общей википедии:** обычные совместные заметки (без чекбоксов) доступны для просмотра и редактирования всем участникам канала.
  * **Делегирование задач и построчное слияние галочек:** задачи видны всем участникам, но изменять пункты и ставить галочки могут только автор и назначенный исполнитель (`Исполнитель`), при этом одновременные отметки чекбоксов объединяются без потерь.
  * **Автоподгрузка результатов:** при отправке задачи в Общий канал автоматически синхронизируются прикреплённые документы и связанные заметки-результаты (`links`).
* **Расширенная работа с документами и задачами:**
  * Прикрепление и облачная синхронизация офисных документов (**PDF**, **Word** `.doc`/`.docx`, **Excel** `.xls`/`.xlsx`, **OpenDocument** `.odt`/`.ods`) со встроенным рендером страниц PDF (`PDF.js`).
  * Счётчик прогресса задач (**`☑ 3/5`**) на карточках и в шапке редактора + кнопка **«Удалить выполненные»** в один клик.
  * Массовое выделение карточек (перенос в архив, смена цвета, удаление с подтверждением), групповое форматирование выделенных строк в списки/задачи и глобальное удаление тегов (`✕`) из каталога.

### Сроки выполнения задач (дедлайны) и печать
* **Дедлайны для списков и отдельных пунктов:**
  * На уровне всей заметки со списком дел выбирается срок через системный календарь (**`📅 Срок`**, хранится в ISO-формате `YYYY-MM-DD`).
  * Для отдельных подзадач поддерживаются инлайн-метки **`@ДД.ММ`** (или **`@ДД.ММ.ГГ`**) — в режиме чтения и на карточках в ленте они автоматически превращаются в векторные бейджи дат с подсветкой просрочки.
* **Умное разделение экрана «Мои задачи»:**
  * Верхний блок **«ЗАДАЧИ»** группирует пункты и списки со сроками по приоритету (**Просрочено → На сегодня → На завтра → Предстоящие**).
  * Нижний блок **«СПИСКИ»** сохраняет привычную хронологическую группировку по дате последнего редактирования (**Сегодня / Вчера / Неделя / Месяц / Год**) для чек-листов без жёсткого дедлайна.
* **Счётчик знаков и печать заметки:** в шапке редактора отображается количество слов и знаков, а в режиме чтения доступна кнопка **«Печать заметки»** с чистым печатным макетом (`@media print`).


### Горячие клавиши (для десктопа)
* **`Ctrl / Cmd + K`** или **`/`** *(вне поля ввода)* — мгновенный переход в строку поиска.
* **`Ctrl / Cmd + N`** или **`N`** *(вне поля ввода, работает на любой раскладке)* — создать новую заметку.
* **`Esc`** — поочерёдно закрывает диалог подтверждения, просмотрщик PDF, лайтбокс фото, сбрасывает массовое выделение карточек или закрывает текущую заметку.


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

## english


Jotally hits the sweet spot between the simplicity of Google Keep and the power of Notion—without the bloat, subscriptions, or tracking. Here is why it’s easily the best app for your notes and to-dos:
- Truly Offline-First: It works like a native app right from your browser (PWA), even on a plane with zero connection. Open, jot it down, done—no loading screens.
- Your Data, Your Rules: No third-party servers holding your thoughts hostage. Everything lives locally on your device and syncs directly to your own GitHub, Yandex Disk, or Dropbox. Plus, with optional End-to-End Encryption (E2EE), not even your cloud provider can read your notes.
- Effortless Organization: Drop checklists into any random note, and Jotally automatically pulls all your unfinished tasks into one clean "Tasks" view. It also packs tags, backlinks, and an interactive Graph View (Obsidian-style) to see how your ideas connect.
- No Bloat, All the Essentials: A slick block-based editor, automatic image compression, PDF attachments, a Telegram-inspired dark mode, and instant QR-code transfer to set up a new phone in seconds.

  
Bottom line: it’s a fast, lightweight, open-source notebook that respects your privacy and never tries to sell you a subscription.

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

### Recent Features & Team Collaboration
* **Multi-Cloud Mirror Sync:** When credentials for multiple providers (Yandex Disk, GitHub, Dropbox) are configured, Jotally automatically syncs notes and attachments across all active clouds with automatic `Conflict Copy` creation on concurrent offline edits.
* **Shared Channel (Team & Wiki):**
  * An isolated collaboration channel backed by a dedicated GitHub repository or Yandex Disk / Dropbox folder with its own team encryption password (`AES-256-GCM`) and one-scan QR invite (`JOTALLY_TEAM:...`).
  * **Shared Wiki Mode:** Regular shared notes (without checklists) are open for viewing and editing by all channel members.
  * **Task Delegation & Line-by-Line Checklist Merge:** Shared checklists are visible to all team members for transparency, while only the task creator and assigned `Assignee` can edit items and toggle checkboxes, with automatic non-destructive merging of completed items.
  * **Automatic Attachment & Linked Notes Sync:** Sharing a task automatically syncs its attached documents and linked result notes (`links`).
* **Documents & Task Productivity:**
  * Attach, encrypt, and sync office documents (**PDF**, **Word** `.doc`/`.docx`, **Excel** `.xls`/`.xlsx`, **OpenDocument** `.odt`/`.ods`) with built-in multi-page PDF rendering (`PDF.js`).
  * Live task progress badges (**`☑ 3/5`**) on cards and inside the editor header, plus a one-click **Delete completed** action.
  * Multi-select bulk actions (archive, color, delete), multi-line list/task formatting, and global tag deletion (`✕`) from the Tags directory.

### Task Deadlines & Note Printing
* **List-Level & Inline Task Deadlines:**
  * Assign a due date to an entire checklist note via the native date picker (**`📅 Due Date`**, stored in `YYYY-MM-DD` ISO format).
  * Use inline **`@DD.MM`** (or **`@DD.MM.YY`**) tags inside individual checklist items — automatically rendered as vector date badges with overdue highlighting in Read Mode and feed cards.
* **Two-Tier "My Tasks" Screen:**
  * The top **TASKS** section groups dated checklists and inline-dated items by urgency (**Overdue → Today → Tomorrow → Upcoming**).
  * The bottom **LISTS** section preserves chronological grouping by last update (**Today / Yesterday / Week / Month / Year**) for undated checklists.
* **Character Counter & Print Layout:** The editor header displays both word and character counts, and Read Mode includes a **Print note** button with a clean `@media print` stylesheet.


### Keyboard Shortcuts (Desktop)
* **`Ctrl / Cmd + K`** or **`/`** *(when not typing)* — focus the search bar instantly.
* **`Ctrl / Cmd + N`** or **`N`** *(when not typing, layout-independent)* — create a new note.
* **`Esc`** — sequentially closes confirmation dialogs, the PDF viewer, photo lightbox, clears multi-selection, or closes the active note editor.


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
