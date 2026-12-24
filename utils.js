var activeTagFilter = '';
var viewMode = localStorage.getItem('notally_view') || 'grid';
var themeMode = localStorage.getItem('notally_theme') || 'light';

var COLORS = [
  '#ffffff', // Белый
  '#e8eaed', // Светло-серый (второй слева)
  '#f28b82', // Коралловый
  '#fbbc04', // Тёплый янтарный
  '#fff475', // Лимонный
  '#ccff90', // Мятный
  '#a7ffeb', // Бирюзовый
  '#cbf0f8', // Небесный
  '#d7aefb'  // Лавандовый
];


// Мягкие пастельные оттенки и сине-графитовая база Telegram для тёмной темы
var DARK_COLOR_MAP = {
  '#ffffff': '#242f3d', // Базовая карточка (стиль Telegram)
  '#e8eaed': '#2f3e50', // Графитово-синий (второй слева)
  '#f28b82': '#d99b96', // Матовый пастельно-розовый E-Ink
  '#fbbc04': '#d9b87c', // Матовый песочно-охристый E-Ink
  '#fff475': '#d6cf8b', // Матовый пастельно-лимонный E-Ink
  '#ccff90': '#a8cfa0', // Матовый шалфейно-мятный E-Ink
  '#a7ffeb': '#96cfc4', // Матовый аквамариновый E-Ink
  '#cbf0f8': '#a3c4d1', // Матовый серо-голубой E-Ink
  '#d7aefb': '#bfa6d9'  // Матовый пыльно-лавандовый E-Ink
};


function isPastelDarkCard(hex) {
  var c = (hex || '#ffffff').toLowerCase();
  if (themeMode !== 'dark') return false;
  var resolved = (DARK_COLOR_MAP[c] || '#242f3d').toLowerCase();
  return resolved !== '#242f3d' && resolved !== '#2f3e50' && resolved !== '#1e1e1e' && resolved !== '#2c2e33';
}


function resolveCardColor(hex) {
  var c = (hex || '#ffffff').toLowerCase();
  if (themeMode === 'dark') return DARK_COLOR_MAP[c] || '#1e1e1e';
  return c;
}




function formatEditDate(timestamp) {
  if (!timestamp) return '';
  var now = new Date();
  var date = new Date(timestamp);
  var startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var startTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  var diffDays = Math.floor((startToday - startTarget) / 86400000);

  if (diffDays <= 0) return 'сегодня';
  if (diffDays === 1) return 'вчера';
  if (diffDays <= 30) {
    var mod10 = diffDays % 10;
    var mod100 = diffDays % 100;
    var word = 'дней';
    if (mod10 === 1 && mod100 !== 11) word = 'день';
    else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) word = 'дня';
    return diffDays + ' ' + word + ' назад';
  }
  var dd = ('0' + date.getDate()).slice(-2);
  var mm = ('0' + (date.getMonth() + 1)).slice(-2);
  return dd + '.' + mm + '.' + date.getFullYear();
}


function getNoteCreatedTimestamp(note) {
  if (!note) return Date.now();
  if (note.createdAt) return Number(note.createdAt);
  if (note.id && note.id.indexOf('note_') === 0) {
    var parts = note.id.split('_');
    var parsed = Number(parts[1]);
    if (parsed > 1500000000000 && parsed < 3000000000000) return parsed;
  }
  return Number(note.updatedAt) || Date.now();
}

function formatFullDateDDMMYYYY(timestamp) {
  if (!timestamp) return '';
  var d = new Date(timestamp);
  var dd = ('0' + d.getDate()).slice(-2);
  var mm = ('0' + (d.getMonth() + 1)).slice(-2);
  return dd + '.' + mm + '.' + d.getFullYear();
}



