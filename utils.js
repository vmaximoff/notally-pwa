var activeTagFilter = '';
var viewMode = localStorage.getItem('notally_view') || 'grid';
var themeMode = localStorage.getItem('notally_theme') || 'light';

var COLORS = ['#ffffff', '#f28b82', '#fbbc04', '#fff475', '#ccff90', '#a7ffeb', '#cbf0f8', '#d7aefb'];
var DARK_COLOR_MAP = {
  '#ffffff': '#1e1e1e',
  '#f28b82': '#5c2b29',
  '#fbbc04': '#614a19',
  '#fff475': '#635d19',
  '#ccff90': '#345920',
  '#a7ffeb': '#16504b',
  '#cbf0f8': '#2d555e',
  '#d7aefb': '#42275e'
};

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
