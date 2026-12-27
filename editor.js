var currentNote = null;

var isEditorReadMode = false;

var ICON_EDIT_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>';
var ICON_DONE_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

function renderReadonlyTags(tags) {
  var box = document.getElementById('readonlyTagsBox');
  if (!box) return;
  box.innerHTML = '';
  (tags || []).forEach(function(t) {
    var span = document.createElement('span');
    span.className = 'readonly-tag-pill';
    span.textContent = t;
    box.appendChild(span);
  });
}


var allKnownTags = [];
var isTagCloudExpanded = false;

function renderTagSuggestions() {
  var box = document.getElementById('tagSuggestionsBox');
  var input = document.getElementById('noteTags');
  if (!box || !input) return;
  box.innerHTML = '';

  if (isEditorReadMode || (currentNote && currentNote.deleted)) {
    box.classList.remove('expanded');
    return;
  }

  var rawVal = input.value;
  var existingTags = parseTags(rawVal);

  // Определяем последнее недописанное слово (после последнего пробела или запятой)
  var parts = rawVal.split(/[\s,]+/);
  var currentWord = (parts[parts.length - 1] || '').replace(/^#+/, '').toLowerCase();

  var candidates = allKnownTags.filter(function(tag) {
    // Исключаем теги, которые уже целиком введены в заметку
    if (existingTags.indexOf(tag) !== -1 && tag.slice(1) !== currentWord) return false;
    if (!currentWord) return true;
    return tag.slice(1).indexOf(currentWord) !== -1;
  });

  if (candidates.length === 0) {
    box.classList.remove('expanded');
    return;
  }

  // В развёрнутом облаке сортируем по алфавиту, в компактной ленте — по популярности
  var listToRender = isTagCloudExpanded
    ? candidates.slice().sort()
    : candidates.slice(0, 10);

  box.classList.toggle('expanded', isTagCloudExpanded);

  listToRender.forEach(function(tag) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-suggest-chip';
    btn.textContent = tag;
    // onmousedown с preventDefault, чтобы поле #noteTags не теряло фокус при тапе на телефоне
    btn.onmousedown = function(e) {
      e.preventDefault();
      var prefix = rawVal.replace(/[^\s,]*$/, '');
      if (prefix && !/[\s,]$/.test(prefix)) prefix += ' ';
      input.value = prefix + tag + ' ';
      renderTagSuggestions();
      input.focus();
    };
    box.appendChild(btn);
  });

  // Если тегов больше 10 — добавляем кнопку разворота/сворачивания облака
  if (candidates.length > 10) {
    var toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'tag-suggest-chip tag-suggest-more';
    toggleBtn.textContent = isTagCloudExpanded
      ? 'Свернуть'
      : '+' + (candidates.length - 10) + ' ещё';
    toggleBtn.onmousedown = function(e) {
      e.preventDefault();
      isTagCloudExpanded = !isTagCloudExpanded;
      renderTagSuggestions();
      input.focus();
    };
    box.appendChild(toggleBtn);
  }
}



function linkifyEditorBlocks(enableLinks) {
  var editables = document.querySelectorAll('#noteBlocks .block-text');

  editables.forEach(function(ed) {
    if (!enableLinks) {
      if (ed.dataset.rawText !== undefined) {
        ed.textContent = ed.dataset.rawText;
        delete ed.dataset.rawText;
      } else {
        ed.textContent = ed.textContent;
      }
      return;
    }

    var raw = ed.textContent;
    ed.dataset.rawText = raw;
    renderRichInline(ed, raw, true);

    // В режиме чтения заменяем инлайн-метки @ДД.ММ на аккуратный бейдж с датой
    if (typeof extractInlineDueDate === 'function' && typeof formatDueDateBadge === 'function') {
      var inlineMatch = raw.match(/(?:^|\s)(@\d{1,2}\.\d{1,2}(?:\.\d{2,4})?)(?=\s|$|[.,!?;:])/);
      if (inlineMatch) {
        var rowEl = ed.closest('.block-row');
        var isRowDone = !!(rowEl && rowEl.classList.contains('done'));
        var isoDate = extractInlineDueDate(raw, '');
        var dInfo = isoDate ? formatDueDateBadge(isoDate, isRowDone) : null;
        if (dInfo) {
          var badgeHtml = ' <span class="card-due-badge due-' + dInfo.state + '" style="margin-left:6px;">' + dInfo.svg + '<span>' + dInfo.text + '</span></span>';
          ed.innerHTML = ed.innerHTML.replace(inlineMatch[1], badgeHtml);
        }
      }
    }
  });
}







function applyEditorMode(readMode) {
  isEditorReadMode = !!readMode;
  var modal = document.getElementById('editorModal');
  var titleInput = document.getElementById('noteTitle');
  var blocksBox = document.getElementById('noteBlocks');
  var toggleBtn = document.getElementById('toggleEditModeBtn');

  if (isEditorReadMode) {
    modal.classList.add('read-mode');
    titleInput.readOnly = true;
    blocksBox.contentEditable = 'false';

    var picker = document.getElementById('colorPicker');
    if (picker) picker.classList.remove('open');

    var imgPicker = document.getElementById('imageSourcePicker');
    if (imgPicker) imgPicker.classList.remove('open');

    // Сбрасываем разворот комментариев, чтобы при входе в режим чтения они всегда были свёрнуты
    document.querySelectorAll('#noteBlocks .block-row[data-type="comment"]').forEach(function(r) {
      r.classList.remove('expanded');
      var ar = r.querySelector('.comment-arrow');
      if (ar) ar.textContent = '▸';
    });

    linkifyEditorBlocks(true);
    renderReadonlyTags(parseTags(document.getElementById('noteTags').value));


    
    if (toggleBtn) {
      toggleBtn.innerHTML = ICON_EDIT_SVG;
      toggleBtn.title = 'Редактировать';
    }
  } else {
    modal.classList.remove('read-mode');
    titleInput.readOnly = false;
    linkifyEditorBlocks(false);
    blocksBox.contentEditable = 'true';
    if (toggleBtn) {
      toggleBtn.innerHTML = ICON_DONE_SVG;
      toggleBtn.title = 'Режим чтения';
    }
  }
   autoResizeNoteTitle();
}


function applyPinButtonState() {
  var btn = document.getElementById('pinNoteBtn');
  if (!btn || !currentNote) return;
  btn.classList.toggle('pinned', !!currentNote.pinned);

  var statusBadgeEl = document.getElementById('editorArchiveBadge');
  if (statusBadgeEl && !currentNote.deleted && !currentNote.archived) {
    statusBadgeEl.classList.remove('badge-trash', 'badge-important');
    if (currentNote.pinned) {
      statusBadgeEl.textContent = 'ВАЖНОЕ';
      statusBadgeEl.classList.add('badge-important');
      statusBadgeEl.style.display = 'inline-flex';
    } else {
      statusBadgeEl.style.display = 'none';
    }
  }
}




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


function formatShortCommentDate(ts) {
  var d = new Date(ts || Date.now());
  var dd = String(d.getDate()).padStart(2, '0');
  var mm = String(d.getMonth() + 1).padStart(2, '0');
  var yy = String(d.getFullYear()).slice(-2);
  return dd + '.' + mm + '.' + yy;
}


