function formatCardLineText(rawText) {
  return (rawText || '').replace(/\[\[(note_[a-zA-Z0-9_]+)\|([^\]]+)\]\]/g, '↗ $2');
}



function buildFormattedBody(note, container) {
  var allLines = (note.body || '').split('\n');
  var nonEmpty = [];
  allLines.forEach(function(line, idx) {
    if (line.trim() !== '') nonEmpty.push({ text: line, origIdx: idx });
  });

  var maxLines = 5;
  var visibleLines = nonEmpty.slice(0, maxLines);

  visibleLines.forEach(function(item) {
    var line = item.text;
    var lineIdx = item.origIdx;

    if (line.indexOf('## ') === 0) {
      var h = document.createElement('div');
      h.className = 'card-subh';
      h.textContent = formatCardLineText(line.slice(3));
      container.appendChild(h);
    } else if (line.indexOf('> ') === 0) {
      var qRow = document.createElement('div');
      qRow.className = 'card-quote';
      renderRichInline(qRow, formatCardLineText(line.slice(2)), false);
      container.appendChild(qRow);
    } else if (line.indexOf('// ') === 0) {
      var cRest = line.slice(3);
      var sIdx = cRest.indexOf(' | ');
      var cLabel = sIdx !== -1 ? '▸ Комментарий ' + cRest.slice(0, sIdx) : '▸ Комментарий';
      var cRow = document.createElement('div');
      cRow.className = 'card-comment-badge';
      cRow.textContent = cLabel;
      container.appendChild(cRow);
    } else if (line.indexOf('[ ] ') === 0 || line.indexOf('[x] ') === 0 || line.indexOf('[X] ') === 0) {
      var isDone = line.charAt(1).toLowerCase() === 'x';
      var row = document.createElement('div');
      row.className = 'card-li' + (isDone ? ' done' : '');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = isDone;
      if (typeof window.canEditSharedNote === 'function' && !window.canEditSharedNote(note)) cb.disabled = true;
          var canEditCardTask = (typeof window.canEditSharedNote === 'function') ? window.canEditSharedNote(note) : true;
      cb.disabled = !canEditCardTask;
      cb.onclick = async function(e) {
        e.stopPropagation();
        if (!canEditCardTask) return;
        var updatedLines = note.body.split('\n');
        var cur = updatedLines[lineIdx];
        updatedLines[lineIdx] = (cb.checked ? '[x] ' : '[ ] ') + cur.slice(4);
        note.body = updatedLines.join('\n');
        note.updatedAt = Date.now();
        await saveLocalNote(note);
        await renderNotes(document.getElementById('searchInput').value);
        scheduleSync();
      };

       var rawTaskBody = line.slice(4);
      var inlineIso = (typeof extractInlineDueDate === 'function') ? extractInlineDueDate(rawTaskBody, '') : '';
      var cleanTaskBody = (inlineIso && typeof stripInlineDueDate === 'function')
        ? stripInlineDueDate(rawTaskBody)
        : rawTaskBody;

      var span = document.createElement('span');
      renderRichInline(span, formatCardLineText(cleanTaskBody), false);

      if (inlineIso && typeof formatDueDateBadge === 'function') {
        var dBadgeInfo = formatDueDateBadge(inlineIso, isDone);
        if (dBadgeInfo) {
          var inlineBadge = document.createElement('span');
          inlineBadge.className = 'card-due-badge due-' + dBadgeInfo.state;
          inlineBadge.style.marginLeft = '6px';
          inlineBadge.innerHTML = dBadgeInfo.svg + '<span>' + dBadgeInfo.text + '</span>';
          span.appendChild(inlineBadge);
        }
      }

      row.appendChild(cb);
      row.appendChild(span);
      container.appendChild(row);

    } else if (line.indexOf('- ') === 0) {
      var brow = document.createElement('div');
      brow.className = 'card-li';
      renderRichInline(brow, '• ' + formatCardLineText(line.slice(2)), false);
      container.appendChild(brow);
    } else {
      var p = document.createElement('div');
      renderRichInline(p, formatCardLineText(line), false);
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









function createNoteCard(note) {
     var card = document.createElement('div');
  card.className = 'card';
  card.dataset.noteId = note.id;

  var checkBadge = document.createElement('div');
  checkBadge.className = 'card-select-check';
  checkBadge.textContent = '✓';
  card.appendChild(checkBadge);
  if (selectedNoteIds[note.id]) card.classList.add('bulk-selected');

  
  if (typeof currentNote !== 'undefined' && currentNote && currentNote.id === note.id) {
    card.classList.add('active-card');
  }


   var isCustomColor = !!(note.color && note.color.toLowerCase() !== '#ffffff');
  if (isCustomColor) {
    card.style.backgroundColor = resolveCardColor(note.color);
    if (isPastelDarkCard(note.color)) card.classList.add('eink-pastel');
  }

  (function(cardEl, noteObj) {
    var pressTimer = null;
    var startX = 0;
    var startY = 0;
    var longPressTriggered = false;

    cardEl.oncontextmenu = function(e) {
      e.preventDefault();
    };

    cardEl.onpointerdown = function(e) {
      if (e.button && e.button !== 0) return;
      if (e.target && e.target.closest('input[type="checkbox"], a')) return;
      startX = e.clientX;
      startY = e.clientY;
      longPressTriggered = false;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(function() {
        longPressTriggered = true;
        if (navigator.vibrate) {
          try { navigator.vibrate(25); } catch (err) {}
        }
        toggleNoteSelection(noteObj.id);
      }, 450);
    };

    cardEl.onpointermove = function(e) {
      if (!pressTimer) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    };

    cardEl.onpointerup = function() {
      clearTimeout(pressTimer);
      pressTimer = null;
    };

    cardEl.onpointercancel = function() {
      clearTimeout(pressTimer);
      pressTimer = null;
    };

    cardEl.onclick = function(e) {
      if (e.target && e.target.closest('input[type="checkbox"], a')) return;
      if (longPressTriggered) {
        longPressTriggered = false;
        return;
      }
      if (isBulkSelectMode) {
        toggleNoteSelection(noteObj.id);
        return;
      }
      openEditor(noteObj);
    };
  })(card, note);


  if (note.images && note.images.length > 0) {
    card.classList.add('has-thumb');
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

  var contentWrap = document.createElement('div');
  contentWrap.className = 'card-content';

  if (note.title) {
    var t = document.createElement('div');
    t.className = 'card-title';
    t.textContent = note.title;
    contentWrap.appendChild(t);
  }

  if (note.body) {
    var b = document.createElement('div');
    b.className = 'card-body';
    buildFormattedBody(note, b);
    contentWrap.appendChild(b);
  }

  if (note.tags && note.tags.length > 0) {
    var tBox = document.createElement('div');
    tBox.className = 'card-tags';
    var maxCardTags = 4;
    note.tags.slice(0, maxCardTags).forEach(function(tg) {
      var chip = document.createElement('span');
      chip.className = 'mini-tag';
      chip.textContent = tg;
      tBox.appendChild(chip);
    });
    if (note.tags.length > maxCardTags) {
      var moreTag = document.createElement('span');
      moreTag.className = 'mini-tag';
      moreTag.textContent = '+' + (note.tags.length - maxCardTags);
      tBox.appendChild(moreTag);
    }
    contentWrap.appendChild(tBox);
  }

   if (note.updatedAt) {
    var dEl = document.createElement('div');
    dEl.className = 'card-date';
    if (note.archived && currentScreen !== 'archive') {
      var archBadge = document.createElement('span');
      archBadge.className = 'card-archive-tag';
      archBadge.textContent = 'Архив';
      dEl.appendChild(archBadge);
    }
    if (note.pinned) {
      var star = document.createElement('span');
      star.className = 'pin-star';
      star.textContent = '★';
      star.title = 'Важная заметка';
      dEl.appendChild(star);
    }

         if (note.shared) {
      var teamBadge = document.createElement('span');
      teamBadge.className = 'card-team-tag';
      teamBadge.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>' +
        '<span>' + (note.assignee ? note.assignee : 'Общая') + '</span>';
      dEl.appendChild(teamBadge);
    }


    dEl.appendChild(document.createTextNode(formatEditDate(note.updatedAt)));

    // Подсчёт прогресса задач (☑ выполнено / всего)
    var bodyLines = (note.body || '').split('\n');
    var totalChecks = 0;
    var doneChecks = 0;
    bodyLines.forEach(function(ln) {
      if (ln.indexOf('[ ] ') === 0) {
        totalChecks++;
      } else if (ln.indexOf('[x] ') === 0 || ln.indexOf('[X] ') === 0) {
        totalChecks++;
        doneChecks++;
      }
    });

    if (totalChecks > 0) {
      var progBadge = document.createElement('span');
      progBadge.className = 'card-task-progress' + (doneChecks === totalChecks ? ' all-done' : '');
      progBadge.textContent = '☑ ' + doneChecks + '/' + totalChecks;
      progBadge.title = 'Выполнено задач: ' + doneChecks + ' из ' + totalChecks;
      dEl.appendChild(progBadge);
          if (totalChecks > 0 && note.dueDate && typeof formatDueDateBadge === 'function') {
      var dueInfo = formatDueDateBadge(note.dueDate, doneChecks === totalChecks);
      if (dueInfo) {
        var dueBadge = document.createElement('span');
        dueBadge.className = 'card-due-badge due-' + dueInfo.state;
        dueBadge.style.marginLeft = '6px';
        dueBadge.innerHTML = dueInfo.svg + '<span>' + dueInfo.text + '</span>';
        dEl.appendChild(dueBadge);
      }
    }

    }

    contentWrap.appendChild(dEl);
  }

  card.appendChild(contentWrap);
  return card;
}



async function renderNotes(filter) {
  filter = (filter !== undefined) ? filter : document.getElementById('searchInput').value;
  var grid = document.getElementById('notesGrid');
  grid.innerHTML = '';

  var all = await getAllNotes();

  var q = filter.trim().toLowerCase();
  var visible = all
    
    .filter(function(n) {
      if (currentScreen === 'trash') {
        return !!n.deleted && !n.purged;
      }
      if (n.deleted) return false;
      if (currentScreen === 'archive') {
        return !!n.archived;
      }
      if (activeTagFilter || (currentScreen === 'notes' && q)) {
        return true;
      }
      return !n.archived;
    })


    
    .filter(function(n) {
      if (currentScreen === 'important' && !n.pinned) return false;
      if (activeTagFilter && (n.tags || []).indexOf(activeTagFilter) === -1) return false;
      if (!q) return true;
        var tagsStr = (n.tags || []).join(' ');
      var docsStr = (n.attachments || []).map(function(a) { return a.name || ''; }).join(' ');
      var haystack = ((n.title || '') + ' ' + (n.body || '') + ' ' + tagsStr + ' ' + docsStr).normalize('NFC').toLowerCase();
      return haystack.indexOf(q) !== -1;
    })
    .sort(function(a, b) { return b.updatedAt - a.updatedAt; });

  var countLabel = 'Заметок: ';
  if (activeTagFilter) countLabel = 'По тегу ' + activeTagFilter + ': ';
  else if (currentScreen === 'important') countLabel = 'Важных: ';
  else if (currentScreen === 'archive') countLabel = 'В архиве: ';
  else if (currentScreen === 'trash') countLabel = 'В корзине: ';

  document.getElementById('countText').textContent = countLabel + visible.length;

  var groupsMap = {};
  visible.forEach(function(note) {
    var info = getDateGroupInfo(note.updatedAt);
    if (!groupsMap[info.key]) {
      groupsMap[info.key] = { label: info.label, order: info.order, items: [] };
    }
    groupsMap[info.key].items.push(note);
  });

  var sortedGroups = Object.keys(groupsMap)
    .map(function(k) { return groupsMap[k]; })
    .sort(function(a, b) { return a.order - b.order; });

  sortedGroups.forEach(function(grp) {
    var sec = document.createElement('div');
    sec.className = 'notes-group';

    var header = document.createElement('div');
    header.className = 'notes-group-title';
    header.textContent = grp.label;
    sec.appendChild(header);

    var itemsWrap = document.createElement('div');
    itemsWrap.className = 'notes-group-items';

    grp.items.forEach(function(note) {
      itemsWrap.appendChild(createNoteCard(note));
    });

    sec.appendChild(itemsWrap);
    grid.appendChild(sec);
  });
}




function highlightActiveCard() {
  var activeId = (typeof currentNote !== 'undefined' && currentNote) ? currentNote.id : '';
  document.querySelectorAll('.card[data-note-id]').forEach(function(el) {
    el.classList.toggle('active-card', el.dataset.noteId === activeId);
  });
}


var photoSortMode = localStorage.getItem('notally_photo_sort') || 'created';

async function renderPhotosGallery(filter) {
  filter = (filter !== undefined) ? filter : (document.getElementById('searchInput').value || '');
  var view = document.getElementById('photosGalleryView');
  if (!view) return;
  view.innerHTML = '';

  var allNotes = await getAllNotes();
  var q = filter.trim().toLowerCase();

  // Собираем все фото из активных (не удалённых) заметок
  var items = [];
  allNotes.forEach(function(note) {
    if (note.deleted || !Array.isArray(note.images) || note.images.length === 0) return;

    if (q) {
      var tagsStr = (note.tags || []).join(' ');
      var haystack = ((note.title || '') + ' ' + (note.body || '') + ' ' + tagsStr).toLowerCase();
      if (haystack.indexOf(q) === -1) return;
    }

    var ts = (photoSortMode === 'updated')
      ? (Number(note.updatedAt) || Date.now())
      : getNoteCreatedTimestamp(note);

    note.images.forEach(function(hash) {
      items.push({
        hash: hash,
        note: note,
        ts: ts
      });
    });
  });

  items.sort(function(a, b) { return b.ts - a.ts; });

  var countEl = document.getElementById('countText');
  if (countEl) countEl.textContent = 'Фото: ' + items.length;

  // Панель переключения сортировки (как в каталоге тегов)
  var sortBar = document.createElement('div');
  sortBar.className = 'tags-sort-bar';

  var btnCreated = document.createElement('button');
  btnCreated.type = 'button';
  btnCreated.className = 'tag-chip' + (photoSortMode === 'created' ? ' active' : '');
  btnCreated.textContent = 'По дате создания';
  btnCreated.onclick = function() {
    photoSortMode = 'created';
    localStorage.setItem('notally_photo_sort', photoSortMode);
    renderPhotosGallery();
  };

  var btnUpdated = document.createElement('button');
  btnUpdated.type = 'button';
  btnUpdated.className = 'tag-chip' + (photoSortMode === 'updated' ? ' active' : '');
  btnUpdated.textContent = 'По дате изменения';
  btnUpdated.onclick = function() {
    photoSortMode = 'updated';
    localStorage.setItem('notally_photo_sort', photoSortMode);
    renderPhotosGallery();
  };

  sortBar.appendChild(btnCreated);
  sortBar.appendChild(btnUpdated);
  view.appendChild(sortBar);

  if (items.length === 0) {
    var empty = document.createElement('div');
    empty.style.cssText = 'text-align:center; color:var(--muted); padding:32px 12px; font-size:14px;';
    empty.textContent = 'Фотографий пока нет';
    view.appendChild(empty);
    return;
  }

  // Группировка по датам: Сегодня, Вчера, Неделя, Месяц, Месяц-Год
  var groupsMap = {};
  items.forEach(function(item) {
    var info = getDateGroupInfo(item.ts);
    if (!groupsMap[info.key]) {
      groupsMap[info.key] = { label: info.label, order: info.order, list: [] };
    }
    groupsMap[info.key].list.push(item);
  });

  var sortedGroups = Object.keys(groupsMap)
    .map(function(k) { return groupsMap[k]; })
    .sort(function(a, b) { return a.order - b.order; });

  sortedGroups.forEach(function(grp) {
    var sec = document.createElement('div');
    sec.className = 'notes-group';

    var header = document.createElement('div');
    header.className = 'notes-group-title';
    header.textContent = grp.label;
    sec.appendChild(header);

    var gridRow = document.createElement('div');
    gridRow.className = 'photos-grid-row';

    grp.list.forEach(function(item) {
      var tile = document.createElement('div');
      tile.className = 'photo-tile';
      tile.title = item.note.title || 'Открыть заметку';
      tile.onclick = function() {
        openEditor(item.note);
      };

      getLocalImage(item.hash).then(function(imgData) {
        if (imgData && imgData.dataUrl) {
          var img = document.createElement('img');
          img.src = imgData.dataUrl;
          img.loading = 'lazy';
          tile.appendChild(img);
        }
      });

      gridRow.appendChild(tile);
    });

    sec.appendChild(gridRow);
    view.appendChild(sec);
  });
}



var docsSortMode = localStorage.getItem('notally_docs_sort') || 'date';

function createDocRowElement(item) {
  var row = document.createElement('div');
  row.className = 'doc-row-item';
  row.title = 'Открыть PDF: ' + item.name;
  row.onclick = function() {
    if (typeof openPdfAttachment === 'function') {
      openPdfAttachment(item.att);
    }
  };

  var iconWrap = document.createElement('div');
  iconWrap.className = 'doc-row-icon';
  iconWrap.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>';
  row.appendChild(iconWrap);

  var info = document.createElement('div');
  info.className = 'doc-row-info';

  var nameEl = document.createElement('div');
  nameEl.className = 'doc-row-name';
  nameEl.textContent = item.name;
  info.appendChild(nameEl);

  var metaParts = [];
  if (item.att.size && typeof formatBytesShort === 'function') {
    metaParts.push(formatBytesShort(item.att.size));
  }
  metaParts.push(formatEditDate(item.ts));
  if (item.note.title) {
    metaParts.push(item.note.title);
  }
  var metaEl = document.createElement('div');
  metaEl.className = 'doc-row-meta';
  metaEl.textContent = metaParts.join(' • ');
  info.appendChild(metaEl);

  row.appendChild(info);

  var noteBtn = document.createElement('button');
  noteBtn.type = 'button';
  noteBtn.className = 'doc-row-note-btn';
  noteBtn.textContent = 'К заметке';
  noteBtn.title = 'Перейти в заметку';
  noteBtn.onclick = function(e) {
    e.stopPropagation();
    openEditor(item.note);
  };
  row.appendChild(noteBtn);

  return row;
}

async function renderDocsDirectory(filter) {
  filter = (filter !== undefined) ? filter : (document.getElementById('searchInput').value || '');
  var view = document.getElementById('docsDirectoryView');
  if (!view) return;
  view.innerHTML = '';

  var allNotes = await getAllNotes();
  var q = filter.trim().normalize('NFC').toLowerCase();

  var items = [];
  allNotes.forEach(function(note) {
    if (note.deleted || !Array.isArray(note.attachments) || note.attachments.length === 0) return;

    var ts = getNoteCreatedTimestamp(note);
    note.attachments.forEach(function(att) {
      if (!att || !att.hash) return;
      var docName = (att.name || 'Документ.pdf').normalize('NFC');
      if (q) {
        var tagsStr = (note.tags || []).join(' ');
        var haystack = (docName + ' ' + (note.title || '') + ' ' + tagsStr).normalize('NFC').toLowerCase();
        if (haystack.indexOf(q) === -1) return;
      }
      items.push({
        att: att,
        name: docName,
        note: note,
        ts: ts
      });
    });
  });

  var countEl = document.getElementById('countText');
  if (countEl) countEl.textContent = 'Документов: ' + items.length;

  // Панель переключения сортировки: По дате / По алфавиту
  var sortBar = document.createElement('div');
  sortBar.className = 'tags-sort-bar';

  var btnDate = document.createElement('button');
  btnDate.type = 'button';
  btnDate.className = 'tag-chip' + (docsSortMode === 'date' ? ' active' : '');
  btnDate.textContent = 'По дате';
  btnDate.onclick = function() {
    docsSortMode = 'date';
    localStorage.setItem('notally_docs_sort', docsSortMode);
    renderDocsDirectory();
  };

  var btnAlpha = document.createElement('button');
  btnAlpha.type = 'button';
  btnAlpha.className = 'tag-chip' + (docsSortMode === 'alpha' ? ' active' : '');
  btnAlpha.textContent = 'По алфавиту';
  btnAlpha.onclick = function() {
    docsSortMode = 'alpha';
    localStorage.setItem('notally_docs_sort', docsSortMode);
    renderDocsDirectory();
  };

  sortBar.appendChild(btnDate);
  sortBar.appendChild(btnAlpha);
  view.appendChild(sortBar);

  if (items.length === 0) {
    var empty = document.createElement('div');
    empty.style.cssText = 'text-align:center; color:var(--muted); padding:32px 12px; font-size:14px;';
    empty.textContent = 'PDF-документов пока нет';
    view.appendChild(empty);
    return;
  }

  if (docsSortMode === 'alpha') {
    items.sort(function(a, b) {
      return a.name.localeCompare(b.name, 'ru', { sensitivity: 'base' });
    });
    var listWrap = document.createElement('div');
    listWrap.className = 'docs-list';
    items.forEach(function(item) {
      listWrap.appendChild(createDocRowElement(item));
    });
    view.appendChild(listWrap);
  } else {
    items.sort(function(a, b) { return b.ts - a.ts; });
    var groupsMap = {};
    items.forEach(function(item) {
      var info = getDateGroupInfo(item.ts);
      if (!groupsMap[info.key]) {
        groupsMap[info.key] = { label: info.label, order: info.order, list: [] };
      }
      groupsMap[info.key].list.push(item);
    });

    var sortedGroups = Object.keys(groupsMap)
      .map(function(k) { return groupsMap[k]; })
      .sort(function(a, b) { return a.order - b.order; });

    sortedGroups.forEach(function(grp) {
      var sec = document.createElement('div');
      sec.className = 'notes-group';

      var header = document.createElement('div');
      header.className = 'notes-group-title';
      header.textContent = grp.label;
      sec.appendChild(header);

      var listWrap = document.createElement('div');
      listWrap.className = 'docs-list';
      grp.list.forEach(function(item) {
        listWrap.appendChild(createDocRowElement(item));
      });

      sec.appendChild(listWrap);
      view.appendChild(sec);
    });
  }
}




var selectedNoteIds = {};
var isBulkSelectMode = false;

function getSelectedNotesCount() {
  return Object.keys(selectedNoteIds).length;
}

function updateBulkActionBar() {
  var bar = document.getElementById('bulkActionBar');
  var countEl = document.getElementById('bulkCountText');
  var delBtn = document.getElementById('bulkDeleteBtn');
  var count = getSelectedNotesCount();

  if (count === 0) {
    isBulkSelectMode = false;
    if (bar) bar.style.display = 'none';
  } else {
    isBulkSelectMode = true;
    if (bar) bar.style.display = 'flex';
    if (countEl) countEl.textContent = 'Выбрано: ' + count;
    if (delBtn) {
      delBtn.textContent = (currentScreen === 'trash') ? 'Стереть навсегда' : 'Удалить';
    }
  }

  document.querySelectorAll('#notesGrid .card').forEach(function(cardEl) {
    var nid = cardEl.dataset.noteId;
    cardEl.classList.toggle('bulk-selected', !!(nid && selectedNoteIds[nid]));
  });
}

function clearBulkSelection() {
  selectedNoteIds = {};
  isBulkSelectMode = false;
  updateBulkActionBar();
}

function toggleNoteSelection(noteId) {
  if (!noteId) return;
  if (selectedNoteIds[noteId]) {
    delete selectedNoteIds[noteId];
  } else {
    selectedNoteIds[noteId] = true;
  }
  updateBulkActionBar();
}

function selectAllVisibleNotes() {
  document.querySelectorAll('#notesGrid .card').forEach(function(cardEl) {
    var nid = cardEl.dataset.noteId;
    if (nid) selectedNoteIds[nid] = true;
  });
  updateBulkActionBar();
}


async function deleteSelectedNotesBulk() {
  var ids = Object.keys(selectedNoteIds);
  if (ids.length === 0) return;

  var isTrashScreen = (currentScreen === 'trash');
  var confirmMsg = isTrashScreen
    ? ('Стереть навсегда выбранные заметки (' + ids.length + ' шт.) и их файлы без возможности восстановления?')
    : ('Удалить в Корзину выбранные заметки (' + ids.length + ' шт.)?');
  var okLabel = isTrashScreen ? 'Стереть навсегда' : 'В Корзину';

  var ok = (typeof appConfirm === 'function')
    ? await appConfirm(confirmMsg, okLabel)
    : window.confirm(confirmMsg);
  if (!ok) return;
  

  var allNotes = await getAllNotes();
  var notesMap = {};
  allNotes.forEach(function(n) { notesMap[n.id] = n; });

  for (var i = 0; i < ids.length; i++) {
    var id = ids[i];
    var note = notesMap[id];
    if (!note) continue;

    if (isTrashScreen) {
      var imgs = (note.images || []).slice();
      for (var j = 0; j < imgs.length; j++) {
        await deleteLocalImage(imgs[j]);
      }
      var atts = (note.attachments || []).slice();
      for (var a = 0; a < atts.length; a++) {
        if (atts[a] && atts[a].hash) await deleteLocalImage(atts[a].hash);
      }
      await saveLocalNote({
        id: id,
        title: '',
        body: '',
        tags: [],
        links: [],
        images: [],
        attachments: [],
        color: '#ffffff',
        pinned: false,
        archived: false,
        deleted: true,
        purged: true,
        updatedAt: Date.now()
      });
      if (typeof removeBacklinksToNote === 'function') await removeBacklinksToNote(id);
    } else {
      note.deleted = true;
      note.archived = false;
      note.pinned = false;
      note.updatedAt = Date.now();
      await saveLocalNote(note);
      if (typeof removeBacklinksToNote === 'function') await removeBacklinksToNote(id);
    }
  }

  clearBulkSelection();
  await renderNotes();
  if (typeof updateMenuBadges === 'function') await updateMenuBadges();
  if (typeof updateNotesBadge === 'function') await updateNotesBadge();
  if (typeof updateTasksBadge === 'function') await updateTasksBadge();
  if (typeof updatePhotosBadge === 'function') await updatePhotosBadge();
  if (typeof updateDocsBadge === 'function') await updateDocsBadge();
  if (typeof scheduleSync === 'function') scheduleSync();
  setStatus(isTrashScreen ? ('Стерто навсегда: ' + ids.length) : ('Перемещено в корзину: ' + ids.length));
}

// Гарантированная обработка кликов по кнопкам панели массового выделения
document.addEventListener('click', function(e) {
  var target = e.target && e.target.closest ? e.target.closest('#bulkCancelBtn, #bulkSelectAllBtn, #bulkColorBtn, #bulkArchiveBtn, #bulkDeleteBtn') : null;
  if (!target) return;
  e.preventDefault();
  e.stopPropagation();

  if (target.id === 'bulkCancelBtn') clearBulkSelection();
  else if (target.id === 'bulkSelectAllBtn') selectAllVisibleNotes();
  else if (target.id === 'bulkColorBtn') toggleBulkColorPicker();
  else if (target.id === 'bulkArchiveBtn') archiveSelectedNotesBulk();
  else if (target.id === 'bulkDeleteBtn') deleteSelectedNotesBulk();
});




function updateBulkActionBar() {
  var bar = document.getElementById('bulkActionBar');
  var countEl = document.getElementById('bulkCountText');
  var delBtn = document.getElementById('bulkDeleteBtn');
  var archBtn = document.getElementById('bulkArchiveBtn');
  var count = getSelectedNotesCount();

  if (count === 0) {
    isBulkSelectMode = false;
    if (bar) bar.style.display = 'none';
    var picker = document.getElementById('bulkColorPicker');
    if (picker) picker.classList.remove('open');
  } else {
    isBulkSelectMode = true;
    if (bar) bar.style.display = 'flex';
    if (countEl) countEl.textContent = 'Выбрано: ' + count;
    if (archBtn) {
      archBtn.style.display = (currentScreen === 'trash') ? 'none' : '';
      archBtn.textContent = (currentScreen === 'archive') ? 'Из архива' : 'Архив';
    }
    if (delBtn) {
      delBtn.textContent = (currentScreen === 'trash') ? 'Стереть навсегда' : 'Удалить';
    }
  }

  document.querySelectorAll('#notesGrid .card').forEach(function(cardEl) {
    var nid = cardEl.dataset.noteId;
    cardEl.classList.toggle('bulk-selected', !!(nid && selectedNoteIds[nid]));
  });
}

function clearBulkSelection() {
  selectedNoteIds = {};
  isBulkSelectMode = false;
  var picker = document.getElementById('bulkColorPicker');
  if (picker) picker.classList.remove('open');
  updateBulkActionBar();
}

async function archiveSelectedNotesBulk() {
  var ids = Object.keys(selectedNoteIds);
  if (ids.length === 0) return;

  var unarchive = (currentScreen === 'archive');
  var allNotes = await getAllNotes();
  var notesMap = {};
  allNotes.forEach(function(n) { notesMap[n.id] = n; });

  for (var i = 0; i < ids.length; i++) {
    var note = notesMap[ids[i]];
    if (!note || note.deleted) continue;
    note.archived = !unarchive;
    if (!unarchive) note.pinned = false;
    note.updatedAt = Date.now();
    await saveLocalNote(note);
  }

  clearBulkSelection();
  await renderNotes();
  if (typeof updateMenuBadges === 'function') await updateMenuBadges();
  if (typeof updateNotesBadge === 'function') await updateNotesBadge();
  if (typeof scheduleSync === 'function') scheduleSync();
  setStatus(unarchive ? ('Возвращено из архива: ' + ids.length) : ('Перемещено в архив: ' + ids.length));
}

function toggleBulkColorPicker() {
  var picker = document.getElementById('bulkColorPicker');
  if (!picker) return;
  if (picker.classList.contains('open')) {
    picker.classList.remove('open');
    return;
  }

  picker.innerHTML = '';
  var palette = (typeof CARD_COLORS !== 'undefined') ? CARD_COLORS : ['#ffffff', '#f28b82', '#fbbc04', '#fff475', '#ccff90', '#a7ffeb', '#cbf0f8', '#aecbfa', '#d7aefb', '#fdcfe8', '#e6c9a8', '#e8eaed'];
  palette.forEach(function(hex) {
    var dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'color-dot';
    dot.style.backgroundColor = (typeof resolveCardColor === 'function') ? resolveCardColor(hex) : hex;
    dot.onclick = function() {
      applyColorToSelectedNotes(hex);
    };
    picker.appendChild(dot);
  });
  picker.classList.add('open');
}

async function applyColorToSelectedNotes(hexColor) {
  var ids = Object.keys(selectedNoteIds);
  if (ids.length === 0) return;

  var allNotes = await getAllNotes();
  var notesMap = {};
  allNotes.forEach(function(n) { notesMap[n.id] = n; });

  for (var i = 0; i < ids.length; i++) {
    var note = notesMap[ids[i]];
    if (!note) continue;
    note.color = hexColor;
    note.updatedAt = Date.now();
    await saveLocalNote(note);
  }

  clearBulkSelection();
  await renderNotes();
  if (typeof scheduleSync === 'function') scheduleSync();
  setStatus('Цвет обновлён (' + ids.length + ')');
}