function parseTags(str) {
  if (!str) return [];
  var raw = str.split(/[\s,]+/);
  var result = [];
  raw.forEach(function(item) {
    var clean = item.replace(/^#+/, '').trim().toLowerCase();
    if (clean && result.indexOf('#' + clean) === -1) result.push('#' + clean);
  });
  return result;
}




var MONTH_NAMES_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

function getDateGroupInfo(timestamp) {
  var now = new Date();
  var date = new Date(timestamp || Date.now());

  var startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var startTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  var diffDays = Math.floor((startToday - startTarget) / 86400000);

  if (diffDays <= 0) {
    return { key: '0_today', label: 'Сегодня', order: 0 };
  }
  if (diffDays === 1) {
    return { key: '1_yesterday', label: 'Вчера', order: 1 };
  }
  if (diffDays <= 7) {
    return { key: '2_week', label: 'Неделя', order: 2 };
  }
  if (date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()) {
    return { key: '3_month', label: 'Месяц', order: 3 };
  }

  var ymKey = '4_' + date.getFullYear() + '_' + ('0' + (date.getMonth() + 1)).slice(-2);
  var ymLabel = MONTH_NAMES_RU[date.getMonth()] + '-' + date.getFullYear();
  var sortOrder = 100000 - (date.getFullYear() * 12 + date.getMonth());
  return { key: ymKey, label: ymLabel, order: sortOrder };
}


function renderRichInline(container, rawText, interactive) {
  container.innerHTML = '';
  if (!rawText) return;

  // Ищем ссылки, **жирный** или `код`
  var tokenRegex = /(https?:\/\/[^\s<>"']+|\*\*[^*\n]+?\*\*|`[^`\n]+?`)/g;
  var lastIndex = 0;
  var match;

  while ((match = tokenRegex.exec(rawText)) !== null) {
    if (match.index > lastIndex) {
      container.appendChild(document.createTextNode(rawText.slice(lastIndex, match.index)));
    }

    var token = match[1];

    if (token.indexOf('http://') === 0 || token.indexOf('https://') === 0) {
      var cleanUrl = token.replace(/[.,;:!?)]+$/, '');
      var trailing = token.slice(cleanUrl.length);
      if (interactive) {
        var a = document.createElement('a');
        a.className = 'external-url';
        a.href = cleanUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = cleanUrl;
        a.onclick = function(e) { e.stopPropagation(); };
        container.appendChild(a);
      } else {
        container.appendChild(document.createTextNode(cleanUrl));
      }
      if (trailing) {
        container.appendChild(document.createTextNode(trailing));
      }
    } else if (token.indexOf('**') === 0 && token.slice(-2) === '**') {
      var strong = document.createElement('strong');
      strong.textContent = token.slice(2, -2);
      container.appendChild(strong);
    } else if (token.charAt(0) === '`' && token.slice(-1) === '`') {
      var code = document.createElement('code');
      code.className = 'inline-code';
      code.textContent = token.slice(1, -1);
      if (interactive && navigator.clipboard) {
        code.title = 'Нажмите, чтобы скопировать';
        (function(codeEl, val) {
          codeEl.onclick = function(e) {
            e.stopPropagation();
            navigator.clipboard.writeText(val).then(function() {
              codeEl.classList.add('copied');
              setTimeout(function() { codeEl.classList.remove('copied'); }, 900);
            }).catch(function() {});
          };
        })(code, token.slice(1, -1));
      }
      container.appendChild(code);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < rawText.length) {
    container.appendChild(document.createTextNode(rawText.slice(lastIndex)));
  }
}



async function readPdfFileWithHash(file) {
  var MAX_PDF_BYTES = 15 * 1024 * 1024; // Лимит 15 МБ
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('Файл «' + file.name + '» превышает лимит 15 МБ');
  }

  var arrayBuf = await file.arrayBuffer();
  var hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuf);
  var hashArray = Array.from(new Uint8Array(hashBuffer));
  var hashHex = hashArray.map(function(b) { return b.toString(16).padStart(2, '0'); }).join('');

  var bytes = new Uint8Array(arrayBuf);
  var binChunks = [];
  var CHUNK = 0x8000;
  for (var i = 0; i < bytes.length; i += CHUNK) {
    binChunks.push(String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK)));
  }
  var b64 = btoa(binChunks.join(''));

  var lowerName = (file.name || '').toLowerCase();
  var mime = file.type || 'application/pdf';
  if (lowerName.endsWith('.docx')) {
    mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  } else if (lowerName.endsWith('.doc')) {
    mime = 'application/msword';
  } else if (lowerName.endsWith('.xlsx')) {
    mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  } else if (lowerName.endsWith('.xls')) {
    mime = 'application/vnd.ms-excel';
  } else if (lowerName.endsWith('.odt')) {
    mime = 'application/vnd.oasis.opendocument.text';
  } else if (lowerName.endsWith('.ods')) {
    mime = 'application/vnd.oasis.opendocument.spreadsheet';
  }

  return {
    hash: hashHex,
    base64: b64,
    dataUrl: 'data:' + mime + ';base64,' + b64,
    mimeType: mime,
    name: file.name || 'document.pdf',
    size: file.size
  };
}


var ICON_CALENDAR_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
var ICON_CLOCK_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
var ICON_ALERT_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';

function formatDueDateBadge(isoDateStr, isAllDone) {
  if (!isoDateStr) return null;
  var parts = isoDateStr.split('-');
  if (parts.length !== 3) return null;
  var due = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  due.setHours(0, 0, 0, 0);

  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var diffDays = Math.round((due.getTime() - today.getTime()) / 86400000);

  var months = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  var shortLabel = due.getDate() + ' ' + months[due.getMonth()];

  if (isAllDone) {
    return { text: shortLabel, svg: ICON_CALENDAR_SVG, state: 'done', diffDays: diffDays };
  }
  if (diffDays < 0) {
    return { text: 'Просрочено (' + shortLabel + ')', svg: ICON_ALERT_SVG, state: 'overdue', diffDays: diffDays };
  }
  if (diffDays === 0) {
    return { text: 'На сегодня', svg: ICON_CLOCK_SVG, state: 'today', diffDays: 0 };
  }
  if (diffDays === 1) {
    return { text: 'На завтра', svg: ICON_CALENDAR_SVG, state: 'tomorrow', diffDays: 1 };
  }
  return { text: shortLabel, svg: ICON_CALENDAR_SVG, state: 'upcoming', diffDays: diffDays };
}

function extractInlineDueDate(lineText, fallbackDueDate) {
  var m = (lineText || '').match(/(?:^|\s)@(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?(?=\s|$|[.,!?;:])/);
  if (!m) return fallbackDueDate || '';
  var day = parseInt(m[1], 10);
  var month = parseInt(m[2], 10);
  if (day < 1 || day > 31 || month < 1 || month > 12) return fallbackDueDate || '';

  var now = new Date();
  var year = now.getFullYear();
  if (m[3]) {
    var yNum = parseInt(m[3], 10);
    year = yNum < 100 ? (2000 + yNum) : yNum;
  } else {
    var candidate = new Date(year, month - 1, day);
    if ((now.getTime() - candidate.getTime()) > 60 * 86400000) {
      year += 1;
    }
  }
  return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}


function stripInlineDueDate(lineText) {
  return (lineText || '')
    .replace(/(?:^|\s)@\d{1,2}\.\d{1,2}(?:\.\d{2,4})?(?=\s|$|[.,!?;:])/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