function createBlockRow(type, text, done, metaDate) {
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
  } else if (type === 'comment') {
    var cDate = metaDate || formatShortCommentDate();
    row.dataset.commentDate = cDate;
    row.dataset.origCommentText = text || '';

    var toggleHeader = document.createElement('div');
    toggleHeader.className = 'comment-toggle-header';
    toggleHeader.contentEditable = 'false';
    toggleHeader.innerHTML = '<span class="comment-arrow">▸</span> <span>Комментарий ' + cDate + '</span>';
    toggleHeader.onclick = function(e) {
      if (!isEditorReadMode) return;
      e.stopPropagation();
      var isOpen = row.classList.toggle('expanded');
      var arrow = toggleHeader.querySelector('.comment-arrow');
      if (arrow) arrow.textContent = isOpen ? '▾' : '▸';
    };
    row.appendChild(toggleHeader);
  }

  var editable = document.createElement('div');
  editable.className = 'block-text';
  editable.textContent = text || '';

  if (type === 'subh') editable.dataset.placeholder = 'Подзаголовок';
  else if (type === 'check') editable.dataset.placeholder = 'Пункт списка';
  else if (type === 'bullet') editable.dataset.placeholder = 'Элемент списка';
  else if (type === 'quote') editable.dataset.placeholder = 'Цитата или выноска...';
  else if (type === 'comment') editable.dataset.placeholder = 'Текст комментария...';
  else editable.dataset.placeholder = 'Текст заметки...';

  row.appendChild(editable);
  return row;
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

    var rawVal = ed
      ? (ed.dataset.rawText !== undefined ? ed.dataset.rawText : ed.textContent)
      : '';
    var text = rawVal.replace(/\n/g, ' ');

    if (type === 'subh') lines.push('## ' + text);
    else if (type === 'quote') lines.push('> ' + text);
    else if (type === 'comment') {
      var cDate = row.dataset.commentDate || formatShortCommentDate();
      if (row.dataset.origCommentText !== undefined && text !== row.dataset.origCommentText) {
        cDate = formatShortCommentDate();
      }
      lines.push('// ' + cDate + ' | ' + text);
    } else if (type === 'check') {
      var cb = row.querySelector('input[type="checkbox"]');
      lines.push((cb && cb.checked ? '[x] ' : '[ ] ') + text);
    } else if (type === 'bullet') lines.push('- ' + text);
    else lines.push(text);
  });
  return lines.join('\n').trim();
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
    else if (line.indexOf('> ') === 0) row = createBlockRow('quote', line.slice(2), false);
    else if (line.indexOf('// ') === 0) {
      var rest = line.slice(3);
      var sepIdx = rest.indexOf(' | ');
      if (sepIdx !== -1) {
        row = createBlockRow('comment', rest.slice(sepIdx + 3), false, rest.slice(0, sepIdx).trim());
      } else {
        row = createBlockRow('comment', rest, false, formatShortCommentDate());
      }
    } else if (line.indexOf('[ ] ') === 0) row = createBlockRow('check', line.slice(4), false);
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
    if (!ed) return;

    if (e.key === 'Enter' && !e.shiftKey) {
      var sel = window.getSelection();
      if (!sel || !sel.rangeCount || !sel.isCollapsed) return;

      var range = sel.getRangeAt(0);
      if (!ed.contains(range.startContainer)) return;

      e.preventDefault();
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
      if (!selBs || !selBs.rangeCount || !selBs.isCollapsed) return;

      var rBs = selBs.getRangeAt(0);
      if (!ed.contains(rBs.startContainer)) return;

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
          if (!prevEd) return;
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
    updateEditorMetaBar();
  };


  container.onpaste = function(e) {
    e.preventDefault();
    var text = (e.clipboardData || window.clipboardData).getData('text/plain');
    if (!text) return;

    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    var range = sel.getRangeAt(0);

    var row = getCurrentBlockRow();
    if (!row) {
      row = container.lastElementChild || createBlockRow('text', '', false);
      if (!row.parentNode) container.appendChild(row);
    }
    var ed = row.querySelector('.block-text');
    var currentType = row.dataset.type || 'text';

    // Вспомогательная функция вставки текста в текущую позицию курсора
    function insertInlineText(targetEd, str) {
      targetEd.focus();
      if (document.queryCommandSupported && document.queryCommandSupported('insertText')) {
        document.execCommand('insertText', false, str);
      } else {
        var r = sel.getRangeAt(0);
        r.deleteContents();
        var tn = document.createTextNode(str);
        r.insertNode(tn);
        r.setStartAfter(tn);
        r.collapse(true);
        sel.removeAllRanges();
        sel.addRange(r);
      }
    }

    // Разбиваем вставляемый текст по переносам строк (сохраняя пустые строки-отступы между абзацами)
    var lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

    // Если в тексте всего одна строка — вставляем как обычный фрагмент в курсор
    if (lines.length === 1) {
      insertInlineText(ed, lines[0]);
      updateEditorMetaBar();
      return;
    }

    // Если строк несколько — делим текущий блок по курсору на «до» и «после»
    range.deleteContents();
    var preRange = range.cloneRange();
    preRange.selectNodeContents(ed);
    preRange.setEnd(range.startContainer, range.startOffset);
    var beforeText = preRange.toString();

    var postRange = range.cloneRange();
    postRange.selectNodeContents(ed);
    postRange.setStart(range.endContainer, range.endOffset);
    var afterText = postRange.toString();

    // Первая вставляемая строка дописывается в текущий блок
    ed.textContent = beforeText + lines[0];

    // Хелпер создания нового блока с распознаванием базовой разметки при вставке
    function buildPastedBlock(lineStr, isLast) {
      var suffix = isLast ? afterText : '';
      var full = lineStr + suffix;
      if (full.indexOf('## ') === 0) return createBlockRow('subh', full.slice(3), false);
      if (full.indexOf('> ') === 0) return createBlockRow('quote', full.slice(2), false);
      if (full.indexOf('[ ] ') === 0) return createBlockRow('check', full.slice(4), false);
      if (full.indexOf('[x] ') === 0 || full.indexOf('[X] ') === 0) return createBlockRow('check', full.slice(4), true);
      if (full.indexOf('- ') === 0 || full.indexOf('• ') === 0) return createBlockRow('bullet', full.slice(2), false);
      var inheritType = (currentType === 'bullet' || currentType === 'check') ? currentType : 'text';
      return createBlockRow(inheritType, full, false);
    }

    var insertAfterNode = row;
    var lastNewEd = ed;
    var lastInsertedLen = lines[lines.length - 1].length;

    for (var i = 1; i < lines.length; i++) {
      var isLast = (i === lines.length - 1);
      var newRow = buildPastedBlock(lines[i], isLast);
      container.insertBefore(newRow, insertAfterNode.nextSibling);
      insertAfterNode = newRow;
      lastNewEd = newRow.querySelector('.block-text');
    }

    // Ставим курсор в конец вставленного фрагмента
    lastNewEd.focus();
    if (lastNewEd.firstChild) {
      var endRange = document.createRange();
      var pos = Math.min(lastInsertedLen, lastNewEd.firstChild.length);
      endRange.setStart(lastNewEd.firstChild, pos);
      endRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(endRange);
    }

    updateEditorMetaBar();
  };



  
}










function getSelectedBlockRows() {
  var container = document.getElementById('noteBlocks');
  if (!container) return [];
  var sel = window.getSelection();
  if (!sel || !sel.rangeCount) {
    var single = getCurrentBlockRow() || container.lastElementChild;
    return single ? [single] : [];
  }

  var range = sel.getRangeAt(0);
  if (range.collapsed) {
    var cur = getCurrentBlockRow() || container.lastElementChild;
    return cur ? [cur] : [];
  }

  var rows = Array.from(container.querySelectorAll('.block-row'));
  var matched = rows.filter(function(row) {
    try {
      return range.intersectsNode(row);
    } catch (e) {
      return false;
    }
  });

  if (matched.length === 0) {
    var fallback = getCurrentBlockRow() || container.lastElementChild;
    return fallback ? [fallback] : [];
  }
  return matched;
}

function setActiveBlockType(newType) {
  var container = document.getElementById('noteBlocks');
  if (!container) return;

  var rows = getSelectedBlockRows();
  if (rows.length === 0) {
    var fresh = createBlockRow(newType, '', false);
    container.appendChild(fresh);
    focusBlockText(fresh.querySelector('.block-text'), false);
    return;
  }

  // Если ВСЕ выделенные строки уже имеют этот тип — возвращаем их в обычный текст, иначе переводим все в newType
  var allAlreadyTarget = rows.every(function(r) {
    return (r.dataset.type || 'text') === newType;
  });
  var finalType = allAlreadyTarget ? 'text' : newType;

  var newRows = [];
  rows.forEach(function(target) {
    var ed = target.querySelector('.block-text');
    var currentText = ed ? ed.textContent : '';
    var wasChecked = (target.dataset.type === 'check' && target.classList.contains('done'));
    var replacement = createBlockRow(finalType, currentText, finalType === 'check' ? wasChecked : false);
    container.replaceChild(replacement, target);
    newRows.push(replacement);
  });

  if (newRows.length === 1) {
    focusBlockText(newRows[0].querySelector('.block-text'), true);
  } else if (newRows.length > 1) {
    var firstEd = newRows[0].querySelector('.block-text');
    var lastEd = newRows[newRows.length - 1].querySelector('.block-text');
    if (firstEd && lastEd) {
      firstEd.focus();
      var sel = window.getSelection();
      var multiRange = document.createRange();
      multiRange.setStart(firstEd, 0);
      multiRange.setEnd(lastEd, lastEd.childNodes.length);
      sel.removeAllRanges();
      sel.addRange(multiRange);
    }
  }

  if (typeof updateFormatBarState === 'function') updateFormatBarState();
  if (typeof updateEditorMetaBar === 'function') updateEditorMetaBar();
}



