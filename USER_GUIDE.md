
# Руководство пользователя / User Guide — Jotally

[Русский](#русский) | [English](#english)

---

## Русский

Jotally — это лёгкий, быстрый и приватный блокнот для заметок, списков дел, фотографий и PDF-документов. Он работает без регистрации, полностью доступен без интернета, а при желании умеет шифровать ваши записи и синхронизировать их между телефоном и компьютером через ваше личное облако.

**Адрес приложения:** https://vmaximoff.github.io/notally-pwa/

### 1. Как установить приложение на телефон и компьютер

Jotally устанавливается прямо из браузера за 10 секунд — без магазинов приложений (App Store / Google Play). После установки на рабочем столе появится обычная иконка, и программа будет открываться на весь экран как стандартное приложение.

#### Android (браузер Chrome)
1. Откройте ссылку https://vmaximoff.github.io/notally-pwa/
) в **Google Chrome**.
2. Нажмите на **три точки (`⋮`)** в правом верхнем углу экрана.
3. Выберите пункт **«Добавить на главный экран»** (или **«Установить приложение»**).
4. Нажмите **«Установить»** — иконка Jotally появится на рабочем столе телефона.

#### iPhone и iPad (браузер Safari)
1. Откройте ссылку https://vmaximoff.github.io/notally-pwa/
 в стандартном браузере **Safari** *(важно: на iOS установка работает только через Safari)*.
2. Нажмите на кнопку **«Поделиться»** внизу экрана (квадрат со стрелкой вверх).
3. Пролистайте меню вниз и нажмите **«На экран „Домой“»**.
4. Нажмите **«Добавить»** в правом верхнем углу.

#### Windows (Chrome или Edge)
1. Откройте ссылку https://vmaximoff.github.io/notally-pwa/
 в **Google Chrome** или **Microsoft Edge**.
2. В правой части адресной строки нажмите на значок **установки** (монитор со стрелкой вниз) или откройте меню браузера (`⋮`) → **«Сохранить и поделиться» → «Установить приложение»**.
3. Подтвердите установку — ярлык появится на Рабочем столе и в меню «Пуск».

#### macOS (Safari или Chrome)
* **В Safari:** откройте сайт → в верхнем меню экрана нажмите **«Файл» → «Добавить в Dock»**.
* **В Chrome:** откройте сайт → нажмите значок **установки** в правой части адресной строки → **«Установить»**.

### 2. Основные возможности простым языком

* **Удобные заметки с оформлением:** внутри каждой заметки можно делать подзаголовки, обычные списки, списки задач с галочками, выделять текст **жирным**, оформлять `код` (копируется одним нажатием), вставлять цитаты и сворачиваемые комментарии с датой.
* **Фотографии и PDF-документы:** нажмите на значок **скрепки** внизу заметки, чтобы сфотографировать документ, выбрать несколько фото из галереи или прикрепить PDF-файлы (до 20 МБ). Все фото автоматически сжимаются, чтобы не занимать лишнюю память.
* **Связи между заметками:** любую заметку можно связать с другой (например, «Список вещей» привязать к заметке «Поездка в отпуск»), чтобы переходить между ними в один клик.
* **Работа без интернета:** все ваши записи хранятся прямо в памяти устройства. Вы можете создавать и редактировать заметки в самолёте, метро или на даче без связи.
* **Синхронизация и защита паролем:** если подключить своё облако (Яндекс Диск, Dropbox или GitHub) и включить **сквозное шифрование (E2EE)**, все заметки, фото и PDF будут перед отправкой зашифрованы вашим личным мастер-паролем — прочитать их не сможет никто, даже владелец облачного сервиса.
* **Перенос настроек по QR-коду:** чтобы не вводить длинные ключи облака на втором устройстве вручную, достаточно нажать «Показать QR-код» на первом устройстве и отсканировать его камерой на втором.

### 3. Что и где находится в главном меню

Чтобы открыть главное меню, нажмите на кнопку **«≡» (три полоски)** в левом верхнем углу экрана:

