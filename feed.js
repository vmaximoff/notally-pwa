function formatCardLineText(rawText) {
  return (rawText || '').replace(/\[\[(note_[a-zA-Z0-9_]+)\|([^\]]+)\]\]/g, '↗ $2');
}


var isTagsExpanded = false;

function renderTagsBar(allNotes) {
  var bar = document.getElementById('tagsBar');
  if (!bar) return;
  bar.innerHTML = '';

  var tagCounts = {};
  allNotes.forEach(function(n) {
    if (n.deleted) return;
    (n.tags || []).forEach(function(t) {
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    });
  });

  var tagSet = Object.keys(tagCounts);
  if (tagSet.length === 0) return;

  // Сортируем по популярности, а выбранный тег ставим первым
  tagSet.sort(function(a, b) {
    if (a === activeTagFilter) return -1;
    if (b === activeTagFilter) return 1;
    return tagCounts[b] - tagCounts[a];
  });

  var allChip = document.createElement('div');
  allChip.className = 'tag-chip' + (activeTagFilter === '' ? ' active' : '');
  allChip.textContent = 'Все';
  allChip.onclick = function() {
    activeTagFilter = '';
    renderNotes(document.getElementById('searchInput').value);
  };
  bar.appendChild(allChip);

  var LIMIT = 12;
  var visibleTags = isTagsExpanded ? tagSet : tagSet.slice(0, LIMIT);

  visibleTags.forEach(function(tag) {
    var chip = document.createElement('div');
    chip.className = 'tag-chip' + (activeTagFilter === tag ? ' active' : '');
    chip.textContent = tag;
    chip.onclick = function() {
      activeTagFilter = (activeTagFilter === tag) ? '' : tag;
      renderNotes(document.getElementById('searchInput').value);
    };
    bar.appendChild(chip);
  });

  if (tagSet.length > LIMIT) {
    var moreBtn = document.createElement('div');
    moreBtn.className = 'tag-chip';
    moreBtn.style.fontWeight = '600';
    moreBtn.textContent = isTagsExpanded ? 'Свернуть' : '+' + (tagSet.length - LIMIT) + ' ещё';
    moreBtn.onclick = function() {
      isTagsExpanded = !isTagsExpanded;
      renderTagsBar(allNotes);
    };
    bar.appendChild(moreBtn);
  }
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
      span.textContent = formatCardLineText(line.slice(4));
      row.appendChild(cb);
      row.appendChild(span);
      container.appendChild(row);
    } else if (line.indexOf('- ') === 0) {
      var brow = document.createElement('div');
      brow.className = 'card-li';
      brow.textContent = '• ' + formatCardLineText(line.slice(2));
      container.appendChild(brow);
    } else {
      var p = document.createElement('div');
      p.textContent = formatCardLineText(line);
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
  card.style.backgroundColor = resolveCardColor(note.color);
  if (isPastelDarkCard(note.color)) card.classList.add('eink-pastel');

  card.onclick = function() { openEditor(note); };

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
    if (note.pinned) {
      var star = document.createElement('span');
      star.className = 'pin-star';
      star.textContent = '★';
      star.title = 'Важная заметка';
      dEl.appendChild(star);
    }
    dEl.appendChild(document.createTextNode(formatEditDate(note.updatedAt)));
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
  renderTagsBar(all);

  var q = filter.trim().toLowerCase();
  
  var visible = all
    .filter(function(n) {
      if (currentScreen === 'trash') {
        return !!n.deleted && !n.purged;
      }
      return !n.deleted;
    })
    .filter(function(n) {
      if (currentScreen === 'important' && !n.pinned) return false;
      if (activeTagFilter && (n.tags || []).indexOf(activeTagFilter) === -1) return false;
      if (!q) return true;
      var tagsStr = (n.tags || []).join(' ');
      var haystack = ((n.title || '') + ' ' + (n.body || '') + ' ' + tagsStr).toLowerCase();
      return haystack.indexOf(q) !== -1;
    })
    .sort(function(a, b) { return b.updatedAt - a.updatedAt; });

  var countLabel = (currentScreen === 'important')
    ? 'Важных: '
    : (currentScreen === 'trash' ? 'В корзине: ' : 'Заметок: ');
  document.getElementById('countText').textContent = countLabel + visible.length;



  document.getElementById('countText').textContent = 'Заметок: ' + visible.length;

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