function toggleInlineMarker(marker) {
  var sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;

  var range = sel.getRangeAt(0);
  var node = range.commonAncestorContainer;
  if (node && node.nodeType === 3) node = node.parentNode;

  var ed = node && node.closest ? node.closest('.block-text') : null;
  if (!ed) return;

  var mLen = marker.length;
  var selectedText = range.toString();

  // Вычисляем точные смещения выделения в символах внутри .block-text
  var preRange = range.cloneRange();
  preRange.selectNodeContents(ed);
  preRange.setEnd(range.startContainer, range.startOffset);
  var start = preRange.toString().length;
  var end = start + selectedText.length;

  var fullText = ed.textContent;
  var newText = fullText;
  var newStart = start;
  var newEnd = end;

  if (selectedText.length > 0) {
    // 1. Если сам выделенный текст уже обрамлён маркером — снимаем его
    if (
      selectedText.length > mLen * 2 &&
      selectedText.indexOf(marker) === 0 &&
      selectedText.slice(-mLen) === marker
    ) {
      var unwrapped = selectedText.slice(mLen, -mLen);
      newText = fullText.slice(0, start) + unwrapped + fullText.slice(end);
      newEnd = start + unwrapped.length;
    }
    // 2. Если маркеры стоят прямо снаружи выделения — тоже снимаем их
    else if (
      start >= mLen &&
      fullText.slice(start - mLen, start) === marker &&
      fullText.slice(end, end + mLen) === marker
    ) {
      newText = fullText.slice(0, start - mLen) + selectedText + fullText.slice(end + mLen);
      newStart = start - mLen;
      newEnd = newStart + selectedText.length;
    }
    // 3. Оборачиваем выделенный фрагмент в маркеры
    else {
      newText = fullText.slice(0, start) + marker + selectedText + marker + fullText.slice(end);
      newStart = start + mLen;
      newEnd = newStart + selectedText.length;
    }
  } else {
    // Ничего не выделено — вставляем парный маркер и ставим курсор внутрь
    newText = fullText.slice(0, start) + marker + marker + fullText.slice(start);
    newStart = start + mLen;
    newEnd = newStart;
  }

  ed.textContent = newText;
  ed.focus();

  if (ed.firstChild) {
    var r = document.createRange();
    r.setStart(ed.firstChild, newStart);
    r.setEnd(ed.firstChild, newEnd);
    sel.removeAllRanges();
    sel.addRange(r);
  }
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




var ICON_CLIP_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>';

var ICON_BOOKMARK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>';

function renderOutlinks() {
  var box = document.getElementById('outlinksBox');
  if (!box) return;
  box.innerHTML = '';

  if (!currentNote || !Array.isArray(currentNote.links) || currentNote.links.length === 0) {
    box.style.display = 'none';
    return;
  }

  // Оставляем только ссылки на реально существующие и не удалённые заметки
  var validLinks = currentNote.links.filter(function(targetId) {
    return Object.prototype.hasOwnProperty.call(notesTitleMap, targetId);
  });

  if (validLinks.length !== currentNote.links.length) {
    currentNote.links = validLinks;
  }

  if (validLinks.length === 0) {
    box.style.display = 'none';
    return;
  }

  box.style.display = 'flex';
  validLinks.forEach(function(targetId) {
    var chip = document.createElement('span');
    chip.className = 'link-chip';

    var textSpan = document.createElement('span');
    textSpan.textContent = '↗ ' + notesTitleMap[targetId];
    textSpan.onclick = async function() {
      var all = await getAllNotes();
      var target = all.find(function(n) { return n.id === targetId && !n.deleted; });
      if (target) openEditor(target);
    };
    chip.appendChild(textSpan);

    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'link-chip-del';
    delBtn.textContent = '✕';
    delBtn.title = 'Убрать связь';
    delBtn.onclick = function(e) {
      e.stopPropagation();
      currentNote.links = currentNote.links.filter(function(id) { return id !== targetId; });
      renderOutlinks();
    };


    chip.appendChild(delBtn);

    box.appendChild(chip);
  });
}





async function renderBacklinks(noteId) {
  var box = document.getElementById('backlinksBox');
  if (!box) return;
  box.innerHTML = '';
  box.classList.remove('has-links');

  var all = await getAllNotes();
  var incoming = all.filter(function(n) {
    if (n.deleted || n.id === noteId) return false;
    var inArray = (n.links || []).indexOf(noteId) !== -1;
    var inLegacyBody = (n.body || '').indexOf('[[' + noteId + '|') !== -1;
    return inArray || inLegacyBody;
  });

  if (incoming.length === 0) return;

  box.classList.add('has-links');

  var iconBadge = document.createElement('span');
  iconBadge.className = 'link-meta-badge';
  iconBadge.title = 'Упоминается в заметках';
  iconBadge.innerHTML = ICON_BOOKMARK_SVG;
  box.appendChild(iconBadge);

  var countBadge = document.createElement('span');
  countBadge.className = 'link-count-badge';
  countBadge.title = 'Количество упоминаний';
  countBadge.textContent = incoming.length;
  box.appendChild(countBadge);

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




async function openLinkPicker() {
  var alreadyLinkedIds = {};
  (currentNote.links || []).forEach(function(id) { alreadyLinkedIds[id] = true; });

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
    filtered.slice(0, LIMIT).forEach(function(item) {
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
        notesTitleMap[item.id] = item.title || 'Без заголовка';
        if (!currentNote.links) currentNote.links = [];
        if (currentNote.links.indexOf(item.id) === -1) {
          currentNote.links.push(item.id);
        }
        renderOutlinks();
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


function updateEditorMetaBar() {
  var edDate = document.getElementById('editorDate');
  if (!edDate || !currentNote) return;

  var parts = [];
  if (currentNote.updatedAt) {
    var d = new Date(currentNote.updatedAt);
    var timeStr = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    parts.push('Изм. ' + formatEditDate(currentNote.updatedAt) + ' в ' + timeStr);
  } else {
    parts.push('Новая заметка');
  }

  var imgCount = (currentNote.images || []).length;
  if (imgCount > 0) {
    parts.push('Фото: ' + imgCount);
  }

  var rawBody = typeof serializeEditorBlocks === 'function' ? serializeEditorBlocks() : (currentNote.body || '');
  var cleanWords = rawBody
    .replace(/^(\/\/\s*\d{2}\.\d{2}\.\d{2}\s*\|\s*|##\s*|>\s*|-\s*|\[[ xX]\]\s*)/gm, '')
    .trim();
  if (cleanWords) {
    var wordsCount = cleanWords.split(/\s+/).filter(Boolean).length;
    parts.push('Слов: ' + wordsCount);
    parts.push('Знаков: ' + cleanWords.length);
  }


  edDate.textContent = parts.join('  •  ');


  var createdStr = 'Исх. ' + formatFullDateDDMMYYYY(getNoteCreatedTimestamp(currentNote));
  var countEl = document.getElementById('countText');
  if (countEl) countEl.textContent = createdStr;

  var edCreatedEl = document.getElementById('editorCreatedText');
  if (edCreatedEl) edCreatedEl.textContent = createdStr;

    // Кнопка очистки выполненных задач в редакторе
  var metaBarEl = document.getElementById('editorMetaBar');
  if (metaBarEl) {
    var clearDoneBtn = document.getElementById('clearDoneTasksBtn');
    var doneCount = document.querySelectorAll('#noteBlocks .block-row[data-type="check"].done').length;

    if (doneCount > 0 && !isEditorReadMode) {
      if (!clearDoneBtn) {
        clearDoneBtn = document.createElement('button');
        clearDoneBtn.type = 'button';
        clearDoneBtn.id = 'clearDoneTasksBtn';
        clearDoneBtn.className = 'fmt-btn';
        clearDoneBtn.style.cssText = 'border-radius:999px; padding:3px 10px; font-size:12px; margin-left:8px;';
        clearDoneBtn.onclick = clearCompletedTasksInEditor;
        metaBarEl.appendChild(clearDoneBtn);
      }
      clearDoneBtn.textContent = 'Удалить выполненные (' + doneCount + ')';
      clearDoneBtn.style.display = '';
    } else if (clearDoneBtn) {
      clearDoneBtn.style.display = 'none';
    }
  }

}

function autoResizeNoteTitle() {
  var titleEl = document.getElementById('noteTitle');
  if (!titleEl) return;
  titleEl.style.height = 'auto';
  if (titleEl.scrollHeight > 0) {
    titleEl.style.height = titleEl.scrollHeight + 'px';
  }
  requestAnimationFrame(function() {
    titleEl.style.height = 'auto';
    if (titleEl.scrollHeight > 0) {
      titleEl.style.height = titleEl.scrollHeight + 'px';
    }
  });
}



async function openEditor(note) {
  if (currentNote && (!note || note.id !== currentNote.id)) {
    await saveCurrentNoteSilently();
  }
  var isExisting = !!note;

  currentNote = note ? {
    id: note.id,
    title: note.title || '',
    body: note.body || '',
    tags: (note.tags || []).slice(),
    links: (note.links || []).slice(),
    color: note.color || '#ffffff',
    images: (note.images || []).slice(),
    attachments: Array.isArray(note.attachments) ? JSON.parse(JSON.stringify(note.attachments)) : [],
        pinned: !!note.pinned,
    archived: !!note.archived,
    shared: !!note.shared,
    assignee: note.assignee || '',
    owner: note.owner || '',
    dueDate: note.dueDate || '',
    createdAt: getNoteCreatedTimestamp(note),

    updatedAt: note.updatedAt,
    deleted: !!note.deleted
  } : {
    id: 'note_' + Date.now(),
    title: '',
    body: '',
    tags: activeTagFilter ? [activeTagFilter] : [],
    links: [],
    color: '#ffffff',
    images: [],
    attachments: [],
    pinned: (currentScreen === 'important'),
    archived: false,
      shared: false,
    assignee: '',
    owner: '',
    dueDate: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    deleted: false
  };




  var modal = document.getElementById('editorModal');
  var isCustomColor = !!(currentNote.color && currentNote.color.toLowerCase() !== '#ffffff');
  if (isCustomColor) {
    modal.style.backgroundColor = resolveCardColor(currentNote.color);
    modal.classList.toggle('eink-pastel', isPastelDarkCard(currentNote.color));
  } else {
    modal.style.backgroundColor = '';
    modal.classList.remove('eink-pastel');
  }


  document.getElementById('noteTitle').value = currentNote.title;

    autoResizeNoteTitle();



  document.getElementById('noteTags').value = currentNote.tags.join(' ');

  var allNotes = await getAllNotes();
  notesTitleMap = {};
  var tagFreq = {};
  allNotes.forEach(function(n) {
    if (!n.deleted) {
      notesTitleMap[n.id] = n.title || 'Без заголовка';
      (n.tags || []).forEach(function(t) {
        tagFreq[t] = (tagFreq[t] || 0) + 1;
      });
    }
  });
  allKnownTags = Object.keys(tagFreq).sort(function(a, b) {
    return tagFreq[b] - tagFreq[a];
  });

  var legacyRegex = /\[\[(note_[a-zA-Z0-9_]+)\|[^\]]+\]\]/g;
  var m;
  while ((m = legacyRegex.exec(currentNote.body)) !== null) {
    if (currentNote.links.indexOf(m[1]) === -1) {
      currentNote.links.push(m[1]);
    }
  }
  currentNote.body = currentNote.body.replace(legacyRegex, '').trim();

  renderEditorBlocks(currentNote.body);
  renderOutlinks();
  await renderBacklinks(currentNote.id);
  renderColorPicker();
  renderEditorAttachments();
  await renderEditorImages();

  updateEditorMetaBar();


  applyEditorMode(isExisting);
  applyPinButtonState();

  var isTrashed = !!currentNote.deleted;
  var isArchived = !!currentNote.archived && !isTrashed;

  var statusBadgeEl = document.getElementById('editorArchiveBadge');
  if (statusBadgeEl) {
    statusBadgeEl.classList.remove('badge-trash', 'badge-important');
    if (isTrashed) {
      statusBadgeEl.textContent = 'КОРЗИНА';
      statusBadgeEl.classList.add('badge-trash');
      statusBadgeEl.style.display = 'inline-flex';
    } else if (isArchived) {
      statusBadgeEl.textContent = 'АРХИВ';
      statusBadgeEl.style.display = 'inline-flex';
    } else if (currentNote.pinned) {
      statusBadgeEl.textContent = 'ВАЖНОЕ';
      statusBadgeEl.classList.add('badge-important');
      statusBadgeEl.style.display = 'inline-flex';
    } else {
      statusBadgeEl.style.display = 'none';
    }
  }


  
  document.getElementById('pinNoteBtn').style.display = (isTrashed || isArchived) ? 'none' : '';
  document.getElementById('shareNoteBtn').style.display = isTrashed ? 'none' : '';
  document.getElementById('copyNoteBtn').style.display = isTrashed ? 'none' : '';
  document.getElementById('toggleEditModeBtn').style.display = isTrashed ? 'none' : '';
  document.getElementById('addImageBtn').style.display = isTrashed ? 'none' : '';
  document.getElementById('colorPaletteBtn').style.display = isTrashed ? 'none' : '';
  document.getElementById('archiveNoteBtn').style.display = (!isTrashed && !isArchived) ? '' : 'none';
  document.getElementById('unarchiveNoteBtn').style.display = isArchived ? '' : 'none';
  document.getElementById('deleteNoteBtn').style.display = isTrashed ? 'none' : '';
  document.getElementById('restoreNoteBtn').style.display = isTrashed ? '' : 'none';
  document.getElementById('purgeNoteBtn').style.display = isTrashed ? '' : 'none';

  var picker = document.getElementById('colorPicker');
  if (picker) picker.classList.remove('open');

  var imgPicker = document.getElementById('imageSourcePicker');
  if (imgPicker) imgPicker.classList.remove('open');

  isTagCloudExpanded = false;
  renderTagSuggestions();

  modal.classList.add('open');
autoResizeNoteTitle();
  
  if (typeof highlightActiveCard === 'function') highlightActiveCard();

  if (!isExisting) {
    document.getElementById('noteTitle').focus();
  }

if (typeof renderTeamBadgeInEditor === 'function') renderTeamBadgeInEditor();
  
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
      var modal = document.getElementById('editorModal');
      var isCustom = !!(c && c.toLowerCase() !== '#ffffff');
      if (isCustom) {
        modal.style.backgroundColor = resolveCardColor(c);
        modal.classList.toggle('eink-pastel', isPastelDarkCard(c));
      } else {
        modal.style.backgroundColor = '';
        modal.classList.remove('eink-pastel');
      }
      renderColorPicker();
    };
    container.appendChild(dot);
  });
}


function openLightbox(dataUrl) {
  document.getElementById('lightboxImg').src = dataUrl;
  document.getElementById('lightboxModal').classList.add('open');
}


var ICON_PDF_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>';

function formatBytesShort(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' КБ';
  return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
}



var activePdfBlobUrl = null;







var pdfJsLoadingPromise = null;

function ensurePdfJsLoaded() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (pdfJsLoadingPromise) return pdfJsLoadingPromise;

  pdfJsLoadingPromise = new Promise(function(resolve, reject) {
    var script = document.createElement('script');
    var pdfCdnBase = ['https', '://', 'cdnjs.', 'cloudflare.', 'com/ajax/libs/pdf.js/3.11.174/'].join('');
    script.src = pdfCdnBase + 'pdf.min.js';
    script.onload = function() {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = pdfCdnBase + 'pdf.worker.min.js';
        resolve(window.pdfjsLib);
      } else {
        reject(new Error('PDF.js init failed'));
      }
    };
    script.onerror = function() {
      pdfJsLoadingPromise = null;
      reject(new Error('Не удалось загрузить модуль просмотра PDF'));
    };
    document.head.appendChild(script);
  });
  return pdfJsLoadingPromise;
}


function closePdfViewer() {
  var modal = document.getElementById('pdfViewerModal');
  var pagesBox = document.getElementById('pdfViewerPages');
  if (pagesBox) pagesBox.innerHTML = '';
  if (modal) modal.style.display = 'none';
  if (activePdfBlobUrl) {
    URL.revokeObjectURL(activePdfBlobUrl);
    activePdfBlobUrl = null;
  }
}

async function openPdfAttachment(att) {
  if (!att || !att.hash) return;
  var rec = await getLocalImage(att.hash);
  if (!rec && typeof ensureCloudImageLocal === 'function') {
    setStatus('Загрузка документа из облака...');
    rec = await ensureCloudImageLocal(att.hash);
    setStatus('Готово');
  }
  if (!rec || (!rec.base64 && !rec.dataUrl)) {
    alert('Не удалось загрузить файл');
    return;
  }

  var b64 = rec.base64 || rec.dataUrl.split(',')[1];
  var bin = atob(b64);
  var arr = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);

  var fileName = att.name || 'document.pdf';
  var lower = fileName.toLowerCase();
  var isWord = /\.(docx?|odt|rtf)$/i.test(lower) || (att.mimeType && (att.mimeType.indexOf('word') !== -1 || att.mimeType.indexOf('opendocument.text') !== -1));
  var isExcel = /\.(xlsx?|ods|csv)$/i.test(lower) || (att.mimeType && (att.mimeType.indexOf('excel') !== -1 || att.mimeType.indexOf('spreadsheet') !== -1));
  var isOfficeDoc = isWord || isExcel;

  var mime = 'application/pdf';
  if (lower.endsWith('.docx')) mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  else if (lower.endsWith('.doc')) mime = 'application/msword';
  else if (lower.endsWith('.xlsx')) mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  else if (lower.endsWith('.xls')) mime = 'application/vnd.ms-excel';
  else if (lower.endsWith('.odt')) mime = 'application/vnd.oasis.opendocument.text';
  else if (lower.endsWith('.ods')) mime = 'application/vnd.oasis.opendocument.spreadsheet';
  else if (att.mimeType) mime = att.mimeType;

  var blob = new Blob([arr], { type: mime });

  // Для Word, Excel и OpenDocument на телефонах открываем системное меню «Открыть в...», на ПК — сразу скачиваем
  if (isOfficeDoc) {
    if (navigator.share && navigator.canShare) {
      var docFile = new File([blob], fileName, { type: mime });
      if (navigator.canShare({ files: [docFile] })) {
        try {
          await navigator.share({ files: [docFile], title: fileName });
          return;
        } catch (e) {
          if (e && e.name === 'AbortError') return;
        }
      }
    }
    var docUrl = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = docUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(docUrl); }, 5000);
    return;
  }

  // Для PDF открываем встроенный просмотрщик страниц
  if (activePdfBlobUrl) URL.revokeObjectURL(activePdfBlobUrl);
  activePdfBlobUrl = URL.createObjectURL(blob);

  var modal = document.getElementById('pdfViewerModal');
  var titleEl = document.getElementById('pdfViewerTitle');
  var pagesBox = document.getElementById('pdfViewerPages');
  var dlBtn = document.getElementById('pdfViewerDownloadBtn');
  var shareBtn = document.getElementById('pdfViewerShareBtn');
  var closeBtn = document.getElementById('pdfViewerCloseBtn');

  if (!modal || !pagesBox) return;

  if (titleEl) titleEl.textContent = fileName;
  pagesBox.innerHTML = '<div style="color:#fff; padding:24px; font-size:14px;">Открытие документа...</div>';
  modal.style.display = 'flex';

  if (closeBtn) closeBtn.onclick = closePdfViewer;
  if (dlBtn) {
    dlBtn.onclick = function() {
      var a = document.createElement('a');
      a.href = activePdfBlobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };
  }

  var pdfFile = new File([blob], fileName, { type: 'application/pdf' });
  if (shareBtn && navigator.share && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
    shareBtn.style.display = '';
    shareBtn.onclick = async function() {
      try { await navigator.share({ files: [pdfFile], title: fileName }); } catch (e) {}
    };
  } else if (shareBtn) {
    shareBtn.style.display = 'none';
  }

  try {
    var pdfjs = await ensurePdfJsLoaded();
    var pdfDoc = await pdfjs.getDocument({ data: arr }).promise;
    pagesBox.innerHTML = '';

    var containerWidth = Math.min(window.innerWidth - 24, 860);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (var pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      var page = await pdfDoc.getPage(pageNum);
      var unscaledViewport = page.getViewport({ scale: 1 });
      var scale = (containerWidth / unscaledViewport.width) * dpr;
      var viewport = page.getViewport({ scale: scale });

      var canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = Math.round(viewport.width / dpr) + 'px';
      pagesBox.appendChild(canvas);

      var ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport: viewport }).promise;
    }
  } catch (err) {
    pagesBox.innerHTML = '<div style="color:#fff; padding:24px; text-align:center;">Не удалось отрисовать PDF внутри окна.<br>Нажмите «Поделиться» или «Скачать» вверху.</div>';
  }
}








