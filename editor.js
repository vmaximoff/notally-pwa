var currentNote = null;

function getCurrentBlockRow() {
  var sel = window.getSelection();
  if (!sel || !sel.rangeCount) return null;
  var node = sel.anchorNode;
  if (node && node.nodeType === 3) node = node.parentNode;
  return node && node.closest ? node.closest('.block-row') : null;
}

function focusBlockText(editable, toEnd) {
  if (!editable) return;
  editable.focus();
  var range = document.createRange();
  range.selectNodeContents(editable);
  range.collapse(!toEnd);
  var sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}



var notesTitleMap = {};


function buildLinkChipElement(targetId, titleText) {
  var chip = document.createElement('span');
  chip.className = 'note-link-chip';
  chip.contentEditable = 'false';
  chip.dataset.noteId = targetId;
  chip.dataset.fallbackTitle = titleText;

  var label = document.createElement('span');
  label.textContent = '↗ ' + titleText;
  label.onclick = function(e) {
    e.preventDefault();
    e.stopPropagation();
    navigateToLinkedNote(targetId);
  };

  var del = document.createElement('span');
  del.className = 'chip-del-btn';
  del.textContent = '×';
  del.title = 'Удалить ссылку';
  del.onclick = function(e) {
    e.preventDefault();
    e.stopPropagation();
    chip.remove();
  };

  chip.appendChild(label);
  chip.appendChild(del);
  return chip;
}

function renderTextWithLinks(container, rawText) {
  container.innerHTML = '';
  var regex = /\[\[(note_[a-zA-Z0-9_]+)\|([^\]]+)\]\]/g;
  var lastIndex = 0;
  var match;

  while ((match = regex.exec(rawText)) !== null) {
    if (match.index > lastIndex) {
      container.appendChild(document.createTextNode(rawText.slice(lastIndex, match.index)));
    }
    var targetId = match[1];
    var fallbackTitle = match[2];
    var actualTitle = notesTitleMap[targetId] || fallbackTitle;

    container.appendChild(buildLinkChipElement(targetId, actualTitle));
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < rawText.length) {
    container.appendChild(document.createTextNode(rawText.slice(lastIndex)));
  }
}





function createBlockRow(type, text, done) {
  var row = document.createElement('div');
  row.className = 'block-row' + (done ? ' done' : '');
  row.dataset.type = type;

  if (type === 'bullet') {
    var pref = document.createElement('span');
    pref.className = 'block-prefix';
    pref.contentEditable = 'false';
    pref.textContent = '•';
    row.appendChild(pref);
  } else if (type === 'check') {
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.contentEditable = 'false';
    cb.checked = !!done;
    cb.onchange = function() {
      if (cb.checked) row.classList.add('done'); else row.classList.remove('done');
    };
    row.appendChild(cb);
  }

  var editable = document.createElement('div');
  editable.className = 'block-text';
  renderTextWithLinks(editable, text || '');

  if (type === 'subh') editable.dataset.placeholder = 'Подзаголовок';
  else if (type === 'check') editable.dataset.placeholder = 'Пункт списка';
  else if (type === 'bullet') editable.dataset.placeholder = 'Элемент списка';
  else editable.dataset.placeholder = 'Текст заметки...';

  row.appendChild(editable);
  return row;
}





function renderEditorBlocks(bodyText) {
  var container = document.getElementById('noteBlocks');
  container.innerHTML = '';
  container.contentEditable = 'true';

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

  container.onkeydown = function(e) {
    var row = getCurrentBlockRow();
    if (!row) return;
    var type = row.dataset.type || 'text';
    var ed = row.querySelector('.block-text');

    if (e.key === 'Enter' && !e.shiftKey) {
      var sel = window.getSelection();
      if (!sel.isCollapsed) return;

      e.preventDefault();
      var range = sel.getRangeAt(0);
      var afterRange = range.cloneRange();
      afterRange.selectNodeContents(ed);
      afterRange.setStart(range.endContainer, range.endOffset);
      var tailText = afterRange.toString();
      afterRange.deleteContents();

      var nextType = (type === 'bullet' || type === 'check') ? type : 'text';
      var newRow = createBlockRow(nextType, tailText, false);
      container.insertBefore(newRow, row.nextSibling);
      focusBlockText(newRow.querySelector('.block-text'), false);
    } else if (e.key === 'Backspace') {
      var selBs = window.getSelection();
      if (!selBs.isCollapsed) return;

      var rBs = selBs.getRangeAt(0);
      var preRange = rBs.cloneRange();
      preRange.selectNodeContents(ed);
      preRange.setEnd(rBs.startContainer, rBs.startOffset);

      if (preRange.toString().length === 0) {
        if (type !== 'text') {
          e.preventDefault();
          var plainRow = createBlockRow('text', ed.textContent, false);
          container.replaceChild(plainRow, row);
          focusBlockText(plainRow.querySelector('.block-text'), false);
        } else if (row.previousElementSibling) {
          e.preventDefault();
          var prevRow = row.previousElementSibling;
          var prevEd = prevRow.querySelector('.block-text');
          var prevLen = prevEd.textContent.length;
          prevEd.textContent += ed.textContent;
          row.remove();
          prevEd.focus();
          if (prevEd.firstChild) {
            var r = document.createRange();
            r.setStart(prevEd.firstChild, prevLen);
            r.collapse(true);
            selBs.removeAllRanges();
            selBs.addRange(r);
          }
        }
      }
    }
  };

  container.oninput = function() {
    if (!container.querySelector('.block-row')) {
      var plain = container.textContent;
      container.innerHTML = '';
      var fresh = createBlockRow('text', plain, false);
      container.appendChild(fresh);
      focusBlockText(fresh.querySelector('.block-text'), true);
    }
  };
}