* **Все заметки** — основной экран со всеми вашими активными записями (справа отображается их общее количество).
* **Важные** — заметки, которые вы закрепили звёздочкой, чтобы они всегда были под рукой.
* **Задачи** — единый список всех невыполненных дел (пунктов с галочками) из всех ваших заметок. Галочку можно поставить прямо здесь, не открывая саму заметку.
* **Теги** — каталог всех ваших `#тегов` с быстрым переключением сортировки по популярности или по алфавиту.
* **Фото** — общая галерея всех фотографий из ваших заметок в виде удобной сетки. Нажатие на снимок сразу открывает заметку, к которой он прикреплён.
* **Документы** — список всех прикреплённых PDF-файлов с сортировкой по дате или по алфавиту. Нажатие на строку открывает сам PDF, а кнопка «К заметке» переводит в связанную запись.
* **Карта связей** — наглядная схема того, как ваши заметки и теги связаны друг с другом.
* **Архив** — сюда можно убрать старые заметки, которые сейчас не нужны на главном экране, но могут пригодиться позже (они по-прежнему находятся через поиск).
* **Корзина** — удалённые заметки. Отсюда их можно восстановить или стереть навсегда.
* **Синхронизировать** — принудительный обмен данными с вашим облаком прямо сейчас (обычно он происходит сам через 3 секунды после любого изменения).
* **Настройки облака** — выбор облака (Яндекс Диск, Dropbox, GitHub), включение шифрования мастер-паролем и перенос настроек по QR-коду.
* **Тёмная / Светлая тема** — переключение между дневным и ночным оформлением.
* **English / Русский язык** — мгновенное переключение языка интерфейса.
* **Экспорт / Импорт бэкапа** — сохранение полной резервной копии всех заметок, фото и PDF в один файл на устройство и восстановление из него.

#### Полезные кнопки на главном экране (вверху справа)
* **Поиск** — мгновенно ищет по заголовкам, тексту заметок, `#тегам` и названиям PDF-файлов.
* **Переключатель вида (плитка / список / компактный)** — меняет внешний вид ленты заметок на самый удобный для вас.
* **Кнопка «+»** — создать новую заметку.

## Совместная работа («Общий канал»)
1. Откройте **Настройки** → включите **«Общий канал (совместные заметки и задачи)»**.
2. Укажите **Ваше имя** (оно используется для проверки прав на делегированные задачи) и список **Соработников** через запятую.
3. Выберите облачный провайдер канала (рекомендуется отдельный пустой репозиторий GitHub или отдельная папка в Dropbox / Яндекс Диске) и при необходимости задайте **Общий пароль шифрования команды**.
4. Нажмите **«QR-приглашение»** или **«Скопировать ключ канала»** (`JOTALLY_TEAM:...`), чтобы передать настройки соработнику.
5. В любой заметке нажмите иконку **👥** в верхней панели:
   * Если в заметке **нет списка задач**, она становится **Общей вики** — редактировать её могут все участники канала.
   * Если в заметке **есть список задач**, выберите **Исполнителя** (`Все` или конкретного соработника). Видеть прогресс смогут все, а отмечать пункты — только автор задачи и назначенный исполнитель.

## Управление задачами, документами и тегами
* **Массовые действия:** зажмите любую карточку в списке (долгий тап), чтобы выделить несколько заметок и разом перенести их в **Архив**, поменять **Цвет** или отправить в **Корзину**.
* **Вставка текста с абзацами:** при вставке многострочного текста из буфера обмена каждый абзац автоматически преобразуется в отдельный блок редактора (с распознаванием списков `- `, задач `[ ] ` и подзаголовков `## `).
* **Очистка выполненных задач:** при наличии зачёркнутых пунктов в шапке заметки появляется кнопка **«Удалить выполненные (N)»**.
* **Удаление тега отовсюду:** перейдите в раздел **«Теги»** и нажмите **`✕`** напротив ненужного тега, чтобы убрать его сразу из всех заметок.

## Сроки выполнения задач и печать заметок
* **Срок для всей заметки:** откройте заметку со списком дел и нажмите на бейдж **«Срок»** под датой изменения, чтобы выбрать дедлайн в календаре. В разделе **«Мои задачи»** такой список отобразится единой строкой в верхнем блоке **ЗАДАЧИ**.
* **Срок для отдельного пункта:** напишите в тексте задачи дату в формате **`@25.12`** (или **`@15.01.27`**). При переходе в режим чтения метка автоматически превратится в аккуратный бейдж с датой, а сам пункт попадёт в раздел **ЗАДАЧИ** на нужный день.
* **Печать заметки:** в режиме просмотра нажмите иконку **принтера** в верхней панели — браузер сформирует чистую печатную страницу без кнопок и боковых меню с сохранением заголовка, списков, цитат, тегов и фотографий.


### 4. Частые вопросы (FAQ)