function renderEditorAttachments() {
  var box = document.getElementById('editorAttachments');
  if (!box) {
    var titleEl = document.getElementById('noteTitle');
    if (!titleEl) return;
    box = document.createElement('div');
    box.id = 'editorAttachments';
    box.className = 'editor-attachments';
    var anchor = titleEl.closest('.editor-title-row') || titleEl;
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
  }
  box.innerHTML = '';

  var list = (currentNote && Array.isArray(currentNote.attachments)) ? currentNote.attachments : [];
  if (list.length === 0) {
    box.classList.remove('has-files');
    box.style.display = 'none';
    return;
  }

  box.classList.add('has-files');
  box.style.display = 'flex';
  list.forEach(function(att) {
    var chip = document.createElement('div');
    chip.className = 'pdf-attachment-chip';
    chip.title = 'Открыть ' + (att.name || 'PDF');

    var icon = document.createElement('span');
    icon.className = 'pdf-chip-icon';
    icon.innerHTML = ICON_PDF_SVG;
    chip.appendChild(icon);

    var nameEl = document.createElement('span');
    nameEl.className = 'pdf-chip-name';
    nameEl.textContent = att.name || 'Документ.pdf';
    chip.appendChild(nameEl);

    if (att.size) {
      var sizeEl = document.createElement('span');
      sizeEl.className = 'pdf-chip-size';
      sizeEl.textContent = formatBytesShort(att.size);
      chip.appendChild(sizeEl);
    }

    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'pdf-chip-del';
    delBtn.textContent = '×';
    delBtn.title = 'Удалить документ';
    delBtn.onclick = function(e) {
      e.stopPropagation();
      currentNote.attachments = currentNote.attachments.filter(function(item) { return item.hash !== att.hash; });
      currentNote._attachmentsDirty = true;
      renderEditorAttachments();
      updateEditorMetaBar();
    };
    chip.appendChild(delBtn);

    chip.onclick = function() {
      openPdfAttachment(att);
    };

    box.appendChild(chip);
  });
}



