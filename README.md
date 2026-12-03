# Jotally (ex Notally PWA)
### Open. Jot. Done. 
### Everything jotted, nothing lost!
[English](#english) | [Русский](#русский)

---

<a name="english"></a>
## English

**Jotally** is a lightweight, minimalist, cross-platform note-taking Progressive Web App inspired by [Notally](https://github.com). Built with zero external dependencies using vanilla HTML, CSS, and JavaScript.

It follows a **Local-First** architecture: all notes and images are stored locally in `IndexedDB` for instant offline access on iOS, iPadOS, Android, and Desktop, with optional serverless two-way synchronization via a private GitHub repository.

### Live App
👉 **[Open Jotally](https://github.io)**

### Key Features
* **100% Offline Support:** Works seamlessly without an internet connection via Service Worker and `IndexedDB` (with persistent storage protection for iOS Safari).
* **Rich Visual Block Editor:** Supports subheadings, bullet lists, and interactive checklists (check/uncheck items directly from the main feed or inside the editor).
* **Tags & Instant Search:** Organize notes with `#tags`, filter via a quick tag bar, or search across titles, content, and tags.
* **Smart Image Compression:** Attached photos are automatically resized and compressed to `WebP` on the client side, with uniform thumbnails in the feed and fullscreen lightbox preview.
* **Flexible Layouts & Themes:** Switch between a uniform Card Grid and a compact List view, plus Light and Dark themes with adaptive pastel card colors.
* **Serverless GitHub Sync:** Sync notes and images across all your devices using a private GitHub repository and a Fine-grained Personal Access Token—no backend server required.

### Installation (PWA)
* **iOS / iPadOS (Safari):** Open the link → Tap **Share** → **Add to Home Screen**.
* **Android (Chrome):** Open the link → Tap **Menu (⋮)** → **Install app**.

### Setting Up Cloud Sync (Optional)
1. Create a **private** repository on GitHub (e.g., `notally-data`) initialized with a README.
2. Go to **GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens** and generate a token:
   * **Repository access:** Only select repositories → `notally-data`
   * **Permissions:** Repository permissions → **Contents: Read and write**
3. Open **Notally PWA → Menu (☰) → GitHub Settings**, enter your GitHub username, repository name, and token, then tap **Save & Sync**.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for technical details and module structure.

---

<a name="русский"></a>
## Русский

**Jotally** — лёгкое минималистичное кроссплатформенное веб-приложение для заметок, вдохновлённое [Notally](https://github.com). Написано на чистом HTML, CSS и JavaScript без сторонних библиотек и фреймворков.

Приложение работает по принципу **Local-First**: все заметки и фотографии хранятся локально в `IndexedDB` и мгновенно открываются без интернета на iOS, iPadOS, Android и ПК, а для обмена данными между устройствами используется бессерверная двусторонняя синхронизация через приватный репозиторий GitHub.

### Ссылка на приложение
👉 **[Открыть Jotally](https://github.io)**

### Основные возможности
* **Полная автономность (Офлайн):** Мгновенный запуск и работа без сети благодаря Service Worker и `IndexedDB` (с запросом постоянного хранилища для защиты данных в iOS Safari).
* **Визуальный блочный редактор:** Поддержка подзаголовков, маркированных списков и интерактивных чек-листов (галочки можно отмечать прямо в общем списке карточек или внутри заметки).
* **Теги и мгновенный поиск:** Организация заметок с помощью `#тегов`, быстрая фильтрация по панели тегов и сквозной поиск по заголовкам, тексту и тегам.
* **Умное сжатие фотографий:** Прикреплённые картинки автоматически сжимаются в формат `WebP` прямо в браузере, отображаются в виде аккуратных единых миниатюр в ленте и открываются на весь экран по клику.
* **Гибкий интерфейс и темы:** Переключение между сеткой карточек и компактным списком, а также светлая и тёмная темы с адаптацией пастельных цветов карточек.
* **Бессерверная синхронизация через GitHub:** Общая база заметок и картинок между телефоном, планшетом и компьютером через приватный репозиторий GitHub без необходимости поднимать свой сервер или прокси.

### Установка на устройство (PWA)
* **iOS / iPadOS (Safari):** Откройте ссылку → Нажмите **«Поделиться»** → **«На экран «Домой»»**.
* **Android (Chrome):** Откройте ссылку → Нажмите **Меню (⋮)** → **«Установить приложение»**.

### Настройка синхронизации (по желанию)
1. Создайте **приватный** репозиторий на GitHub (например, `notally-data`) с файлом README.
2. Перейдите в **GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens** и создайте токен:
   * **Repository access:** Only select repositories → выберите `notally-data`
   * **Permissions:** Repository permissions → **Contents: Read and write**
3. Откройте **Notally PWA → Меню (☰) → Настройки GitHub**, укажите ваш логин, имя репозитория и токен, затем нажмите **«Сохранить и синхронизировать»**.

Техническое описание модулей и структуры проекта доступно в файле [ARCHITECTURE.md](./ARCHITECTURE.md).