function serializeEditableNode(editable) {
  var out = '';
  editable.childNodes.forEach(function(node) {
    if (node.nodeType === 3) {
      out += node.nodeValue;
    } else if (node.classList && node.classList.contains('note-link-chip')) {
      var nid = node.dataset.noteId;
      var title = notesTitleMap[nid] || node.dataset.fallbackTitle || 'Заметка';
      out += '[[' + nid + '|' + title + ']]';
    } else {
      out += node.textContent;
    }
  });
  return out.replace(/\n/g, ' ');
}

function serializeEditorBlocks() {
  var rows = document.querySelectorAll('#noteBlocks .block-row');
  if (rows.length === 0) {
    return document.getElementById('noteBlocks').textContent.trim();
  }
  var lines = [];
  rows.forEach(function(row) {
    var type = row.dataset.type || 'text';
    var ed = row.querySelector('.block-text');
    var text = ed ? serializeEditableNode(ed) : row.textContent.replace(/\n/g, ' ');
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
  var target = getCurrentBlockRow() || container.lastElementChild;
  if (!target) {
    var fresh = createBlockRow(newType, '', false);
    container.appendChild(fresh);
    focusBlockText(fresh.querySelector('.block-text'), false);
    return;
  }
  var currentText = target.querySelector('.block-text').textContent;
  var finalType = (target.dataset.type === newType) ? 'text' : newType;
  var replacement = createBlockRow(finalType, currentText, false);
  container.replaceChild(replacement, target);
  focusBlockText(replacement.querySelector('.block-text'), true);
}

async function navigateToLinkedNote(targetId) {
  var all = await getAllNotes();
  var target = all.find(function(n) { return n.id === targetId && !n.deleted; });
  if (!target) {
    alert('Связанная заметка не найдена или была удалена.');
    return;
  }
  await saveAndCloseEditor();
  await openEditor(target);
}

async function renderBacklinks(noteId) {
  var box = document.getElementById('backlinksBox');
  if (!box) return;
  box.innerHTML = '';
  box.classList.remove('has-links');

  var all = await getAllNotes();
  var incoming = all.filter(function(n) {
    return !n.deleted && n.id !== noteId && (n.body || '').indexOf('[[' + noteId + '|') !== -1;
  });

  if (incoming.length === 0) return;

  box.classList.add('has-links');
  var titleEl = document.createElement('div');
  titleEl.className = 'backlinks-title';
  titleEl.textContent = 'Упоминается в (' + incoming.length + '):';
  box.appendChild(titleEl);

  var listEl = document.createElement('div');
  listEl.className = 'backlinks-list';

  incoming.forEach(function(srcNote) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'backlink-item';
    btn.textContent = '↖ ' + (srcNote.title || 'Без заголовка');
    btn.onclick = function() { navigateToLinkedNote(srcNote.id); };
    listEl.appendChild(btn);
  });

  box.appendChild(listEl);
}


function insertLinkChipAtCursor(targetNote) {
  var container = document.getElementById('noteBlocks');
  var row = getCurrentBlockRow() || container.lastElementChild;
  if (!row) {
    row = createBlockRow('text', '', false);
    container.appendChild(row);
  }
  var ed = row.querySelector('.block-text');
  var title = targetNote.title || 'Без заголовка';
  notesTitleMap[targetNote.id] = title;

  var chip = buildLinkChipElement(targetNote.id, title);

  ed.appendChild(document.createTextNode(' '));
  ed.appendChild(chip);
  ed.appendChild(document.createTextNode(' '));
  focusBlockText(ed, true);
}




async function openLinkPicker() {
  var existingChips = document.querySelectorAll('#noteBlocks .note-link-chip');
  var alreadyLinkedIds = {};
  existingChips.forEach(function(ch) {
    if (ch.dataset.noteId) alreadyLinkedIds[ch.dataset.noteId] = true;
  });

  var all = await getAllNotes();
  var candidates = all.filter(function(n) {
    return !n.deleted && (!currentNote || n.id !== currentNote.id) && !alreadyLinkedIds[n.id];
  }).sort(function(a, b) { return b.updatedAt - a.updatedAt; });

  var list = document.getElementById('linkPickerList');
  var search = document.getElementById('linkSearchInput');
  search.value = '';

  function drawList(q) {
    list.innerHTML = '';
    var query = q.trim().toLowerCase();
    var filtered = candidates.filter(function(n) {
      var tagsStr = (n.tags || []).join(' ');
      return ((n.title || '') + ' ' + (n.body || '') + ' ' + tagsStr).toLowerCase().indexOf(query) !== -1;
    });

    if (filtered.length === 0) {
      list.innerHTML = '<div style="color:var(--muted); font-size:13px; padding:8px;">Нет доступных заметок для связи</div>';
      return;
    }

    var LIMIT = 25;
    var slice = filtered.slice(0, LIMIT);

    slice.forEach(function(item) {
      var row = document.createElement('div');
      row.className = 'link-picker-row';

      var t = document.createElement('div');
      t.className = 'link-picker-title';
      t.textContent = item.title || 'Без заголовка';
      row.appendChild(t);

      var cleanBody = (item.body || '').replace(/^##\s+/gm, '').replace(/^\[[ xX]\]\s+/gm, '').replace(/^-\s+/gm, '').replace(/\n+/g, ' ').trim();
      var subText = cleanBody || (item.tags || []).join(' ');
      if (subText) {
        var sub = document.createElement('div');
        sub.className = 'link-picker-sub';
        sub.textContent = subText;
        row.appendChild(sub);
      }

      row.onclick = function() {
        document.getElementById('linkPickerModal').classList.remove('open');
        insertLinkChipAtCursor(item);
      };
      list.appendChild(row);
    });

    if (filtered.length > LIMIT) {
      var hint = document.createElement('div');
      hint.style.color = 'var(--muted)';
      hint.style.fontSize = '12px';
      hint.style.textAlign = 'center';
      hint.style.padding = '6px 0';
      hint.textContent = 'Показаны ' + LIMIT + ' из ' + filtered.length + '. Уточните запрос в поиске';
      list.appendChild(hint);
    }
  }


  search.oninput = function(e) { drawList(e.target.value); };
  drawList('');
  document.getElementById('linkPickerModal').classList.add('open');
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
  modal.style.backgroundColor = resolveCardColor(currentNote.color);
  document.getElementById('noteTitle').value = currentNote.title;
  var edDate = document.getElementById('editorDate');
  if (edDate) {
    edDate.textContent = note ? 'Изм.: ' + formatEditDate(currentNote.updatedAt) : 'Новая заметка';
  }
  document.getElementById('noteTags').value = currentNote.tags.join(' ');
    var allNotes = await getAllNotes();
  notesTitleMap = {};
  allNotes.forEach(function(n) {
    if (!n.deleted) notesTitleMap[n.id] = n.title || 'Без заголовка';
  });

  renderEditorBlocks(currentNote.body);
  await renderBacklinks(currentNote.id);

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
    dot.style.backgroundColor = resolveCardColor(c);
    dot.onclick = function() {
      currentNote.color = c;
      document.getElementById('editorModal').style.backgroundColor = resolveCardColor(c);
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

  if (!currentNote.images || currentNote.images.length === 0) {
    box.classList.remove('has-images');
    return;
  }

  box.classList.add('has-images');

  // Загружаем все прикреплённые фото по порядку
  var loaded = [];
  for (var i = 0; i < currentNote.images.length; i++) {
    var hash = currentNote.images[i];
    var imgData = await getLocalImage(hash);
    if (imgData) loaded.push({ hash: hash, dataUrl: imgData.dataUrl });
  }

  if (loaded.length === 0) {
    box.classList.remove('has-images');
    return;
  }

  // 1. Первое фото — широкая Hero-обложка
  var first = loaded[0];
  var heroWrap = document.createElement('div');
  heroWrap.className = 'hero-img-wrap';

  var heroImg = document.createElement('img');
  heroImg.src = first.dataUrl;
  heroImg.onclick = function() { openLightbox(first.dataUrl); };

  var heroDel = document.createElement('button');
  heroDel.type = 'button';
  heroDel.className = 'del-img';
  heroDel.textContent = '×';
  heroDel.title = 'Удалить фото';
  heroDel.onclick = function(e) {
    e.stopPropagation();
    currentNote.images = currentNote.images.filter(function(h) { return h !== first.hash; });
    renderEditorImages();
  };

  heroWrap.appendChild(heroImg);
  heroWrap.appendChild(heroDel);
  box.appendChild(heroWrap);

  // 2. Остальные фото (если их больше одного) — аккуратный ряд миниатюр снизу
  if (loaded.length > 1) {
    var subRow = document.createElement('div');
    subRow.className = 'sub-imgs-row';

    for (var j = 1; j < loaded.length; j++) {
      (function(item) {
        var wrap = document.createElement('div');
        wrap.className = 'preview-item';

        var img = document.createElement('img');
        img.src = item.dataUrl;
        img.onclick = function() { openLightbox(item.dataUrl); };

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'del-img';
        btn.textContent = '×';
        btn.onclick = function(e) {
          e.stopPropagation();
          currentNote.images = currentNote.images.filter(function(h) { return h !== item.hash; });
          renderEditorImages();
        };

        wrap.appendChild(img);
        wrap.appendChild(btn);
        subRow.appendChild(wrap);
      })(loaded[j]);
    }
    box.appendChild(subRow);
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