async function renderEditorImages() {
  var box = document.getElementById('editorImages');
  box.innerHTML = '';

  if (!currentNote.images || currentNote.images.length === 0) {
    box.classList.remove('has-images');
     updateEditorMetaBar();
    return;
  }

  box.classList.add('has-images');

  // Загружаем все прикреплённые фото по порядку
  var loaded = [];
  for (var i = 0; i < currentNote.images.length; i++) {
    var hash = currentNote.images[i];
    var imgData = await getLocalImage(hash);
    if (!imgData && typeof ensureCloudImageLocal === 'function') {
      setStatus('Загрузка фото из облака...');
      imgData = await ensureCloudImageLocal(hash);
      setStatus('Готово');
    }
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

  updateEditorMetaBar();
}


function dataUrlToJpgFile(dataUrl, fileName) {
  return new Promise(function(resolve) {
    var img = new Image();
    img.onload = function() {
      var canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      var ctx = canvas.getContext('2d');
      // Заливаем белым фоном на случай прозрачности перед сохранением в JPEG
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(function(blob) {
        if (blob) {
          resolve(new File([blob], fileName, { type: 'image/jpeg' }));
        } else {
          resolve(null);
        }
      }, 'image/jpeg', 0.88);
    };
    img.onerror = function() { resolve(null); };
    img.src = dataUrl;
  });
}


function buildShareableText(rawBody, tags) {
  var lines = (rawBody || '').split('\n').map(function(line) {
    var clean = line
      .replace(/\[\[(note_[a-zA-Z0-9_]+)\|([^\]]+)\]\]/g, '$2')
      .replace(/\*\*([^*\n]+?)\*\*/g, '$1')
      .replace(/`([^`\n]+?)`/g, '$1');

    if (clean.indexOf('## ') === 0) return clean.slice(3);
    if (clean.indexOf('> ') === 0) return '❝ ' + clean.slice(2);
    if (clean.indexOf('// ') === 0) {
      var cRest = clean.slice(3);
      var sIdx = cRest.indexOf(' | ');
      return sIdx !== -1 ? '[Комментарий ' + cRest.slice(0, sIdx) + ': ' + cRest.slice(sIdx + 3) + ']' : cRest;
    }
    if (clean.indexOf('[ ] ') === 0) return '☐ ' + clean.slice(4);
    if (clean.indexOf('[x] ') === 0 || clean.indexOf('[X] ') === 0) return '☑ ' + clean.slice(4);
    return clean;
  });

  var parts = [];
  var bodyText = lines.join('\n').trim();
  if (bodyText) parts.push(bodyText);
  if (tags && tags.length > 0) parts.push(tags.join(' '));

  return parts.join('\n\n').trim();
}


async function copyCurrentNote() {
  if (!currentNote) return;

  var title = document.getElementById('noteTitle').value.trim();
  var rawBody = serializeEditorBlocks();
  var tags = parseTags(document.getElementById('noteTags').value);
  var shareText = buildShareableText(rawBody, tags);
  var fullText = (title ? title + (shareText ? '\n\n' + shareText : '') : shareText).trim();

  if (!fullText) {
    setStatus('Заметка пуста');
    return;
  }

  try {
    await navigator.clipboard.writeText(fullText);
    setStatus('Скопировано в буфер обмена');
  } catch (e) {
    setStatus('Не удалось скопировать');
  }
}

async function shareCurrentNote() {
  if (!currentNote) return;

  var title = document.getElementById('noteTitle').value.trim();
  var rawBody = serializeEditorBlocks();
  var tags = parseTags(document.getElementById('noteTags').value);
  var shareText = buildShareableText(rawBody, tags);
  var clipboardText = (title ? title + (shareText ? '\n\n' + shareText : '') : shareText).trim();

  var imgHashes = (currentNote.images || []).slice();
  if (!clipboardText && imgHashes.length === 0) {
    setStatus('Заметка пуста');
    return;
  }

  var jpgFiles = [];
  if (imgHashes.length > 0 && navigator.share && navigator.canShare) {
    setStatus('Подготовка фото...');
    for (var i = 0; i < imgHashes.length; i++) {
      var imgData = await getLocalImage(imgHashes[i]);
      if (imgData && imgData.dataUrl) {
        var file = await dataUrlToJpgFile(imgData.dataUrl, 'note_' + (i + 1) + '.jpg');
        if (file) jpgFiles.push(file);
      }
    }
  }

  try {
    if (navigator.share) {
      if (jpgFiles.length > 0 && navigator.canShare && navigator.canShare({ files: jpgFiles })) {
        try {
          var payloadWithFiles = { files: jpgFiles };
          if (title) payloadWithFiles.title = title;
          if (shareText) payloadWithFiles.text = shareText;
          await navigator.share(payloadWithFiles);
          setStatus('Отправлено');
          return;
        } catch (fileErr) {
          if (fileErr && fileErr.name === 'AbortError') {
            setStatus('Локально сохранено');
            return;
          }
        }
      }

      if (title || shareText) {
        var textPayload = {};
        if (title) textPayload.title = title;
        if (shareText) textPayload.text = shareText;
        await navigator.share(textPayload);
        setStatus('Отправлено');
        return;
      }
    }

    if (navigator.clipboard && clipboardText) {
      await navigator.clipboard.writeText(clipboardText);
      setStatus('Текст заметки скопирован в буфер');
      alert('Текст заметки скопирован в буфер обмена');
    }
  } catch (err) {
    if (err && err.name !== 'AbortError') {
      console.error(err);
      setStatus('Не удалось поделиться');
    }
  }
}






function extractMainBodyOnly(bodyStr) {
  return (bodyStr || '').split('\n').filter(function(l) {
    return l.indexOf('// ') !== 0;
  }).join('\n');
}






async function saveAndCloseEditor() {
  var noteToSave = currentNote;
  currentNote = null;

  var modal = document.getElementById('editorModal');
  if (modal) {
    modal.classList.remove('open');
    if (typeof renderNotes === 'function') await renderNotes();
    modal.style.height = '';
    modal.style.top = '';
    modal.style.bottom = '';
  }
  if (typeof highlightActiveCard === 'function') highlightActiveCard();

  if (!noteToSave) return;

  if (noteToSave.deleted) {
    await renderNotes();
    return;
  }

  var title = document.getElementById('noteTitle').value.trim();
  var body = serializeEditorBlocks();
  var tags = parseTags(document.getElementById('noteTags').value);
  var hasAttachments = Array.isArray(noteToSave.attachments) && noteToSave.attachments.length > 0;

  if (!title && !body && noteToSave.images.length === 0 && noteToSave.links.length === 0 && !hasAttachments) {
    await renderNotes();
    if (typeof updateMenuBadges === 'function') await updateMenuBadges();
    return;
  }

  var attachmentsChanged = !!noteToSave._attachmentsDirty;
  delete noteToSave._attachmentsDirty;

  var isChanged = (
    title !== (noteToSave.title || '') ||
    body !== (noteToSave.body || '') ||
    JSON.stringify(tags) !== JSON.stringify(noteToSave.tags || []) ||
    attachmentsChanged
  );

  var onlyCommentChanged = false;
  if (isChanged && !attachmentsChanged && title === (noteToSave.title || '') && JSON.stringify(tags) === JSON.stringify(noteToSave.tags || [])) {
    var oldNonComment = (noteToSave.body || '').split('\n').filter(function(l) { return l.indexOf('// ') !== 0; }).join('\n');
    var newNonComment = body.split('\n').filter(function(l) { return l.indexOf('// ') !== 0; }).join('\n');
    if (oldNonComment === newNonComment && body !== (noteToSave.body || '')) {
      onlyCommentChanged = true;
    }
  }

  noteToSave.title = title;
  noteToSave.body = body;
  noteToSave.tags = tags;
  if (isChanged) {
    noteToSave.updatedAt = onlyCommentChanged ? ((noteToSave.updatedAt || Date.now()) + 1) : Date.now();
  }

  await saveLocalNote(noteToSave);
  await renderNotes();
  if (typeof updateMenuBadges === 'function') await updateMenuBadges();
  if (isChanged) scheduleSync();
}




async function saveCurrentNoteSilently() {
  if (!currentNote || currentNote.deleted) return;
  var title = document.getElementById('noteTitle').value.trim();
  var body = serializeEditorBlocks();
  var tags = parseTags(document.getElementById('noteTags').value);

  if (!title && !body && currentNote.images.length === 0 && currentNote.links.length === 0) {
    return;
  }

  var isChanged = (
    title !== (currentNote.title || '') ||
    body !== (currentNote.body || '') ||
    JSON.stringify(tags) !== JSON.stringify(currentNote.tags || [])
  );

  if (!isChanged) return;

  var onlyCommentChanged = false;
  if (title === (currentNote.title || '') && JSON.stringify(tags) === JSON.stringify(currentNote.tags || [])) {
    var oldNonComment = (currentNote.body || '').split('\n').filter(function(l) { return l.indexOf('// ') !== 0; }).join('\n');
    var newNonComment = body.split('\n').filter(function(l) { return l.indexOf('// ') !== 0; }).join('\n');
    if (oldNonComment === newNonComment && body !== (currentNote.body || '')) {
      onlyCommentChanged = true;
    }
  }

  currentNote.title = title;
  currentNote.body = body;
  currentNote.tags = tags;
  currentNote.updatedAt = onlyCommentChanged ? ((currentNote.updatedAt || Date.now()) + 1) : Date.now();
  await saveLocalNote(currentNote);
  scheduleSync();
}



async function clearCompletedTasksInEditor() {
  var container = document.getElementById('noteBlocks');
  if (!container) return;

  var doneRows = Array.from(container.querySelectorAll('.block-row[data-type="check"].done'));
  if (doneRows.length === 0) return;

  var ok = (typeof appConfirm === 'function')
    ? await appConfirm('Удалить выполненные пункты (' + doneRows.length + ' шт.) из этой заметки?', 'Удалить')
    : window.confirm('Удалить выполненные пункты (' + doneRows.length + ' шт.)?');
  if (!ok) return;

  doneRows.forEach(function(r) { r.remove(); });

  // Если удалили все строки в заметке — оставляем одну пустую текстовую строку
  if (container.children.length === 0) {
    container.appendChild(createBlockRow('text', '', false));
  }

  if (typeof updateEditorMetaBar === 'function') updateEditorMetaBar();
  setStatus('Удалено выполненных пунктов: ' + doneRows.length);
}



async function clearCompletedTasksInEditor() {
  var container = document.getElementById('noteBlocks');
  if (!container) return;

  var doneRows = Array.from(container.querySelectorAll('.block-row[data-type="check"].done'));
  if (doneRows.length === 0) return;

  var ok = (typeof appConfirm === 'function')
    ? await appConfirm('Удалить выполненные пункты (' + doneRows.length + ' шт.) из этой заметки?', 'Удалить')
    : window.confirm('Удалить выполненные пункты (' + doneRows.length + ' шт.)?');
  if (!ok) return;

  doneRows.forEach(function(r) { r.remove(); });

  if (container.children.length === 0) {
    container.appendChild(createBlockRow('text', '', false));
  }

  if (typeof currentNote !== 'undefined' && currentNote) {
    var titleInput = document.getElementById('noteTitle');
    var tagsInput = document.getElementById('noteTags');
    if (titleInput) currentNote.title = titleInput.value.trim();
    if (typeof serializeEditorBlocks === 'function') currentNote.body = serializeEditorBlocks();
    if (tagsInput && typeof parseTags === 'function') currentNote.tags = parseTags(tagsInput.value);
    currentNote.updatedAt = Date.now();
    await saveLocalNote(currentNote);
    if (typeof renderNotes === 'function') await renderNotes();
    if (typeof updateTasksBadge === 'function') await updateTasksBadge();
    if (typeof scheduleSync === 'function') scheduleSync();
  }

  syncEditorTaskControls();
  setStatus('Удалено выполненных пунктов: ' + doneRows.length);
}

function findEditorMetaHost(modal) {
  var direct = modal.querySelector('#editorMetaBar, #editorDate, #editorStats, .editor-date, .editor-meta, .meta-bar');
  if (direct) return direct;

  // Ищем строку со счётчиком слов внутри модального окна редактора
  var candidates = modal.querySelectorAll('div, span, p');
  for (var i = 0; i < candidates.length; i++) {
    var el = candidates[i];
    if (el.children.length === 0 && el.textContent && (el.textContent.indexOf('Слов:') !== -1 || el.textContent.indexOf('Words:') !== -1)) {
      return el.parentElement && el.parentElement !== modal ? el.parentElement : el;
    }
  }
  return null;
}

function getOrCreateEditorBadgesRow(modal) {
  var host = findEditorMetaHost(modal);
  if (!host || !host.parentElement) return null;

  var metaRow = host.parentElement;
  var outerParent = metaRow.parentElement || metaRow;

  var badgesRow = document.getElementById('editorBadgesRow');
  if (!badgesRow) {
    badgesRow = document.createElement('div');
    badgesRow.id = 'editorBadgesRow';
    badgesRow.style.cssText = 'display:none; width:100%; align-items:center; justify-content:flex-start; flex-wrap:wrap; gap:6px; margin:6px 0 10px 0; font-size:12px;';
    if (metaRow.parentElement) {
      metaRow.parentElement.insertBefore(badgesRow, metaRow.nextSibling);
    } else {
      outerParent.appendChild(badgesRow);
    }
  }
  return badgesRow;
}


function updateEditorBadgesRowVisibility() {
  var row = document.getElementById('editorBadgesRow');
  if (!row) return;
  var hasVisibleChild = Array.from(row.children).some(function(el) {
    return el.style.display !== 'none' && el.innerHTML.trim() !== '';
  });
  row.style.display = hasVisibleChild ? 'flex' : 'none';
}

function syncEditorTaskControls() {
  var container = document.getElementById('noteBlocks');
  var modal = document.getElementById('editorModal');
  if (!container || !modal || !modal.classList.contains('open')) return;

  var allChecks = container.querySelectorAll('.block-row[data-type="check"]');
  var doneChecks = container.querySelectorAll('.block-row[data-type="check"].done');
  var total = allChecks.length;
  var done = doneChecks.length;

  var badgesRow = getOrCreateEditorBadgesRow(modal);
  if (!badgesRow) return;

  // 1. Бейдж прогресса ☑ 0/3
  var progEl = document.getElementById('editorTaskProgressBadge');
  if (total > 0) {
    if (!progEl) {
      progEl = document.createElement('span');
      progEl.id = 'editorTaskProgressBadge';
      progEl.className = 'card-task-progress';
      progEl.style.marginLeft = '0';
      badgesRow.appendChild(progEl);
    }
    progEl.textContent = '☑ ' + done + '/' + total;
    progEl.classList.toggle('all-done', done === total);
    progEl.style.display = 'inline-flex';
  } else if (progEl) {
    progEl.style.display = 'none';
  }

  // 2. Выбор и отображение срока исполнения (dueDate)
  var dueWrap = document.getElementById('editorDueDateWrap');
  if (total > 0) {
    if (!dueWrap) {
      dueWrap = document.createElement('span');
      dueWrap.id = 'editorDueDateWrap';
      dueWrap.style.cssText = 'display:inline-flex; align-items:center; gap:4px; vertical-align:middle;';
      badgesRow.appendChild(dueWrap);
    }

        var isReadOnlyView = (typeof isEditorReadMode !== 'undefined' && isEditorReadMode);
    var canEditDue = !isReadOnlyView && ((typeof window.canEditSharedNote === 'function') ? window.canEditSharedNote(currentNote) : true);

    var curDue = (typeof currentNote !== 'undefined' && currentNote && currentNote.dueDate) ? currentNote.dueDate : '';
    var info = curDue && typeof formatDueDateBadge === 'function' ? formatDueDateBadge(curDue, done === total) : null;

    if (!canEditDue) {
      dueWrap.innerHTML = info
        ? '<span class="card-due-badge due-' + info.state + '">' + info.svg + '<span>' + info.text + '</span></span>'
        : '';
    } else {
      var badgeClass = info ? ('card-due-badge due-' + info.state) : 'card-due-badge';
      var badgeHtml = info
        ? (info.svg + '<span>' + info.text + '</span>')
        : (ICON_CALENDAR_SVG + '<span>Срок</span>');

      dueWrap.innerHTML =
        '<span id="dueDateTriggerBtn" style="position:relative; display:inline-flex; align-items:center; cursor:pointer;" title="Указать срок выполнения">' +
          '<span class="' + badgeClass + '">' + badgeHtml + '</span>' +
          '<input type="date" id="noteDueDateInput" value="' + curDue + '" style="position:absolute; inset:0; opacity:0; width:100%; height:100%; cursor:pointer;">' +
        '</span>' +
        (curDue ? '<button type="button" id="clearDueDateBtn" title="Сбросить срок" style="border:none; background:transparent; color:var(--muted); font-size:13px; cursor:pointer; padding:0 3px;">✕</button>' : '');

      var dateInp = document.getElementById('noteDueDateInput');
      var triggerBtn = document.getElementById('dueDateTriggerBtn');
      if (triggerBtn && dateInp) {
        triggerBtn.onclick = function(e) {
          if (e.target && e.target.id === 'clearDueDateBtn') return;
          if (typeof dateInp.showPicker === 'function') {
            try { dateInp.showPicker(); } catch (err) { dateInp.focus(); dateInp.click(); }
          } else {
            dateInp.focus();
            dateInp.click();
          }
        };
      }
      if (dateInp) {
        dateInp.onchange = function() {
          if (!currentNote) return;
          currentNote.dueDate = dateInp.value || '';
          currentNote.updatedAt = Date.now();
          saveLocalNote(currentNote).then(function() {
            if (typeof renderNotes === 'function') renderNotes();
            if (typeof scheduleSync === 'function') scheduleSync();
          });
          syncEditorTaskControls();
        };
      }
      var clrDue = document.getElementById('clearDueDateBtn');
      if (clrDue) {
        clrDue.onclick = function(e) {
          e.preventDefault();
          e.stopPropagation();
          if (!currentNote) return;
          currentNote.dueDate = '';
          currentNote.updatedAt = Date.now();
          saveLocalNote(currentNote).then(function() {
            if (typeof renderNotes === 'function') renderNotes();
            if (typeof scheduleSync === 'function') scheduleSync();
          });
          syncEditorTaskControls();
        };
      }
    }
    dueWrap.style.display = 'inline-flex';
  } else if (dueWrap) {
    dueWrap.style.display = 'none';
  }

  // 3. Кнопка «Удалить выполненные (N)»
  var clearBtn = document.getElementById('clearDoneTasksBtn');
  if (done > 0) {
    if (!clearBtn) {
      clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.id = 'clearDoneTasksBtn';
      clearBtn.className = 'fmt-btn';
      clearBtn.style.cssText = 'border-radius:999px; padding:2px 10px; font-size:11.5px; cursor:pointer;';
      clearBtn.onclick = clearCompletedTasksInEditor;
      badgesRow.appendChild(clearBtn);
    }
    clearBtn.textContent = 'Удалить выполненные (' + done + ')';
    clearBtn.style.display = 'inline-flex';
  } else if (clearBtn) {
    clearBtn.style.display = 'none';
  }

  if (typeof renderTeamBadgeInEditor === 'function') renderTeamBadgeInEditor();
  updateEditorBadgesRowVisibility();
}



function initEditorTaskObserver() {
  var blocksEl = document.getElementById('noteBlocks');
  var modalEl = document.getElementById('editorModal');
  if (!blocksEl || blocksEl.dataset.taskObsBound) return;
  blocksEl.dataset.taskObsBound = '1';

  var runSync = function() {
    syncEditorTaskControls();
    if (typeof renderTeamBadgeInEditor === 'function') renderTeamBadgeInEditor();
  };

  var obs = new MutationObserver(runSync);
  obs.observe(blocksEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-type'] });

  if (modalEl) {
    var modalObs = new MutationObserver(runSync);
    modalObs.observe(modalEl, { attributes: true, attributeFilter: ['class'] });
  }

  blocksEl.addEventListener('change', function() {
    setTimeout(runSync, 20);
  });

  // Дополнительно отслеживаем клик по любой карточке в левой ленте (для мгновенного обновления в 2-панельном режиме на ПК)
  var gridEl = document.getElementById('notesGrid');
  if (gridEl) {
    gridEl.addEventListener('click', function() {
      setTimeout(runSync, 40);
      setTimeout(runSync, 150);
    });
  }

  runSync();
}


if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initEditorTaskObserver);
} else {
  initEditorTaskObserver();
}




window.canEditSharedNote = function(note) {
  if (!note || !note.shared) return true;
  var body = note.body || '';
  var hasTasks = /(^|\n)\[[ xX]\]\s/.test(body);
  // Обычные заметки без чекбоксов — общая википедия (редактируют все)
  if (!hasTasks) return true;
  // Если исполнитель не указан («Все») — редактируют все
  if (!note.assignee) return true;

  var tCfg = (typeof getTeamConfig === 'function') ? getTeamConfig() : { myName: '' };
  var me = (tCfg.myName || '').trim().toLowerCase();
  if (!me) return false;

  var assignee = (note.assignee || '').trim().toLowerCase();
  var owner = (note.owner || '').trim().toLowerCase();
  return (me === assignee || (owner && me === owner));
};

var TEAM_SVG_ICON = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';

function renderTeamBadgeInEditor() {
  var leftoverPrintTitle = document.getElementById('printNoteTitle');
  if (leftoverPrintTitle) leftoverPrintTitle.remove();

  var btn = document.getElementById('shareTeamNoteBtn');
  var modal = document.getElementById('editorModal');
  var editToggleBtn = document.getElementById('toggleEditModeBtn');
  if (!modal) return;


  var isShared = !!(typeof currentNote !== 'undefined' && currentNote && currentNote.shared);
  var isRead = (typeof isEditorReadMode !== 'undefined' && isEditorReadMode);

  if (btn) {
    btn.style.display = isRead ? 'none' : '';
    btn.style.color = isShared ? '#2aabee' : '';
    btn.style.background = isShared ? 'rgba(42, 171, 238, 0.16)' : '';
    btn.onclick = function(e) {
      e.preventDefault();
      e.stopPropagation();
      if (!currentNote) return;
      var tCfg = (typeof getTeamConfig === 'function') ? getTeamConfig() : { enabled: false };
      if (!tCfg.enabled) {
        alert('Сначала включите «Общий канал» в Настройках приложения');
        return;
      }
      currentNote.shared = !currentNote.shared;
      if (currentNote.shared && !currentNote.owner && tCfg.myName) {
        currentNote.owner = tCfg.myName;
      }
      currentNote.updatedAt = Date.now();
      renderTeamBadgeInEditor();
      saveLocalNote(currentNote).then(function() {
        if (typeof renderNotes === 'function') renderNotes();
        if (typeof scheduleSync === 'function') scheduleSync();
      });
      setStatus(currentNote.shared ? 'Заметка добавлена в Общий канал' : 'Заметка переведена в личные');
    };
  }

  var printBtn = document.getElementById('printNoteBtn');
  if (printBtn) {
    var isTrashedNote = !!(typeof currentNote !== 'undefined' && currentNote && currentNote.deleted);
    printBtn.style.display = (isRead && !isTrashedNote) ? '' : 'none';
    printBtn.onclick = function(e) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof printCurrentNote === 'function') {
        printCurrentNote();
      } else {
        window.print();
      }
    };
  }

  
  var canEdit = isShared ? window.canEditSharedNote(currentNote) : true;
  if (editToggleBtn) {
    editToggleBtn.style.display = canEdit ? '' : 'none';
  }

  var delNoteBtn = document.getElementById('deleteNoteBtn');
  if (delNoteBtn) {
    var tCfgOwner = (typeof getTeamConfig === 'function') ? getTeamConfig() : { myName: '' };
    var meName = (tCfgOwner.myName || '').trim().toLowerCase();
    var noteOwner = (currentNote && currentNote.owner || '').trim().toLowerCase();
    var isCreator = (!isShared || !noteOwner || (meName && meName === noteOwner));
    delNoteBtn.style.display = isCreator ? '' : 'none';
  }

  var checkboxes = modal.querySelectorAll('#noteBlocks input[type="checkbox"]');
  checkboxes.forEach(function(cb) {
    cb.disabled = !canEdit;
    cb.style.pointerEvents = canEdit ? '' : 'none';
  });

  if (!canEdit && !isRead && typeof applyEditorMode === 'function') {
    applyEditorMode(true);
    return;
  }

  var bar = document.getElementById('editorTeamBar');
  if (!isShared) {
    if (bar) bar.style.display = 'none';
    updateEditorBadgesRowVisibility();
    return;
  }

  var badgesRow = getOrCreateEditorBadgesRow(modal);
  if (!badgesRow) return;

  if (!bar) {
    bar = document.createElement('span');
    bar.id = 'editorTeamBar';
    bar.style.cssText = 'display:inline-flex; align-items:center; flex-wrap:wrap; gap:6px; font-size:12px;';
    badgesRow.appendChild(bar);
  }


  var hasTasks = /(^|\n)\[[ xX]\]\s/.test(currentNote.body || '');

  // 1. Обычная общая заметка (вики)
  if (!hasTasks) {
    bar.innerHTML = '<span class="card-team-tag">' + TEAM_SVG_ICON + '<span>Общая вики</span></span>';
    bar.style.display = 'flex';
    return;
  }

  // 2. Задача в режиме просмотра или без прав редактирования
  if (isRead || !canEdit) {
    var who = currentNote.assignee ? ('Исполнитель: ' + currentNote.assignee) : 'Исполнитель: Все';
    var lockPrefix = !canEdit ? 'Только просмотр • ' : '';
    var badgeStyle = !canEdit ? ' style="background:rgba(234,88,12,0.16); color:#c2410c;"' : '';
    bar.innerHTML = '<span class="card-team-tag"' + badgeStyle + '>' + TEAM_SVG_ICON + '<span>Общая задача • ' + lockPrefix + who + '</span></span>';
    bar.style.display = 'flex';
    return;
  }

  // 3. Задача в режиме редактирования — выбор исполнителя
  var tCfg = (typeof getTeamConfig === 'function') ? getTeamConfig() : { myName: '', members: [] };
  var autoRoster = [];
  try { autoRoster = JSON.parse(localStorage.getItem('team_auto_roster') || '[]'); } catch (e) {}
  var people = ['Все']
    .concat(tCfg.myName ? [tCfg.myName] : [])
    .concat(tCfg.members || [])
    .concat(autoRoster);
  var uniquePeople = Array.from(new Set(people));

  bar.innerHTML = '<span class="card-team-tag">' + TEAM_SVG_ICON + '<span>Общая задача</span></span>' +
    '<label style="display:inline-flex; align-items:center; gap:5px; font-weight:500;">Исполнитель: <select id="noteAssigneeSelect" style="border-radius:999px; padding:2px 10px; border:1px solid rgba(128,128,128,0.35); background:rgba(255,255,255,0.85); color:#17212b; font-size:12px; font-weight:600; cursor:pointer;"></select></label>';

  var sel = document.getElementById('noteAssigneeSelect');
  uniquePeople.forEach(function(person) {
    var opt = document.createElement('option');
    opt.value = (person === 'Все') ? '' : person;
    opt.textContent = person;
    if ((currentNote.assignee || '') === opt.value) opt.selected = true;
    sel.appendChild(opt);
  });

  sel.onchange = function() {
    if (!currentNote) return;
    currentNote.assignee = sel.value;
    currentNote.updatedAt = Date.now();
    saveLocalNote(currentNote).then(function() {
      if (typeof renderNotes === 'function') renderNotes();
      if (typeof scheduleSync === 'function') scheduleSync();
    });
  };
  bar.style.display = 'flex';
}

if (typeof openEditor === 'function' && !openEditor._teamWrapped) {
  var _origOpenEditor = openEditor;
  openEditor = async function() {
    var res = await _origOpenEditor.apply(this, arguments);
    renderTeamBadgeInEditor();
    if (typeof syncEditorTaskControls === 'function') syncEditorTaskControls();
    return res;
  };
  openEditor._teamWrapped = true;
}

if (typeof applyEditorMode === 'function' && !applyEditorMode._teamWrapped) {
  var _origApplyEditorMode = applyEditorMode;
  applyEditorMode = function() {
    var res = _origApplyEditorMode.apply(this, arguments);
    renderTeamBadgeInEditor();
    return res;
  };
  applyEditorMode._teamWrapped = true;
}



function printCurrentNote() {
  if (!currentNote) return;

  var titleInput = document.getElementById('noteTitle');
  var titleText = titleInput ? titleInput.value.trim() : (currentNote.title || '');
  var dateEl = document.getElementById('editorDate');
  var dateText = dateEl ? dateEl.textContent.trim() : '';

  // Удаляем старый печатный лист и стили, если остались
  var oldSheet = document.getElementById('printSheet');
  if (oldSheet) oldSheet.remove();
  var oldStyle = document.getElementById('printSheetStyle');
  if (oldStyle) oldStyle.remove();

  // Встраиваем изолированные стили печати с высоким приоритетом
  var styleEl = document.createElement('style');
  styleEl.id = 'printSheetStyle';
  styleEl.textContent =
    '#printSheet { display: none; }' +
    '@media print {' +
      '@page { margin: 15mm 14mm; }' +
      'html, body { background: #ffffff !important; color: #111111 !important; margin: 0 !important; padding: 0 !important; height: auto !important; overflow: visible !important; }' +
      'body.printing-note > *:not(#printSheet) { display: none !important; }' +
      'body.printing-note > #printSheet {' +
        'display: block !important;' +
        'position: static !important;' +
        'width: 100% !important;' +
        'background: #ffffff !important;' +
        'color: #111111 !important;' +
        'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;' +
        'font-size: 11.5pt !important;' +
        'line-height: 1.5 !important;' +
      '}' +
      '#printSheet .ps-title { font-size: 20pt !important; font-weight: 700 !important; line-height: 1.25 !important; color: #111111 !important; margin: 0 0 8px 0 !important; white-space: pre-wrap !important; word-break: break-word !important; }' +
      '#printSheet .ps-meta { font-size: 9.5pt !important; color: #555555 !important; margin: 0 0 14px 0 !important; padding-bottom: 8px !important; border-bottom: 1px solid #dddddd !important; }' +
      '#printSheet .block-row { display: flex !important; align-items: flex-start !important; gap: 8px !important; margin: 4px 0 !important; color: #111111 !important; background: transparent !important; }' +
      '#printSheet .block-text, #printSheet .block-prefix { color: #111111 !important; white-space: pre-wrap !important; word-break: break-word !important; }' +
      '#printSheet .block-row[data-type="subh"] .block-text { font-size: 14pt !important; font-weight: 700 !important; margin-top: 10px !important; }' +
      '#printSheet .block-row[data-type="quote"] { border-left: 3px solid #666666 !important; background: #f5f5f5 !important; padding: 6px 10px !important; }' +
      '#printSheet .block-row.done .block-text { text-decoration: line-through !important; color: #666666 !important; }' +
      '#printSheet input[type="checkbox"] { appearance: auto !important; -webkit-appearance: checkbox !important; width: 14px !important; height: 14px !important; margin-top: 3px !important; accent-color: #111111 !important; }' +
      '#printSheet .ps-tags { margin-top: 14px !important; font-size: 9.5pt !important; color: #444444 !important; }' +
      '#printSheet .ps-images { display: flex !important; flex-wrap: wrap !important; gap: 10px !important; margin-top: 14px !important; }' +
      '#printSheet .ps-images img { max-width: 100% !important; max-height: 260px !important; object-fit: contain !important; border-radius: 6px !important; page-break-inside: avoid !important; }' +
    '}';
  document.head.appendChild(styleEl);

  // Собираем чистый печатный контейнер
  var sheet = document.createElement('div');
  sheet.id = 'printSheet';

  if (titleText) {
    var h1 = document.createElement('div');
    h1.className = 'ps-title';
    h1.textContent = titleText;
    sheet.appendChild(h1);
  }

  if (dateText) {
    var meta = document.createElement('div');
    meta.className = 'ps-meta';
    meta.textContent = dateText;
    sheet.appendChild(meta);
  }

  var blocksSrc = document.getElementById('noteBlocks');
  if (blocksSrc) {
    var blocksClone = blocksSrc.cloneNode(true);
    blocksClone.removeAttribute('id');
    // Делаем чекбоксы корректно отмеченными в клоне
    var origCbs = blocksSrc.querySelectorAll('input[type="checkbox"]');
    var cloneCbs = blocksClone.querySelectorAll('input[type="checkbox"]');
    for (var i = 0; i < origCbs.length; i++) {
      if (origCbs[i].checked) cloneCbs[i].setAttribute('checked', 'checked');
      else cloneCbs[i].removeAttribute('checked');
    }
    sheet.appendChild(blocksClone);
  }

  if (Array.isArray(currentNote.tags) && currentNote.tags.length > 0) {
    var tagsDiv = document.createElement('div');
    tagsDiv.className = 'ps-tags';
    tagsDiv.textContent = 'Теги: ' + currentNote.tags.join(' ');
    sheet.appendChild(tagsDiv);
  }

  var imgsSrc = document.getElementById('editorImages');
  if (imgsSrc && imgsSrc.querySelectorAll('img').length > 0) {
    var imgsWrap = document.createElement('div');
    imgsWrap.className = 'ps-images';
    imgsSrc.querySelectorAll('img').forEach(function(img) {
      var imgClone = document.createElement('img');
      imgClone.src = img.src;
      imgsWrap.appendChild(imgClone);
    });
    sheet.appendChild(imgsWrap);
  }

  document.body.appendChild(sheet);
  document.body.classList.add('printing-note');

  var cleanupPrint = function() {
    document.body.classList.remove('printing-note');
    var s = document.getElementById('printSheet');
    if (s) s.remove();
    var st = document.getElementById('printSheetStyle');
    if (st) st.remove();
    window.removeEventListener('afterprint', cleanupPrint);
  };
  window.addEventListener('afterprint', cleanupPrint);

  setTimeout(function() {
    window.print();
    // Резервная очистка на случай, если браузер не вызовет afterprint
    setTimeout(cleanupPrint, 2000);
  }, 60);
}



