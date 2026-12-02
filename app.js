window.onerror = function(msg) {
  var st = document.getElementById('statusText');
  if (st) st.textContent = 'Ошибка: ' + msg;
};

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(function() {});
}
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(function() {});
}

var DB_NAME = 'NotallyLocalDB';
var DB_VERSION = 1;
var db = null;
var memoryNotes = [];
var memoryImages = {};
var activeTagFilter = '';
var activeBlockRow = null;


function initDB() {
  return new Promise(function(resolve) {
    try {
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function(e) {
        var d = e.target.result;
        if (!d.objectStoreNames.contains('notes')) d.createObjectStore('notes', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('images')) d.createObjectStore('images', { keyPath: 'hash' });
      };
      req.onsuccess = function(e) { db = e.target.result; resolve(db); };
      req.onerror = function() { resolve(null); };
    } catch (e) { resolve(null); }
  });
}

function dbOp(storeName, mode, callback) {
  return new Promise(function(resolve) {
    if (!db) return resolve(null);
    try {
      var tx = db.transaction(storeName, mode);
      var req = callback(tx.objectStore(storeName));
      req.onsuccess = function() { resolve(req.result); };
      req.onerror = function() { resolve(null); };
    } catch (e) { resolve(null); }
  });
}

function getAllNotes() {
  if (!db) return Promise.resolve(memoryNotes);
  return dbOp('notes', 'readonly', function(s) { return s.getAll(); }).then(function(r) { return r || []; });
}

function saveLocalNote(note) {
  if (!db) {
    var idx = memoryNotes.findIndex(function(n) { return n.id === note.id; });
    if (idx >= 0) memoryNotes[idx] = note; else memoryNotes.push(note);
    return Promise.resolve();
  }
  return dbOp('notes', 'readwrite', function(s) { return s.put(note); });
}

function getLocalImage(hash) {
  if (!db) return Promise.resolve(memoryImages[hash] || null);
  return dbOp('images', 'readonly', function(s) { return s.get(hash); });
}

function saveLocalImage(imgObj) {
  if (!db) { memoryImages[imgObj.hash] = imgObj; return Promise.resolve(); }
  return dbOp('images', 'readwrite', function(s) { return s.put(imgObj); });
}