* **Где хранятся мои заметки, если я не подключал облако?**  
  Все заметки, фото и PDF-документы хранятся локально в защищённой базе данных вашего браузера на устройстве. Рекомендуется периодически делать «Экспорт бэкапа», чтобы сохранить резервную копию файла на случай очистки браузера.
* **Что будет, если я забуду мастер-пароль шифрования (E2EE)?**  
  Мастер-пароль нигде не хранится на серверах, и восстановить его невозможно. Если вы забыли пароль, но на одном из ваших устройств осталась локальная база заметок, отключите шифрование в настройках облака и заново запустите синхронизацию.
* **Почему на iPhone PDF открывается через меню «Поделиться»?**  
  В полноэкранном режиме приложений iOS нет системной кнопки «Назад», поэтому открытие PDF во встроенном окне заблокировало бы возврат в заметку. Системное меню позволяет сразу открыть файл в «Просмотре», «Файлах» или отправить его без потери места в приложении.
* **Как обновить приложение, если вышли новые функции?**  
  Когда выходит новая версия, в нижней части главного меню автоматически появляется кнопка **«Обновить приложение»** с пометкой `NEW`. Нажмите на неё — приложение само обновит кэш и перезагрузится, сохранив все ваши заметки.

---

## English

Jotally is a lightweight, fast, and private notebook for notes, to-do lists, photos, and PDF documents. It requires no sign-up, works completely offline, and can optionally encrypt your notes and sync them across your phone and computer using your own cloud storage.

**App URL:** https://vmaximoff.github.io/notally-pwa/


### 1. How to Install the App on Your Phone & Computer

Jotally installs directly from your browser in 10 seconds—no app stores (App Store / Google Play) required. Once installed, a regular app icon appears on your home screen or desktop, and it opens full-screen just like a native app.

#### Android (Google Chrome)
1. Open https://vmaximoff.github.io/notally-pwa/ in **Google Chrome**.
2. Tap the **three dots (`⋮`)** in the top-right corner of the screen.
3. Select **"Add to Home screen"** (or **"Install app"**).
4. Tap **"Install"** — the Jotally icon will appear on your home screen.

#### iPhone & iPad (Safari)
1. Open https://vmaximoff.github.io/notally-pwa/ in **Safari** *(note: on iOS, installation only works via Safari)*.
2. Tap the **Share** button at the bottom of the screen (square with an arrow pointing up).
3. Scroll down the menu and tap **"Add to Home Screen"**.
4. Tap **"Add"** in the top-right corner.

#### Windows (Chrome or Edge)
1. Open https://vmaximoff.github.io/notally-pwa/ in **Google Chrome** or **Microsoft Edge**.
2. Click the **Install** icon on the right side of the address bar (a monitor with a downward arrow), or open the browser menu (`⋮`) → **"Save and share" → "Install app"**.
3. Confirm the installation — a shortcut will be added to your Desktop and Start Menu.

#### macOS (Safari or Chrome)
* **In Safari:** open the site → in the top menu bar, click **"File" → "Add to Dock"**.
* **In Chrome:** open the site → click the **Install** icon on the right side of the address bar → **"Install"**.

### 2. Key Features in Plain Language

* **Rich, Organized Notes:** inside any note, you can create subheadings, bulleted lists, interactive checklists, **bold** text, click-to-copy `code` snippets, quotes, and collapsible dated comments.
* **Photos & PDF Documents:** tap the **paperclip** icon at the bottom of a note to take a photo, pick multiple images from your gallery, or attach PDF files (up to 20 MB). All photos are automatically compressed to save storage space.
* **Note-to-Note Links:** link any note to another (e.g., connect a "Packing List" to your "Vacation Plan") to jump between related notes in one tap.
* **100% Offline Support:** all your data is stored directly on your device. You can create and edit notes on a plane, in the subway, or anywhere without an internet connection.
* **Cloud Sync & Password Protection:** if you connect your own cloud storage (Yandex Disk, Dropbox, or GitHub) and enable **End-to-End Encryption (E2EE)**, all notes, photos, and PDFs are encrypted with your personal master password before leaving your device—no one else can read them, not even the cloud provider.
* QR Code Config Transfer: to avoid typing long cloud tokens manually on a second device, just tap "Show QR Code" on your first device and scan it with the camera on your second device.

## 3. What's Inside the Main Menu

