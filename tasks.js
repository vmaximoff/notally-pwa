var currentScreen = 'notes'; // 'notes' | 'tasks'

var MONTH_NAMES_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

function getTaskGroupInfo(timestamp) {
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





async function renderTasksScreen() {
  var container = document.getElementById('tasksView');
  if (!container) return;
  container.innerHTML = '';

  var searchEl = document.getElementById('searchInput');
  var query = searchEl ? searchEl.value.trim().toLowerCase() : '';

  var allNotes = await getAllNotes();
  var datedTasks = [];
  var undatedTasks = [];

  allNotes.forEach(function(note) {
    if (note.deleted || note.archived || !note.body) return;

    var lines = note.body.split('\n');
    lines.forEach(function(line, lineIdx) {
      if (line.indexOf('[ ] ') === 0) {
        var rawTask = line.slice(4).trim();
        var cleanTask = formatCardLineText(rawTask);
        if (!cleanTask) return;
        if (query) {
          var hay = (cleanTask + ' ' + (note.title || '') + ' ' + (note.tags || []).join(' ')).toLowerCase();
          if (hay.indexOf(query) === -1) return;
        }

        var effectiveDue = (typeof extractInlineDueDate === 'function')
          ? extractInlineDueDate(rawTask, note.dueDate)
          : (note.dueDate || '');

        var taskObj = {
          note: note,
          lineIdx: lineIdx,
          text: cleanTask,
          updatedAt: note.updatedAt || 0,
          dueDate: effectiveDue
        };

        if (effectiveDue) {
          datedTasks.push(taskObj);
        } else {
          undatedTasks.push(taskObj);
        }
      }
    });
  });

  var totalOpen = datedTasks.length + undatedTasks.length;
  var countEl = document.getElementById('countText');
  if (countEl && currentScreen === 'tasks') {
    countEl.textContent = 'Задач: ' + totalOpen;
  }

  if (totalOpen === 0) {
    container.innerHTML = '<div style="text-align:center; color:var(--muted); padding:36px 16px; font-size:15px;">Нет открытых задач</div>';
    return;
  }

  function appendSectionHeader(text) {
    var h = document.createElement('div');
    h.className = 'tasks-major-heading';
    h.textContent = text;
    container.appendChild(h);
  }

  // Хелпер отрисовки одной группы задач (переиспользуется для обоих блоков)
  function renderTaskGroupBlock(grpTitle, items) {
    var sec = document.createElement('div');
    sec.className = 'task-group';

    var title = document.createElement('div');
    title.className = 'task-group-title';
    title.textContent = grpTitle + ' (' + items.length + ')';
    sec.appendChild(title);

    items.forEach(function(task) {
      var row = document.createElement('div');
      row.className = 'task-item';

      var cb = document.createElement('input');
      cb.type = 'checkbox';

      var editable = (typeof window.canEditSharedNote === 'function') ? window.canEditSharedNote(task.note) : true;
      cb.disabled = !editable;
      if (!editable) {
        cb.title = 'Делегировано: ' + (task.note.assignee || '');
      }

      cb.onchange = async function() {
        if (!editable) return;
        row.classList.add('done');
        var lines = task.note.body.split('\n');
        if (lines[task.lineIdx] && lines[task.lineIdx].indexOf('[ ] ') === 0) {
          lines[task.lineIdx] = '[x] ' + lines[task.lineIdx].slice(4);
          task.note.body = lines.join('\n');
          task.note.updatedAt = Date.now();
          await saveLocalNote(task.note);
          scheduleSync();
        }
        setTimeout(function() {
          renderTasksScreen();
          updateTasksBadge();
        }, 350);
      };

      var textWrap = document.createElement('div');
      textWrap.className = 'task-item-content';
      textWrap.style.cursor = 'pointer';
      textWrap.onclick = function() { openEditor(task.note); };

      var txt = document.createElement('div');
      txt.className = 'task-item-text';
      txt.textContent = task.text;
      textWrap.appendChild(txt);

      var meta = document.createElement('div');
      meta.className = 'task-item-note';
      meta.textContent = task.note.title || 'Без заголовка';

      if (task.dueDate && typeof formatDueDateBadge === 'function') {
        var dInfo = formatDueDateBadge(task.dueDate, false);
        if (dInfo) {
          var dSpan = document.createElement('span');
          dSpan.className = 'card-due-badge due-' + dInfo.state;
          dSpan.style.marginLeft = '6px';
          dSpan.innerHTML = dInfo.svg + '<span>' + dInfo.text + '</span>';
          meta.appendChild(dSpan);
        }
      }

      textWrap.appendChild(meta);
      row.appendChild(cb);
      row.appendChild(textWrap);
      sec.appendChild(row);
    });

    container.appendChild(sec);
  }

  // БЛОК 1: ЗАДАЧИ (со сроками — Просрочено, На сегодня, На завтра, Предстоящие)
  if (datedTasks.length > 0) {
    appendSectionHeader('ЗАДАЧИ (' + datedTasks.length + ')');
    datedTasks.sort(function(a, b) {
      return a.dueDate.localeCompare(b.dueDate) || (b.updatedAt - a.updatedAt);
    });

    var dueBuckets = {
      overdue: { label: 'Просрочено', order: 0, items: [] },
      today: { label: 'На сегодня', order: 1, items: [] },
      tomorrow: { label: 'На завтра', order: 2, items: [] },
      upcoming: { label: 'Предстоящие', order: 3, items: [] }
    };

    datedTasks.forEach(function(t) {
      var info = formatDueDateBadge(t.dueDate, false);
      var key = (info && dueBuckets[info.state]) ? info.state : 'upcoming';
      dueBuckets[key].items.push(t);
    });

    Object.keys(dueBuckets)
      .map(function(k) { return dueBuckets[k]; })
      .filter(function(b) { return b.items.length > 0; })
      .sort(function(a, b) { return a.order - b.order; })
      .forEach(function(b) {
        renderTaskGroupBlock(b.label, b.items);
      });
  }

  // БЛОК 2: СПИСКИ (без срока — в привычной группировке по дате последнего обновления)
  if (undatedTasks.length > 0) {
    if (datedTasks.length > 0) {
      appendSectionHeader('СПИСКИ (' + undatedTasks.length + ')');
    }
    undatedTasks.sort(function(a, b) { return b.updatedAt - a.updatedAt; });

    var groupsMap = {};
    undatedTasks.forEach(function(task) {
      var info = getTaskGroupInfo(task.updatedAt);
      if (!groupsMap[info.key]) {
        groupsMap[info.key] = { label: info.label, order: info.order, items: [] };
      }
      groupsMap[info.key].items.push(task);
    });

    Object.keys(groupsMap)
      .map(function(k) { return groupsMap[k]; })
      .sort(function(a, b) { return a.order - b.order; })
      .forEach(function(grp) {
        renderTaskGroupBlock(grp.label, grp.items);
      });
  }
}


    grp.items.forEach(function(task) {
      var row = document.createElement('div');
      row.className = 'task-item';

      var cb = document.createElement('input');
      cb.type = 'checkbox';

      var editable = (typeof window.canEditSharedNote === 'function') ? window.canEditSharedNote(task.note) : true;
      cb.disabled = !editable;
      if (!editable) {
        cb.title = 'Делегировано: ' + (task.note.assignee || '');
      }

      cb.onchange = async function() {
        if (!editable) return;
        row.classList.add('done');
        var lines = task.note.body.split('\n');
        if (lines[task.lineIdx] && lines[task.lineIdx].indexOf('[ ] ') === 0) {
          lines[task.lineIdx] = '[x] ' + lines[task.lineIdx].slice(4);
          task.note.body = lines.join('\n');
          task.note.updatedAt = Date.now();
          await saveLocalNote(task.note);
          scheduleSync();
        }
        setTimeout(function() {
          renderTasksScreen();
          updateTasksBadge();
        }, 350);
      };


      var bodyBox = document.createElement('div');
      bodyBox.className = 'task-item-body';
      bodyBox.onclick = function() { openEditor(task.note); };

      var textEl = document.createElement('div');
      textEl.className = 'task-item-text';
      textEl.textContent = task.text;
      bodyBox.appendChild(textEl);

           var srcEl = document.createElement('div');
      srcEl.className = 'task-item-source';
      srcEl.appendChild(document.createTextNode('↗ ' + (task.note.title || 'Без заголовка')));
      if (task.note.pinned) {
        var star = document.createElement('span');
        star.className = 'pin-star';
        star.textContent = '★';
        star.title = 'Важная заметка';
        srcEl.appendChild(star);
      }
      bodyBox.appendChild(srcEl);


      row.appendChild(cb);
      row.appendChild(bodyBox);
      sec.appendChild(row);
    });

    container.appendChild(sec);
  });
}