function compressImageToWebP(file) {
  return new Promise(function(resolve) {
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() {
        var w = img.width, h = img.height, maxW = 1280;
        if (w > maxW) { h = Math.round((h * maxW) / w); w = maxW; }
        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        var dataUrl = canvas.toDataURL('image/webp', 0.8);
        resolve({
          hash: 'img_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
          dataUrl: dataUrl,
          base64: dataUrl.split(',')[1]
        });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function utf8ToB64(str) { return btoa(unescape(encodeURIComponent(str))); }
function b64ToUtf8(b64) { return decodeURIComponent(escape(atob(b64))); }

function getGHConfig() {
  return {
    owner: localStorage.getItem('gh_owner') || '',
    repo: localStorage.getItem('gh_repo') || '',
    token: localStorage.getItem('gh_token') || ''
  };
}

function ghRequest(path, method, body) {
  method = method || 'GET';
  var cfg = getGHConfig();
  if (!cfg.owner || !cfg.repo || !cfg.token) return Promise.reject(new Error('No config'));
  var url = 'https://github.com' + cfg.owner + '/' + cfg.repo + '/contents/' + path;
  var headers = {
    'Authorization': 'Bearer ' + cfg.token,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (body) headers['Content-Type'] = 'application/json';
  return fetch(url, {
    method: method, headers: headers, body: body ? JSON.stringify(body) : null, cache: 'no-store'
  }).then(function(res) {
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('GitHub API ' + res.status);
    return res.json();
  });
}

function setStatus(text) { document.getElementById('statusText').textContent = text; }

async function syncWithGitHub() {
  var cfg = getGHConfig();
  if (!cfg.owner || !cfg.repo || !cfg.token) {
    setStatus('Локальный режим (без облака)');
    return;
  }
  setStatus('Синхронизация...');
  try {
    var localNotes = await getAllNotes();
    for (var i = 0; i < localNotes.length; i++) {
      var note = localNotes[i];
      if (note.deleted) continue;
      var imgs = note.images || [];
      for (var j = 0; j < imgs.length; j++) {
        var hash = imgs[j];
        var imgRecord = await getLocalImage(hash);
        if (imgRecord && !imgRecord.synced) {
          var existing = await ghRequest('images/' + hash + '.webp');
          if (!existing) {
            await ghRequest('images/' + hash + '.webp', 'PUT', {
              message: 'Add image ' + hash, content: imgRecord.base64
            });
          }
          imgRecord.synced = true;
          await saveLocalImage(imgRecord);
        }
      }
    }

    var remoteIndexFile = await ghRequest('notally_index.json');
    var remoteMap = {};
    var indexSha = null;
    if (remoteIndexFile && remoteIndexFile.content) {
      indexSha = remoteIndexFile.sha;
      remoteMap = JSON.parse(b64ToUtf8(remoteIndexFile.content.replace(/\n/g, '')));
    }

    var localMap = {};
    localNotes.forEach(function(n) { localMap[n.id] = n; });
    var allIds = Array.from(new Set(Object.keys(localMap).concat(Object.keys(remoteMap))));
    var needPushIndex = false;

    for (var k = 0; k < allIds.length; k++) {
      var id = allIds[k];
      var loc = localMap[id], rem = remoteMap[id];
      if (loc && (!rem || loc.updatedAt > rem.updatedAt)) {
        remoteMap[id] = loc; needPushIndex = true;
      } else if (rem && (!loc || rem.updatedAt > loc.updatedAt)) {
        await saveLocalNote(rem);
        var remImgs = rem.images || [];
        for (var m = 0; m < remImgs.length; m++) {
          var rHash = remImgs[m];
          if (!(await getLocalImage(rHash))) {
            var imgFile = await ghRequest('images/' + rHash + '.webp');
            if (imgFile && imgFile.content) {
              var cleanB64 = imgFile.content.replace(/\n/g, '');
              await saveLocalImage({
                hash: rHash, base64: cleanB64, dataUrl: 'data:image/webp;base64,' + cleanB64, synced: true
              });
            }
          }
        }
      }
    }

    if (needPushIndex) {
      var payload = {
        message: 'Sync notes ' + new Date().toISOString(),
        content: utf8ToB64(JSON.stringify(remoteMap, null, 2))
      };
      if (indexSha) payload.sha = indexSha;
      await ghRequest('notally_index.json', 'PUT', payload);
    }

    await renderNotes();
    setStatus('Синхронизировано в ' + new Date().toLocaleTimeString().slice(0, 5));
  } catch (err) {
    setStatus('Ошибка сети/API (данные локально)');
  }
}

var COLORS = ['#ffffff', '#f28b82', '#fbbc04', '#fff475', '#ccff90', '#a7ffeb', '#cbf0f8', '#d7aefb'];
var currentNote = null;
var syncTimer = null;

function scheduleSync() {
  clearTimeout(syncTimer);
  setStatus('Сохранено локально...');
  syncTimer = setTimeout(syncWithGitHub, 3500);
}

function parseTags(str) {
  if (!str) return [];
  var raw = str.split(/[\s,]+/);
  var result = [];
  raw.forEach(function(item) {
    var clean = item.replace(/^#+/, '').trim().toLowerCase();
    if (clean && result.indexOf('#' + clean) === -1) {
      result.push('#' + clean);
    }
  });
  return result;
}

function renderTagsBar(allNotes) {
  var bar = document.getElementById('tagsBar');
  bar.innerHTML = '';
  var tagSet = [];
  allNotes.forEach(function(n) {
    if (n.deleted) return;
    (n.tags || []).forEach(function(t) {
      if (tagSet.indexOf(t) === -1) tagSet.push(t);
    });
  });
  if (tagSet.length === 0) return;

  var allChip = document.createElement('div');
  allChip.className = 'tag-chip' + (activeTagFilter === '' ? ' active' : '');
  allChip.textContent = 'Все';
  allChip.onclick = function() {
    activeTagFilter = '';
    renderNotes(document.getElementById('searchInput').value);
  };
  bar.appendChild(allChip);

  tagSet.sort().forEach(function(tag) {
    var chip = document.createElement('div');
    chip.className = 'tag-chip' + (activeTagFilter === tag ? ' active' : '');
    chip.textContent = tag;
    chip.onclick = function() {
      activeTagFilter = (activeTagFilter === tag) ? '' : tag;
      renderNotes(document.getElementById('searchInput').value);
    };
    bar.appendChild(chip);
  });
}


function buildFormattedBody(note, container) {
  var allLines = (note.body || '').split('\n');
  var nonEmpty = [];
  allLines.forEach(function(line, idx) {
    if (line.trim() !== '') {
      nonEmpty.push({ text: line, origIdx: idx });
    }
  });

  var maxLines = 5;
  var visibleLines = nonEmpty.slice(0, maxLines);

  visibleLines.forEach(function(item) {
    var line = item.text;
    var lineIdx = item.origIdx;

    if (line.indexOf('## ') === 0) {
      var h = document.createElement('div');
      h.className = 'card-subh';
      h.textContent = line.slice(3);
      container.appendChild(h);
    } else if (line.indexOf('[ ] ') === 0 || line.indexOf('[x] ') === 0 || line.indexOf('[X] ') === 0) {
      var isDone = line.charAt(1).toLowerCase() === 'x';
      var row = document.createElement('div');
      row.className = 'card-li' + (isDone ? ' done' : '');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = isDone;
      cb.onclick = async function(e) {
        e.stopPropagation();
        var updatedLines = note.body.split('\n');
        var cur = updatedLines[lineIdx];
        updatedLines[lineIdx] = (cb.checked ? '[x] ' : '[ ] ') + cur.slice(4);
        note.body = updatedLines.join('\n');
        note.updatedAt = Date.now();
        await saveLocalNote(note);
        await renderNotes(document.getElementById('searchInput').value);
        scheduleSync();
      };
      var span = document.createElement('span');
      span.textContent = line.slice(4);
      row.appendChild(cb);
      row.appendChild(span);
      container.appendChild(row);
    } else if (line.indexOf('- ') === 0) {
      var brow = document.createElement('div');
      brow.className = 'card-li';
      brow.textContent = '• ' + line.slice(2);
      container.appendChild(brow);
    } else {
      var p = document.createElement('div');
      p.textContent = line;
      container.appendChild(p);
    }
  });

  if (nonEmpty.length > maxLines) {
    var more = document.createElement('div');
    more.style.color = 'var(--muted)';
    more.style.fontSize = '12px';
    more.style.marginTop = '2px';
    more.textContent = '... ещё ' + (nonEmpty.length - maxLines) + ' стр.';
    container.appendChild(more);
  }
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
  var yyyy = date.getFullYear();
  return dd + '.' + mm + '.' + yyyy;
}



async function renderNotes(filter) {
filter = (filter !== undefined) ? filter : document.getElementById('searchInput').value;
var grid = document.getElementById('notesGrid');
grid.innerHTML = '';
var all = await getAllNotes();
renderTagsBar(all);
var q = filter.trim().toLowerCase();
var visible = all
.filter(function(n) { return !n.deleted; })
.filter(function(n) {
if (activeTagFilter && (n.tags || []).indexOf(activeTagFilter) === -1) return false;
if (!q) return true;
var tagsStr = (n.tags || []).join(' ');
var haystack = ((n.title || '') + ' ' + (n.body || '') + ' ' + tagsStr).toLowerCase();
return haystack.indexOf(q) !== -1;
})
.sort(function(a, b) { return b.updatedAt - a.updatedAt; });
document.getElementById('countText').textContent = visible.length + ' заметок';
for (var i = 0; i < visible.length; i++) {
(function(note) {
var card = document.createElement('div');
card.className = 'card';
card.style.backgroundColor = note.color || '#ffffff';
card.onclick = function() { openEditor(note); };
if (note.images && note.images.length > 0) {
var thumbWrap = document.createElement('div');
thumbWrap.className = 'card-thumb-wrap';
if (note.images.length > 1) {
var badge = document.createElement('span');
badge.className = 'img-badge';
badge.textContent = '+' + (note.images.length - 1);
thumbWrap.appendChild(badge);
}
card.appendChild(thumbWrap);
getLocalImage(note.images[0]).then(function(imgData) {
if (imgData) {
var img = document.createElement('img');
img.src = imgData.dataUrl;
thumbWrap.insertBefore(img, thumbWrap.firstChild);
}
});
}
if (note.title) {
var t = document.createElement('div');
t.className = 'card-title';
t.textContent = note.title;
card.appendChild(t);
}
if (note.body) {
var b = document.createElement('div');
b.className = 'card-body';
buildFormattedBody(note, b);
card.appendChild(b);
}
if (note.tags && note.tags.length > 0) {
var tBox = document.createElement('div');
tBox.className = 'card-tags';
note.tags.forEach(function(tg) {
var chip = document.createElement('span');
chip.className = 'mini-tag';
chip.textContent = tg;
tBox.appendChild(chip);
});
card.appendChild(tBox);
}
        if (note.updatedAt) {
        var dEl = document.createElement('div');
        dEl.className = 'card-date';
        dEl.textContent = formatEditDate(note.updatedAt);
        card.appendChild(dEl);
      }

grid.appendChild(card);
})(visible[i]);
}
}




function createBlockRow(type, text, done) {
  var row = document.createElement('div');
  row.className = 'block-row' + (done ? ' done' : '');
  row.dataset.type = type;

  if (type === 'bullet') {
    var pref = document.createElement('span');
    pref.className = 'block-prefix';
    pref.textContent = '•';
    row.appendChild(pref);
  } else if (type === 'check') {
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!done;
    cb.onchange = function() {
      if (cb.checked) row.classList.add('done'); else row.classList.remove('done');
    };
    row.appendChild(cb);
  }

  var editable = document.createElement('div');
  editable.className = 'block-text';
  editable.contentEditable = 'true';
  editable.textContent = text || '';

  if (type === 'subh') editable.dataset.placeholder = 'Подзаголовок';
  else if (type === 'check') editable.dataset.placeholder = 'Пункт списка';
  else if (type === 'bullet') editable.dataset.placeholder = 'Элемент списка';
  else editable.dataset.placeholder = 'Текст заметки...';

  editable.onfocus = function() { activeBlockRow = row; };

  editable.onkeydown = function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      var nextType = (type === 'bullet' || type === 'check') ? type : 'text';
      var newRow = createBlockRow(nextType, '', false);
      row.parentNode.insertBefore(newRow, row.nextSibling);
      newRow.querySelector('.block-text').focus();
    } else if (e.key === 'Backspace' && editable.textContent === '') {
      if (type !== 'text') {
        e.preventDefault();
        var plainRow = createBlockRow('text', '', false);
        row.parentNode.replaceChild(plainRow, row);
        plainRow.querySelector('.block-text').focus();
      } else if (row.previousElementSibling) {
        e.preventDefault();
        var prevEditable = row.previousElementSibling.querySelector('.block-text');
        row.remove();
        if (prevEditable) {
          prevEditable.focus();
          var range = document.createRange();
          range.selectNodeContents(prevEditable);
          range.collapse(false);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
    }
  };

  row.appendChild(editable);
  return row;
}

function renderEditorBlocks(bodyText) {
  var container = document.getElementById('noteBlocks');
  container.innerHTML = '';
  var lines = (bodyText || '').split('\n');
  if (lines.length === 0) lines = [''];

  lines.forEach(function(line) {
    var row;
    if (line.indexOf('## ') === 0) row = createBlockRow('subh', line.slice(3), false);
    else if (line.indexOf('[ ] ') === 0) row = createBlockRow('check', line.slice(4), false);
    else if (line.indexOf('[x] ') === 0 || line.indexOf('[X] ') === 0) row = createBlockRow('check', line.slice(4), true);
    else if (line.indexOf('- ') === 0) row = createBlockRow('bullet', line.slice(2), false);
    else row = createBlockRow('text', line, false);
    container.appendChild(row);
  });
  activeBlockRow = container.lastElementChild;
}

function serializeEditorBlocks() {
  var rows = document.querySelectorAll('#noteBlocks .block-row');
  var lines = [];
  rows.forEach(function(row) {
    var type = row.dataset.type;
    var text = row.querySelector('.block-text').textContent.replace(/\n/g, ' ');
    if (type === 'subh') lines.push('## ' + text);
    else if (type === 'check') {
      var cb = row.querySelector('input[type="checkbox"]');
      lines.push((cb && cb.checked ? '[x] ' : '[ ] ') + text);
    } else if (type === 'bullet') lines.push('- ' + text);
    else lines.push(text);
  });
  return lines.join('\n').trim();
}

function setActiveBlockType(newType) {
  var container = document.getElementById('noteBlocks');
  var target = (activeBlockRow && container.contains(activeBlockRow)) ? activeBlockRow : container.lastElementChild;
  if (!target) {
    var fresh = createBlockRow(newType, '', false);
    container.appendChild(fresh);
    fresh.querySelector('.block-text').focus();
    return;
  }
  var currentText = target.querySelector('.block-text').textContent;
  var finalType = (target.dataset.type === newType) ? 'text' : newType;
  var replacement = createBlockRow(finalType, currentText, false);
  container.replaceChild(replacement, target);
  var ed = replacement.querySelector('.block-text');
  ed.focus();
  var range = document.createRange();
  range.selectNodeContents(ed);
  range.collapse(false);
  var sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

async function openEditor(note) {
  currentNote = note ? {
    id: note.id, title: note.title || '', body: note.body || '',
    tags: (note.tags || []).slice(), color: note.color || '#ffffff',
    images: (note.images || []).slice(), updatedAt: note.updatedAt, deleted: !!note.deleted
  } : {
    id: 'note_' + Date.now(), title: '', body: '', tags: [], color: '#ffffff', images: [], updatedAt: Date.now(), deleted: false
  };

  var modal = document.getElementById('editorModal');
  modal.style.backgroundColor = currentNote.color;
  document.getElementById('noteTitle').value = currentNote.title;
    var edDate = document.getElementById('editorDate');
  if (edDate) {
    edDate.textContent = note ? 'Изм.: ' + formatEditDate(currentNote.updatedAt) : 'Новая заметка';
  }

  document.getElementById('noteTags').value = currentNote.tags.join(' ');
  renderEditorBlocks(currentNote.body);
  renderColorPicker();
  await renderEditorImages();
  modal.classList.add('open');
}

function renderColorPicker() {
  var container = document.getElementById('colorPicker');
  container.innerHTML = '';
  COLORS.forEach(function(c) {
    var dot = document.createElement('div');
    dot.className = 'color-dot' + (currentNote.color === c ? ' active' : '');
    dot.style.backgroundColor = c;
    dot.onclick = function() {
      currentNote.color = c;
      document.getElementById('editorModal').style.backgroundColor = c;
      renderColorPicker();
    };
    container.appendChild(dot);
  });
}

function openLightbox(dataUrl) {
  document.getElementById('lightboxImg').src = dataUrl;
  document.getElementById('lightboxModal').classList.add('open');
}

async function renderEditorImages() {
  var box = document.getElementById('editorImages');
  box.innerHTML = '';
  for (var i = 0; i < currentNote.images.length; i++) {
    (function(hash) {
      getLocalImage(hash).then(function(imgData) {
        if (!imgData) return;
        var wrap = document.createElement('div');
        wrap.className = 'preview-item';
        var img = document.createElement('img');
        img.src = imgData.dataUrl;
        img.onclick = function() { openLightbox(imgData.dataUrl); };

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'del-img';
        btn.textContent = '×';
        btn.onclick = function(e) {
          e.stopPropagation();
          currentNote.images = currentNote.images.filter(function(h) { return h !== hash; });
          renderEditorImages();
        };
        wrap.appendChild(img);
        wrap.appendChild(btn);
        box.appendChild(wrap);
      });
    })(currentNote.images[i]);
  }
}

async function saveAndCloseEditor() {
  var title = document.getElementById('noteTitle').value.trim();
  var body = serializeEditorBlocks();
  var tags = parseTags(document.getElementById('noteTags').value);
  document.getElementById('editorModal').classList.remove('open');

  if (!title && !body && currentNote.images.length === 0) return;

  currentNote.title = title;
  currentNote.body = body;
  currentNote.tags = tags;
  currentNote.updatedAt = Date.now();
  await saveLocalNote(currentNote);
  await renderNotes();
  scheduleSync();
}




document.getElementById('btnText').onclick = function() { setActiveBlockType('text'); };
document.getElementById('btnSubh').onclick = function() { setActiveBlockType('subh'); };
document.getElementById('btnBullet').onclick = function() { setActiveBlockType('bullet'); };
document.getElementById('btnCheck').onclick = function() { setActiveBlockType('check'); };

document.getElementById('noteBlocks').onclick = function(e) {
  if (e.target.id === 'noteBlocks') {
    var last = document.getElementById('noteBlocks').lastElementChild;
    if (last) last.querySelector('.block-text').focus();
  }
};

document.getElementById('closeLightboxBtn').onclick = function() {
  document.getElementById('lightboxModal').classList.remove('open');
};
document.getElementById('lightboxModal').onclick = function(e) {
  if (e.target.id === 'lightboxModal') {
    document.getElementById('lightboxModal').classList.remove('open');
  }
};





document.getElementById('addNoteBtn').onclick = function() { openEditor(null); };
document.getElementById('closeEditorBtn').onclick = saveAndCloseEditor;
document.getElementById('deleteNoteBtn').onclick = async function() {
if (!currentNote) return;
currentNote.deleted = true;
currentNote.updatedAt = Date.now();
await saveLocalNote(currentNote);
document.getElementById('editorModal').classList.remove('open');
await renderNotes();
scheduleSync();
};
document.getElementById('imageInput').onchange = async function(e) {
var file = e.target.files[0];
if (!file) return;
var compressed = await compressImageToWebP(file);
await saveLocalImage({ hash: compressed.hash, dataUrl: compressed.dataUrl, base64: compressed.base64, synced: false });
currentNote.images.push(compressed.hash);
await renderEditorImages();
e.target.value = '';
};
document.getElementById('searchInput').oninput = function(e) { renderNotes(e.target.value); };
document.getElementById('syncBtn').onclick = syncWithGitHub;
document.getElementById('settingsBtn').onclick = function() {
var cfg = getGHConfig();
document.getElementById('ghOwner').value = cfg.owner;
document.getElementById('ghRepo').value = cfg.repo;
document.getElementById('ghToken').value = cfg.token;
document.getElementById('settingsModal').classList.add('open');
};
document.getElementById('closeSettingsBtn').onclick = function() {
document.getElementById('settingsModal').classList.remove('open');
};
document.getElementById('saveSettingsBtn').onclick = function() {
localStorage.setItem('gh_owner', document.getElementById('ghOwner').value.trim());
localStorage.setItem('gh_repo', document.getElementById('ghRepo').value.trim());
localStorage.setItem('gh_token', document.getElementById('ghToken').value.trim());
document.getElementById('settingsModal').classList.remove('open');
syncWithGitHub();
};
initDB().then(async function() {
await renderNotes();
syncWithGitHub();
});