To open the main menu, tap the three-line menu button (≡) in the top-left corner:
* All Notes — the main feed with all your active notes (the counter on the right shows the total number).
* Important — notes you have starred so they are always easy to find.
* Tasks — a unified list of all unchecked to-do items across all your notes. You can check them off right here without opening each note.
* Tags — a directory of all your #tags with a quick toggle to sort by popularity or alphabetically.
* Photos — a gallery of all images from your notes arranged in a clean grid. Tapping any photo opens the note it belongs to.
* Documents — a list of all attached PDF files sorted by date or alphabetically. Tapping a row opens the PDF directly, while "Open note" jumps to the linked note.
* Graph View — an interactive visual map showing how your notes and tags connect to each other.
* Archive — a place to tuck away older notes you don't need on the main screen right now, while keeping them searchable.
* Trash — deleted notes. From here, you can restore them or permanently erase them.
* Sync Now — triggers an immediate sync with your cloud storage (normally, syncing happens automatically 3 seconds after any edit).
* Cloud Settings — choose your cloud provider (Yandex Disk, Dropbox, or GitHub), set up master-password encryption, or transfer settings via QR code.
* Dark Theme / Light Theme — switch between day and night appearance.
* English / Русский язык — switch the interface language on the fly.
* Export / Import Backup — save a full backup file of all notes, photos, and PDFs to your device, or restore from an existing backup.

## Handy Buttons on the Main Screen (Top Right)

* Search — instantly searches across titles, note text, #tags, and PDF filenames.
* Layout Switcher (Grid / List / Compact) — switches the note feed layout to whichever view you prefer.
* "+" Button — create a new note.
* 
## Team Collaboration ("Shared Channel")
1. Open **Settings** → enable **"Shared Channel (shared notes and tasks)"**.
2. Enter **Your Name** (used to verify permissions on delegated tasks) and a comma-separated list of **Team Members**.
3. Choose the channel cloud provider (a dedicated empty GitHub repository or a separate Dropbox / Yandex Disk folder is recommended) and optionally set a **Shared Team Encryption Password**.
4. Tap **"QR Invite"** or **"Copy Channel Key"** (`JOTALLY_TEAM:...`) to share access with a teammate.
5. Inside any note, tap the **👥** icon in the top toolbar:
   * If the note has **no checklist**, it becomes a **Shared Wiki** editable by all channel members.
   * If the note **contains a checklist**, choose an **Assignee** (`All` or a specific teammate). Everyone can track progress, while only the creator and assigned teammate can toggle checkboxes or edit items.

## Task Deadlines & Printing Notes
* **Note-Level Due Date:** Open any checklist note and tap the **Due Date** pill below the timestamp to pick a deadline from the calendar. In **My Tasks**, the checklist appears as a single summary row under **TASKS**.
* **Per-Item Inline Date:** Type **`@25.12`** (or **`@15.01.27`**) anywhere inside a checklist item. In Read Mode and feed cards, the tag renders as a date badge and schedules that item under **TASKS**.
* **Printing a Note:** In Read Mode, tap the **Printer** icon in the top toolbar to print a clean white layout preserving the title, formatting, checklists, tags, and attached images without UI chrome.


## Managing Tasks, Documents, and Tags
* **Bulk Actions:** Long-press any note card in the feed to select multiple notes and **Archive**, **Recolor**, or move them to **Trash** at once.
* **Multi-Paragraph Paste:** Pasting multi-line text automatically splits paragraphs into separate editor blocks while recognizing `- ` bullets, `[ ] ` checklists, and `## ` headings.
* **Clear Completed Tasks:** Whenever a note has completed items, a **"Delete completed (N)"** button appears in the note header.
* **Global Tag Removal:** Open the **Tags** directory and tap **`✕`** next to any tag to remove it across all notes at once.



## 4. Frequently Asked Questions (FAQ)

* Where are my notes stored if I haven't connected a cloud provider?
All notes, photos, and PDF files are stored locally inside your browser's database on the device. It is recommended to periodically use Export Backup to keep a safe copy on disk in case browser data is cleared.
* What happens if I forget my E2EE master password?
The master password is never sent to or stored on any server, so it cannot be reset. If you forget it while still having your local notes on one device, disable E2EE in Cloud Settings and run a sync to re-upload your data with new settings.
* Why does tapping a PDF on iPhone open the Share sheet?
Full-screen iOS web apps do not have a system "Back" button, so opening an inline PDF would trap you without a way to return to your note. Using the iOS Share sheet lets you open the document in Quick Look, Files, or any PDF viewer without losing your place.
* How do I update the app when new features are released?
Whenever a new version is published, an Update App button with a NEW badge automatically appears at the bottom of the main menu. Tap it to refresh the cache and reload the app with all your notes intact.