var tagsSortMode = 'alpha'; // 'alpha' | 'count'

async function renderTagsScreen() {
  var container = document.getElementById('tagsView');
  if (!container) return;
  container.innerHTML = '';

  var searchEl = document.getElementById('searchInput');
  var query = searchEl ? searchEl.value.trim().toLowerCase().replace(/^#+/, '') : '';

  var allNotes = await getAllNotes();
  var tagCounts = {};

  allNotes.forEach(function(n) {
    if (n.deleted) return;
    (n.tags || []).forEach(function(t) {
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    });
  });

  var allTags = Object.keys(tagCounts);
  var filtered = allTags.filter(function(t) {
    if (!query) return true;
    return t.slice(1).toLowerCase().indexOf(query) !== -1;
  });

  var countEl = document.getElementById('countText');
  if (countEl && currentScreen === 'tags' && !activeTagFilter) {
    countEl.textContent = 'Тегов: ' + filtered.length;
  }

  if (allTags.length === 0) {
    container.innerHTML = '<div style="text-align:center; color:var(--muted); padding:36px 16px; font-size:15px;">Пока нет ни одного тега</div>';
    return;
  }

  // Панель переключения сортировки
  var controls = document.createElement('div');
  controls.className = 'tags-sort-bar';

  var btnAlpha = document.createElement('button');
  btnAlpha.type = 'button';
  btnAlpha.className = 'tag-chip' + (tagsSortMode === 'alpha' ? ' active' : '');
  btnAlpha.textContent = 'По алфавиту';
  btnAlpha.onclick = function() {
    tagsSortMode = 'alpha';
    renderTagsScreen();
  };

  var btnCount = document.createElement('button');
  btnCount.type = 'button';
  btnCount.className = 'tag-chip' + (tagsSortMode === 'count' ? ' active' : '');
  btnCount.textContent = 'По популярности';
  btnCount.onclick = function() {
    tagsSortMode = 'count';
    renderTagsScreen();
  };

  controls.appendChild(btnAlpha);
  controls.appendChild(btnCount);
  container.appendChild(controls);

  if (filtered.length === 0) {
    var empty = document.createElement('div');
    empty.style.cssText = 'text-align:center; color:var(--muted); padding:24px 16px; font-size:15px;';
    empty.textContent = 'Теги не найдены';
    container.appendChild(empty);
    return;
  }

  function createTagCard(tag) {
    var item = document.createElement('div');
    item.className = 'tag-dir-item';
    item.style.cursor = 'pointer';

    var nameSpan = document.createElement('span');
    nameSpan.className = 'tag-dir-name';
    nameSpan.textContent = tag;

    var cntSpan = document.createElement('span');
    cntSpan.className = 'tag-dir-count';
    cntSpan.textContent = tagCounts[tag];

    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'tag-dir-del-btn';
    delBtn.title = 'Удалить тег из всех заметок';
    delBtn.innerHTML = '✕';
    delBtn.onclick = function(e) {
      e.stopPropagation();
      deleteTagGlobally(tag);
    };

    item.appendChild(nameSpan);
    item.appendChild(cntSpan);
    item.appendChild(delBtn);

    item.onclick = function() {
      activeTagFilter = tag;
      var sInput = document.getElementById('searchInput');
      if (sInput) sInput.value = '';
      switchScreen('tags');
    };
    return item;
  }


  if (tagsSortMode === 'count') {
    filtered.sort(function(a, b) {
      return (tagCounts[b] - tagCounts[a]) || a.localeCompare(b, 'ru');
    });
    var listWrap = document.createElement('div');
    listWrap.className = 'tags-dir-grid';
    filtered.forEach(function(tag) {
      listWrap.appendChild(createTagCard(tag));
    });
    container.appendChild(listWrap);
  } else {
    filtered.sort(function(a, b) { return a.localeCompare(b, 'ru'); });
    var groups = {};
    filtered.forEach(function(tag) {
      var firstChar = (tag.slice(1).charAt(0) || '#').toUpperCase();
      if (!groups[firstChar]) groups[firstChar] = [];
      groups[firstChar].push(tag);
    });

    Object.keys(groups).sort(function(a, b) { return a.localeCompare(b, 'ru'); }).forEach(function(letter) {
      var sec = document.createElement('div');
      sec.className = 'task-group';

      var title = document.createElement('div');
      title.className = 'task-group-title';
      title.textContent = letter;
      sec.appendChild(title);

      var grid = document.createElement('div');
      grid.className = 'tags-dir-grid';
      groups[letter].forEach(function(tag) {
        grid.appendChild(createTagCard(tag));
      });

      sec.appendChild(grid);
      container.appendChild(sec);
    });
  }
}


async function updateMenuBadges() {
  var all = await getAllNotes();

  var openTasksCount = 0;
  var importantCount = 0;
  var archiveCount = 0;
  var trashCount = 0;
  var uniqueTags = {};

  all.forEach(function(note) {
    if (note.deleted) {
      if (!note.purged) trashCount++;
      return;
    }
    if (note.archived) {
      archiveCount++;
      (note.tags || []).forEach(function(t) { uniqueTags[t] = true; });
      return;
    }
    if (note.pinned) importantCount++;
    (note.tags || []).forEach(function(t) { uniqueTags[t] = true; });

    var lines = (note.body || '').split('\n');
    lines.forEach(function(line) {
      if (line.indexOf('[ ] ') === 0) openTasksCount++;
    });
  });

  var tBadge = document.getElementById('tasksBadge');
  if (tBadge) tBadge.textContent = openTasksCount > 0 ? openTasksCount : '';

  var iBadge = document.getElementById('importantBadge');
  if (iBadge) iBadge.textContent = importantCount > 0 ? importantCount : '';

  var tagsBadge = document.getElementById('tagsCountBadge');
  var tagsTotal = Object.keys(uniqueTags).length;
  if (tagsBadge) tagsBadge.textContent = tagsTotal > 0 ? tagsTotal : '';

  var archBadge = document.getElementById('archiveBadge');
  if (archBadge) archBadge.textContent = archiveCount > 0 ? archiveCount : '';

  var trBadge = document.getElementById('trashBadge');
  if (trBadge) trBadge.textContent = trashCount > 0 ? trashCount : '';
}




var updateTasksBadge = updateMenuBadges;


async function switchScreen(screen) {
    if (typeof clearBulkSelection === 'function') clearBulkSelection();

  if (typeof saveCurrentNoteSilently === 'function') {
    await saveCurrentNoteSilently();
  }
  currentNote = null;
  var editorModal = document.getElementById('editorModal');
  if (editorModal) editorModal.classList.remove('open');
  if (typeof highlightActiveCard === 'function') highlightActiveCard();

  if (screen !== 'graph' && typeof stopGraphLoop === 'function') {
    stopGraphLoop();
  }

  currentScreen = screen;

  var menuNotes = document.getElementById('menuNotesBtn');
  var menuImp = document.getElementById('menuImportantBtn');
  var menuTasks = document.getElementById('menuTasksBtn');
  var menuTags = document.getElementById('menuTagsBtn');
  var menuPhotos = document.getElementById('menuPhotosBtn');
  var menuDocs = document.getElementById('menuDocsBtn');
  var menuGraph = document.getElementById('menuGraphBtn');
  var menuArchive = document.getElementById('menuArchiveBtn');
  var menuTrash = document.getElementById('menuTrashBtn');

  if (menuNotes) menuNotes.classList.toggle('active', screen === 'notes');
  if (menuImp) menuImp.classList.toggle('active', screen === 'important');
  if (menuTasks) menuTasks.classList.toggle('active', screen === 'tasks');
  if (menuTags) menuTags.classList.toggle('active', screen === 'tags');
  if (menuPhotos) menuPhotos.classList.toggle('active', screen === 'photos');
  if (menuDocs) menuDocs.classList.toggle('active', screen === 'docs');
  if (menuGraph) menuGraph.classList.toggle('active', screen === 'graph');
  if (menuArchive) menuArchive.classList.toggle('active', screen === 'archive');
  if (menuTrash) menuTrash.classList.toggle('active', screen === 'trash');

  var grid = document.getElementById('notesGrid');
  var tasksView = document.getElementById('tasksView');
  var tagsView = document.getElementById('tagsView');
  var photosView = document.getElementById('photosGalleryView');
  var docsView = document.getElementById('docsDirectoryView');
  var graphView = document.getElementById('graphView');
  var viewBtn = document.getElementById('viewToggleBtn');
  var addBtn = document.getElementById('addNoteBtn');
  var headerTitle = document.getElementById('headerTitle');
  var searchInput = document.getElementById('searchInput');
  var menuBtn = document.getElementById('menuBtn');
  var backToTagsBtn = document.getElementById('backToTagsBtn');

  if (screen !== 'tags') {
    activeTagFilter = '';
  }

  var showBackBtn = (screen === 'tags' && !!activeTagFilter);
  if (menuBtn) menuBtn.style.display = showBackBtn ? 'none' : '';
  if (backToTagsBtn) backToTagsBtn.style.display = showBackBtn ? '' : 'none';

  if (screen === 'tasks') {
    if (headerTitle) headerTitle.textContent = 'Мои задачи';
    if (grid) grid.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (photosView) photosView.style.display = 'none';
    if (docsView) docsView.style.display = 'none';
    if (graphView) graphView.style.display = 'none';
    if (tasksView) tasksView.style.display = 'block';
    if (viewBtn) viewBtn.style.display = 'none';
    if (addBtn) addBtn.style.display = 'none';
    if (searchInput) searchInput.placeholder = 'Поиск по задачам...';
    await renderTasksScreen();
  } else if (screen === 'tags' && !activeTagFilter) {
    if (headerTitle) headerTitle.textContent = 'Теги';
    if (grid) grid.style.display = 'none';
    if (tasksView) tasksView.style.display = 'none';
    if (photosView) photosView.style.display = 'none';
    if (docsView) docsView.style.display = 'none';
    if (graphView) graphView.style.display = 'none';
    if (tagsView) tagsView.style.display = 'block';
    if (viewBtn) viewBtn.style.display = 'none';
    if (addBtn) addBtn.style.display = 'none';
    if (searchInput) searchInput.placeholder = 'Поиск по тегам...';
    await renderTagsScreen();
  } else if (screen === 'tags' && activeTagFilter) {
    if (headerTitle) headerTitle.textContent = activeTagFilter;
    if (tasksView) tasksView.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (photosView) photosView.style.display = 'none';
    if (docsView) docsView.style.display = 'none';
    if (graphView) graphView.style.display = 'none';
    if (grid) grid.style.display = 'flex';
    if (viewBtn) viewBtn.style.display = '';
    if (addBtn) addBtn.style.display = '';
    if (searchInput) searchInput.placeholder = 'Поиск в ' + activeTagFilter + '...';
    await renderNotes();
  } else if (screen === 'photos') {
    if (headerTitle) headerTitle.textContent = 'Фото';
    if (grid) grid.style.display = 'none';
    if (tasksView) tasksView.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (docsView) docsView.style.display = 'none';
    if (graphView) graphView.style.display = 'none';
    if (photosView) photosView.style.display = 'flex';
    if (viewBtn) viewBtn.style.display = 'none';
    if (addBtn) addBtn.style.display = 'none';
    if (searchInput) searchInput.placeholder = 'Поиск по фото (заметки и #теги)...';
    if (typeof renderPhotosGallery === 'function') await renderPhotosGallery();
  } else if (screen === 'docs') {
    if (headerTitle) headerTitle.textContent = 'Документы';
    if (grid) grid.style.display = 'none';
    if (tasksView) tasksView.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (photosView) photosView.style.display = 'none';
    if (graphView) graphView.style.display = 'none';
    if (docsView) docsView.style.display = 'flex';
    if (viewBtn) viewBtn.style.display = 'none';
    if (addBtn) addBtn.style.display = 'none';
    if (searchInput) searchInput.placeholder = 'Поиск по PDF и заметкам...';
    if (typeof renderDocsDirectory === 'function') await renderDocsDirectory();
  } else if (screen === 'graph') {
    if (headerTitle) headerTitle.textContent = 'Карта связей';
    if (grid) grid.style.display = 'none';
    if (tasksView) tasksView.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (photosView) photosView.style.display = 'none';
    if (docsView) docsView.style.display = 'none';
    if (graphView) graphView.style.display = 'block';
    if (viewBtn) viewBtn.style.display = 'none';
    if (addBtn) addBtn.style.display = 'none';
    if (searchInput) searchInput.placeholder = 'Найти узел на карте...';
    if (typeof renderGraphScreen === 'function') await renderGraphScreen();
  } else if (screen === 'important') {
    if (headerTitle) headerTitle.textContent = 'Важные';
    if (tasksView) tasksView.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (photosView) photosView.style.display = 'none';
    if (docsView) docsView.style.display = 'none';
    if (graphView) graphView.style.display = 'none';
    if (grid) grid.style.display = 'flex';
    if (viewBtn) viewBtn.style.display = '';
    if (addBtn) addBtn.style.display = '';
    if (searchInput) searchInput.placeholder = 'Поиск по важным...';
    await renderNotes();
  } else if (screen === 'archive') {
    if (headerTitle) headerTitle.textContent = 'Архив';
    if (tasksView) tasksView.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (photosView) photosView.style.display = 'none';
    if (docsView) docsView.style.display = 'none';
    if (graphView) graphView.style.display = 'none';
    if (grid) grid.style.display = 'flex';
    if (viewBtn) viewBtn.style.display = '';
    if (addBtn) addBtn.style.display = 'none';
    if (searchInput) searchInput.placeholder = 'Поиск в архиве...';
    await renderNotes();
  } else if (screen === 'trash') {
    if (headerTitle) headerTitle.textContent = 'Корзина';
    if (tasksView) tasksView.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (photosView) photosView.style.display = 'none';
    if (docsView) docsView.style.display = 'none';
    if (graphView) graphView.style.display = 'none';
    if (grid) grid.style.display = 'flex';
    if (viewBtn) viewBtn.style.display = '';
    if (addBtn) addBtn.style.display = 'none';
    if (searchInput) searchInput.placeholder = 'Поиск в корзине...';
    await renderNotes();
  } else {
    if (headerTitle) headerTitle.textContent = 'Все заметки';
    if (tasksView) tasksView.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (photosView) photosView.style.display = 'none';
    if (docsView) docsView.style.display = 'none';
    if (graphView) graphView.style.display = 'none';
    if (grid) grid.style.display = 'flex';
    if (viewBtn) viewBtn.style.display = '';
    if (addBtn) addBtn.style.display = '';
    if (searchInput) searchInput.placeholder = 'Поиск по заметкам и #тегам';
    await renderNotes();
  }
}



async function updatePhotosBadge() {
  var badge = document.getElementById('photosNavBadge');
  if (!badge) return;
  var all = await getAllNotes();
  var totalPhotos = 0;
  all.forEach(function(n) {
    if (!n.deleted && Array.isArray(n.images)) {
      totalPhotos += n.images.length;
    }
  });
  badge.textContent = totalPhotos > 0 ? String(totalPhotos) : '';
}


async function updateDocsBadge() {
  var badge = document.getElementById('docsNavBadge');
  if (!badge) return;
  var all = await getAllNotes();
  var totalDocs = 0;
  all.forEach(function(n) {
    if (!n.deleted && Array.isArray(n.attachments)) {
      totalDocs += n.attachments.length;
    }
  });
  badge.textContent = totalDocs > 0 ? String(totalDocs) : '';
}


async function updateNotesBadge() {
  var badge = document.getElementById('notesNavBadge');
  if (!badge) return;
  var all = await getAllNotes();
  var activeCount = 0;
  all.forEach(function(n) {
    if (!n.deleted && !n.archived) {
      activeCount++;
    }
  });
  badge.textContent = activeCount > 0 ? String(activeCount) : '';
}



async function deleteTagGlobally(tagToRemove) {
  if (!tagToRemove) return;
  var allNotes = await getAllNotes();
  var affected = allNotes.filter(function(n) {
    return !n.purged && Array.isArray(n.tags) && n.tags.indexOf(tagToRemove) !== -1;
  });

  var msg = 'Удалить тег ' + tagToRemove + ' из всех заметок (' + affected.length + ' шт.)? Сами заметки не удалятся.';
  var ok = (typeof appConfirm === 'function')
    ? await appConfirm(msg, 'Удалить тег')
    : window.confirm(msg);
  if (!ok) return;

  for (var i = 0; i < affected.length; i++) {
    var note = affected[i];
    note.tags = note.tags.filter(function(t) { return t !== tagToRemove; });
    note.updatedAt = Date.now();
    await saveLocalNote(note);
  }

  if (typeof renderTagsScreen === 'function') await renderTagsScreen();
  if (typeof scheduleSync === 'function') scheduleSync();
  setStatus('Тег ' + tagToRemove + ' удалён (' + affected.length + ')');
}
