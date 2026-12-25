// Автоматическая локализация интерфейса RU <-> EN на лету (MutationObserver + словарь)
(function() {
  var currentLang = localStorage.getItem('notally_lang') || 'ru';

  var EXACT_DICT = {
    // Боковое меню и экраны
    'Все заметки': 'All Notes',
    'Важные': 'Important',
    'Мои задачи': 'My Tasks',
    'Задачи': 'Tasks',
    'Теги': 'Tags',
    'Фото': 'Photos',
    'Документы': 'Documents',
    'Карта связей': 'Graph View',
    'Архив': 'Archive',
    'Корзина': 'Trash',
    'Синхронизировать': 'Sync Now',
    'Настройки облака': 'Cloud Settings',
    'Экспорт бэкапа': 'Export Backup',
    'Импорт бэкапа': 'Import Backup',
    'Обновить приложение': 'Update App',
    'Тёмная тема': 'Dark Theme',
    'Светлая тема': 'Light Theme',
    'Заметок': 'Notes',
    'Размер': 'Size',
    'Заметок:': 'Notes:',
    'Картинок:': 'Images:',
    'Размер базы:': 'Database size:',
    'Картинок': 'Images',
    'Размер базы': 'Database size',
    'Только локально (без облака)': 'Local only (no cloud)',
    '# Теги': '# Tags',
     'Задач': 'Tasks',
     'Задач:': 'Tasks:',
    'Выбрать все': 'Select all',
    'Стереть': 'Delete',
    'Все': 'All',
    'Цвет': 'Color',
    'Из архива': 'Unarchive',
    'Скачать': 'Download',
    'Подтвердить': 'Confirm',
    'Поделиться': 'Share',
    'В Корзину': 'To Trash',
  'Нет сети • Изменения сохраняются локально': 'Offline • Changes saved locally',
    'Сеть восстановлена • Синхронизация...': 'Back online • Syncing...',
    'Удалить тег': 'Delete tag',
    'Удалить тег из всех заметок': 'Delete tag from all notes',
    'Печать заметки': 'Print note',




    // Поиск и плейсхолдеры
    'Поиск по заметкам и #тегам': 'Search notes and #tags',
    'Поиск по задачам...': 'Search tasks...',
    'Поиск по тегам...': 'Search tags...',
    'Поиск по фото (заметки и #теги)...': 'Search photos (notes and #tags)...',
    'Поиск по PDF и заметкам...': 'Search PDFs and notes...',
    'Найти узел на карте...': 'Find node on graph...',
    'Поиск по важным...': 'Search important...',
    'Поиск в архиве...': 'Search archive...',
    'Поиск в корзине...': 'Search trash...',
    'Заголовок': 'Title',
    'Добавить теги (#работа #идеи)...': 'Add tags (#work #ideas)...',
    'Текст заметки...': 'Note text...',
    'Подзаголовок': 'Subheading',
    'Пункт списка': 'List item',
    'Элемент списка': 'Bullet item',
    'Цитата или выноска...': 'Quote or callout...',
    'Текст комментария...': 'Comment text...',

    // Сортировки и фильтры
    'По популярности': 'By popularity',
    'По алфавиту': 'Alphabetically',
    'По дате': 'By date',
    'По дате создания': 'By creation date',
    'По дате изменения': 'By modification date',
    'Связанные': 'Connected',
    'Свернуть': 'Collapse',

    // Группы дат
    'Сегодня': 'Today',
    'Вчера': 'Yesterday',
    'Неделя': 'This week',
    'Месяц': 'This month',
    'Январь': 'January',
    'Февраль': 'February',
    'Март': 'March',
    'Апрель': 'April',
    'Май': 'May',
    'Июнь': 'June',
    'Июль': 'July',
    'Август': 'August',
    'Сентябрь': 'September',
    'Октябрь': 'October',
    'Ноябрь': 'November',
    'Декабрь': 'December',

    // Редактор, статусы и кнопки
    'ВАЖНОЕ': 'PINNED',
    'АРХИВ': 'ARCHIVED',
    'КОРЗИНА': 'TRASH',
    'Архив': 'Archive',
    'Новая заметка': 'New note',
    'Снять фото': 'Take photo',
    'Из галереи': 'From gallery',
    'PDF-документ': 'PDF document',
    'К заметке': 'Open note',
    'Без заголовка': 'Untitled',
    'Одиночная заметка': 'Standalone note',
    'Фотографий пока нет': 'No photos yet',
    'PDF-документов пока нет': 'No PDF documents yet',
    'Задач пока нет': 'No tasks yet',
    'Тегов пока нет': 'No tags yet',
    'Нет доступных заметок для связи': 'No available notes to link',
    'Удалить заметку?': 'Delete note?',
    'Отмена': 'Cancel',
    'Удалить': 'Delete',
    'Сохранить': 'Save',
    'Закрыть': 'Close',
    'Скопировать': 'Copy',
    '✓ Скопировано': '✓ Copied',
    'Готово': 'Ready',
    'Локальный режим (без облака)': 'Local mode (no cloud)',
    'Сохранено локально...': 'Saved locally...',
    'Локально сохранено': 'Saved locally',
    'Заметка пуста': 'Note is empty',
    'Скопировано в буфер обмена': 'Copied to clipboard',
    'Отправлено': 'Shared',
    'Перемещено в архив': 'Moved to archive',
    'Возвращено из архива': 'Restored from archive',
    'Фото добавлено': 'Photo added',
    'PDF прикреплён': 'PDF attached',
    'Сжатие фото...': 'Compressing photo...',
    'Подготовка фото...': 'Preparing photo...',
    'Подготовка резервной копии...': 'Preparing backup...',
    'Чтение резервной копии...': 'Reading backup...',
    'Обновление приложения...': 'Updating app...',

    // Подсказки (title)
    'Редактировать': 'Edit',
    'Режим чтения': 'Read mode',
    'Удалить фото': 'Delete photo',
    'Удалить документ': 'Delete document',
    'Убрать связь': 'Remove link',
    'Важная заметка': 'Important note',
    'Открыть заметку': 'Open note',
    'Перейти в заметку': 'Go to note',
    'Нажмите, чтобы скопировать': 'Click to copy',
    'Режим: Плитка (нажмите для списка)': 'View: Grid (click for list)',
    'Режим: Список (нажмите для компактного)': 'View: List (click for compact)',
    'Режим: Компактный (нажмите для плитки)': 'View: Compact (click for grid)',

    // Настройки облака и QR
    'Провайдер облака': 'Cloud Provider',
    'Яндекс Диск': 'Yandex Disk',
    'Сквозное шифрование (E2EE)': 'End-to-End Encryption (E2EE)',
    'Мастер-пароль': 'Master Password',
    'Показать QR-код': 'Show QR Code',
    'Сканировать / Вставить': 'Scan / Paste',
    'Скопировать ключ': 'Copy Key',
    'Сжать историю GitHub (очистить старые версии)': 'Squash GitHub history (clean old revisions)',
    'GitHub: сжатие истории репозитория...': 'GitHub: squashing repository history...',
    'GitHub: история сжата до 1 коммита': 'GitHub: history squashed to 1 commit'
  };

  var REGEX_RULES = [
    [/^Заметок:\s*(\d+)$/, 'Notes: $1'],
    [/^Важных:\s*(\d+)$/, 'Important: $1'],
    [/^В архиве:\s*(\d+)$/, 'Archived: $1'],
    [/^В корзине:\s*(\d+)$/, 'In trash: $1'],
    [/^Фото:\s*(\d+)$/, 'Photos: $1'],
    [/^Документов:\s*(\d+)$/, 'Documents: $1'],
    [/^На карте:\s*(\d+)$/, 'On graph: $1'],
    [/^По тегу\s+(#[^\s:]+):\s*(\d+)$/, 'Tag $1: $2'],
    [/^Поиск в\s+(#[^\s.]+)\.\.\.$/, 'Search in $1...'],
    [/^Исх\.\s*(\d{2}\.\d{2}\.\d{4})$/, 'Created $1'],
    [/^Слов:\s*(\d+)$/, 'Words: $1'],
    [/^Связей:\s*(\d+)$/, 'Links: $1'],
    [/^(\d+)\s+заметок\s*•\s*(\d+)\s+связей$/, '$1 notes • $2 links'],
    [/^\+(\d+)\s+ещё$/, '+$1 more'],
    [/^Комментарий\s+(\d{2}\.\d{2}\.\d{2})$/, 'Comment $1'],
    [/^Изм\.\s+сегодня\s+в\s+(\d{2}:\d{2})$/, 'Edited today at $1'],
    [/^Изм\.\s+вчера\s+в\s+(\d{2}:\d{2})$/, 'Edited yesterday at $1'],
    [/^Изм\.\s+(.+?)\s+в\s+(\d{2}:\d{2})$/, 'Edited $1 at $2'],
    [/^Синхронизация\s*\(([^)]+)\)\.\.\.$/, 'Syncing ($1)...'],
    [/^ЯДиск:\s*(.+)$/, 'YDisk: $1'],
    [/^Ошибка\s+ЯДиск:\s*(.+)$/, 'YDisk error: $1'],
    [/^Ошибка\s+GitHub:\s*(.+)$/, 'GitHub error: $1'],
    [/^Ошибка\s+Dropbox:\s*(.+)$/, 'Dropbox error: $1'],
    [/^Добавлено фото:\s*(\d+)$/, 'Photos added: $1'],
    [/^Сжатие фото\s+(\d+)\s+из\s+(\d+)\.\.\.$/, 'Compressing photo $1 of $2...'],
    [/^Загрузка PDF\s*\((\d+\/\d+)\)\.\.\.$/, 'Loading PDF ($1)...'],
    [/^Заметка «(.+)» будет удалена\.$/, 'Note "$1" will be deleted.'],
    [/^Эта заметка будет удалена\.$/, 'This note will be deleted.'],
    [/^(\d+)\s+(?:день|дня|дней)\s+назад$/, '$1d ago'],
    [/^сегодня$/, 'today'],
    [/^вчера$/, 'yesterday'],
    [/^Картинок:\s*(\d+)$/, 'Images: $1'],
    [/^Размер базы:\s*(.+)$/, 'Database size: $1'],
    [/^([\d.,]+)\s*Б$/, '$1 B'],
    [/^([\d.,]+)\s*КБ$/, '$1 KB'],
    [/^([\d.,]+)\s*МБ$/, '$1 MB'],
    [/^([\d.,]+)\s*ГБ$/, '$1 GB'],
    [/^(\d+)\s+заметок\s*•\s*(\d+)\s+связей$/, '$1 notes • $2 links'],
    [/^Удалить выполненные \((\d+)\)$/, 'Delete completed ($1)'],
[/^Удалить выполненные пункты \((\d+) шт\.\) из этой заметки\?$/, 'Delete completed items ($1) from this note?'],
[/^Сегодня\s*\((\d+)\)$/i, 'Today ($1)'],
[/^Вчера\s*\((\d+)\)$/i, 'Yesterday ($1)'],
[/^Неделя\s*\((\d+)\)$/i, 'This week ($1)'],
[/^Месяц\s*\((\d+)\)$/i, 'This month ($1)'],
[/^Ранее\s*\((\d+)\)$/i, 'Earlier ($1)'],
    [/^Выбрано:\s*(\d+)$/, 'Selected: $1'],
    [/^Удалить в Корзину выбранные заметки \((\d+) шт\.\)\?$/, 'Move selected notes ($1) to Trash?'],
[/^Стереть навсегда выбранные заметки \((\d+) шт\.\) и их файлы без возможности восстановления\?$/, 'Permanently delete selected notes ($1) and their files?'],
[/^Удалить тег\s+(#[^\s]+)\s+из всех заметок\s*\((\d+)\s*шт\.\)\?\s*Сами заметки не удалятся\.$/, 'Delete tag $1 from all notes ($2)? The notes themselves will stay.'],

  ];

  // Месяцы в заголовках групп (например, "Декабрь-2026" -> "December-2026")
  var MONTHS_MAP = {
    'Январь-': 'January-', 'Февраль-': 'February-', 'Март-': 'March-',
    'Апрель-': 'April-', 'Май-': 'May-', 'Июнь-': 'June-',
    'Июль-': 'July-', 'Август-': 'August-', 'Сентябрь-': 'September-',
    'Октябрь-': 'October-', 'Ноябрь-': 'November-', 'Декабрь-': 'December-'
  };

  function translateString(raw) {
    if (!raw || typeof raw !== 'string') return raw;
    var leading = raw.match(/^\s*/)[0];
    var trailing = raw.match(/\s*$/)[0];
    var core = raw.slice(leading.length, raw.length - trailing.length);
    if (!core) return raw;

        if (core.indexOf(' • ') !== -1) {
      var translatedParts = core.split(' • ').map(function(part) {
        return translateString(part.trim());
      });
      return leading + translatedParts.join(' • ') + trailing;
    }


    if (Object.prototype.hasOwnProperty.call(EXACT_DICT, core)) {
      return leading + EXACT_DICT[core] + trailing;
    }

    for (var mKey in MONTHS_MAP) {
      if (core.indexOf(mKey) === 0) {
        return leading + MONTHS_MAP[mKey] + core.slice(mKey.length) + trailing;
      }
    }

    for (var i = 0; i < REGEX_RULES.length; i++) {
      if (REGEX_RULES[i][0].test(core)) {
        return leading + core.replace(REGEX_RULES[i][0], REGEX_RULES[i][1]) + trailing;
      }
    }

    return raw;
  }

  // Защита: не переводим пользовательский контент (заголовки, текст заметок, имена PDF, теги)
  function isUserContentNode(node) {
    var el = (node.nodeType === 1) ? node : node.parentElement;
    if (!el || !el.closest) return false;
    if (el.closest('.comment-toggle-header, .card-comment-badge')) return false;
    // Заголовок сворачиваемого комментария ("Комментарий 11.12.26") переводим, а сам текст комментария — нет
    if (el.closest('.comment-toggle-header')) return false;
    return !!el.closest(
      '#noteTitle, #noteBlocks, .card-title, .card-body, .mini-tag, .readonly-tag-pill, ' +
      '.tag-suggest-chip, .tag-dir-name, .doc-row-name, .pdf-chip-name, .link-chip, ' +
      '.backlink-item, .link-picker-title, .link-picker-sub, .task-item-text, .task-item-source, ' +
      '#graphPreviewTitle, #confirmNoteName, script, style'
    );
  }


  function processElementAttributes(el) {
    if (!el || el.nodeType !== 1) return;
    ['placeholder', 'title'].forEach(function(attr) {
      if (!el.hasAttribute(attr)) return;
      var origKey = 'data-i18n-orig-' + attr;
      if (currentLang === 'en') {
        var curVal = el.getAttribute(attr);
        var origVal = el.getAttribute(origKey);
        var translated = translateString(origVal || curVal);
        if (translated !== curVal) {
          if (!origVal) el.setAttribute(origKey, curVal);
          el.setAttribute(attr, translated);
        }
      } else {
        var saved = el.getAttribute(origKey);
        if (saved && el.getAttribute(attr) !== saved) {
          el.setAttribute(attr, saved);
        }
      }
    });
  }

  function processTextNode(textNode) {
    if (!textNode || textNode.nodeType !== 3) return;
    if (isUserContentNode(textNode)) return;

    if (currentLang === 'en') {
      var cur = textNode.nodeValue;
      if (!cur || !cur.trim()) return;
      var orig = textNode._i18nOrigRu;
      // Если текст изменился программно на новую русскую строку — обновляем оригинал
      if (!orig || (cur !== translateString(orig) && translateString(cur) !== cur)) {
        textNode._i18nOrigRu = cur;
        orig = cur;
      }
      var nextVal = translateString(orig);
      if (nextVal !== cur) {
textNode.nodeValue = nextVal;
}
} else {
if (textNode._i18nOrigRu && textNode.nodeValue !== textNode._i18nOrigRu) {
textNode.nodeValue = textNode._i18nOrigRu;
}
}
}
function walkAndTranslate(root) {
if (!root) return;
if (root.nodeType === 3) {
processTextNode(root);
return;
}
if (root.nodeType !== 1) return;
processElementAttributes(root);
var walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null, false);
var node;
while ((node = walker.nextNode())) {
if (node.nodeType === 1) processElementAttributes(node);
else if (node.nodeType === 3) processTextNode(node);
}
}
function updateLangButtonUI() {
var labelEl = document.getElementById('langToggleText');
if (labelEl) {
labelEl.textContent = (currentLang === 'en') ? 'Русский язык' : 'English';
}
document.documentElement.lang = currentLang;
}
window.setAppLanguage = function(lang) {
currentLang = (lang === 'en') ? 'en' : 'ru';
localStorage.setItem('notally_lang', currentLang);
updateLangButtonUI();
walkAndTranslate(document.body);
};
window.toggleAppLanguage = function() {
window.setAppLanguage(currentLang === 'en' ? 'ru' : 'en');
};
var observer = new MutationObserver(function(mutations) {
if (currentLang !== 'en') return;
mutations.forEach(function(m) {
if (m.type === 'characterData') {
processTextNode(m.target);
} else if (m.type === 'attributes') {
processElementAttributes(m.target);
} else if (m.type === 'childList') {
m.addedNodes.forEach(function(n) { walkAndTranslate(n); });
}
});
});
function initI18n() {
updateLangButtonUI();
if (currentLang === 'en') {
walkAndTranslate(document.body);
}
observer.observe(document.body, {
childList: true,
subtree: true,
characterData: true,
attributes: true,
attributeFilter: ['placeholder', 'title']
});
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', initI18n);
} else {
initI18n();
}
})();
