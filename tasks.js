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
  var openTasks = [];

  allNotes.forEach(function(note) {
    if (note.deleted || !note.body) return;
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
        openTasks.push({
          note: note,
          lineIdx: lineIdx,
          text: cleanTask,
          updatedAt: note.updatedAt || 0
        });
      }
    });
  });

  openTasks.sort(function(a, b) { return b.updatedAt - a.updatedAt; });

  var countEl = document.getElementById('countText');
    if (countEl && currentScreen === 'tasks') {
    countEl.textContent = 'Задач: ' + openTasks.length;
  }

  

  if (openTasks.length === 0) {
    container.innerHTML = '<div style="text-align:center; color:var(--muted); padding:36px 16px; font-size:15px;">Нет открытых задач</div>';
    return;
  }

  var groupsMap = {};
  openTasks.forEach(function(task) {
    var info = getTaskGroupInfo(task.updatedAt);
    if (!groupsMap[info.key]) {
      groupsMap[info.key] = { label: info.label, order: info.order, items: [] };
    }
    groupsMap[info.key].items.push(task);
  });

  var sortedGroups = Object.keys(groupsMap)
    .map(function(k) { return groupsMap[k]; })
    .sort(function(a, b) { return a.order - b.order; });

  sortedGroups.forEach(function(grp) {
    var sec = document.createElement('div');
    sec.className = 'task-group';

    var title = document.createElement('div');
    title.className = 'task-group-title';
    title.textContent = grp.label + ' (' + grp.items.length + ')';
    sec.appendChild(title);

    grp.items.forEach(function(task) {
      var row = document.createElement('div');
      row.className = 'task-item';

      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.onchange = async function() {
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
    var item = document.createElement('button');
    item.type = 'button';
    item.className = 'tag-dir-item';

    var nameSpan = document.createElement('span');
    nameSpan.className = 'tag-dir-name';
    nameSpan.textContent = tag;

    var cntSpan = document.createElement('span');
    cntSpan.className = 'tag-dir-count';
    cntSpan.textContent = tagCounts[tag];

    item.appendChild(nameSpan);
    item.appendChild(cntSpan);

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
  var allNotes = await getAllNotes();

  var tagsBadge = document.getElementById('tagsCountBadge');
  if (tagsBadge) {
    var uniqueTags = {};
    allNotes.forEach(function(n) {
      if (n.deleted) return;
      (n.tags || []).forEach(function(t) { uniqueTags[t] = true; });
    });
    var totalTags = Object.keys(uniqueTags).length;
    tagsBadge.textContent = totalTags > 0 ? totalTags : '';
  }


  
  var tasksBadge = document.getElementById('tasksBadge');
  if (tasksBadge) {
    var totalTasks = 0;
    allNotes.forEach(function(n) {
      if (n.deleted || !n.body) return;
      n.body.split('\n').forEach(function(line) {
        if (line.indexOf('[ ] ') === 0 && line.slice(4).trim() !== '') totalTasks++;
      });
    });
    tasksBadge.textContent = totalTasks > 0 ? totalTasks : '';
  }

  var impBadge = document.getElementById('importantBadge');
  if (impBadge) {
    var totalImp = allNotes.filter(function(n) { return !n.deleted && n.pinned; }).length;
    impBadge.textContent = totalImp > 0 ? totalImp : '';
  }

  var trashBadge = document.getElementById('trashBadge');
  if (trashBadge) {
    var totalTrash = allNotes.filter(function(n) { return !!n.deleted && !n.purged; }).length;
    trashBadge.textContent = totalTrash > 0 ? totalTrash : '';
  }
}

var updateTasksBadge = updateMenuBadges;

function switchScreen(screen) {
  if (screen !== 'tags') {
    activeTagFilter = '';
  }
  currentScreen = screen;

  var notesGrid = document.getElementById('notesGrid');
  var tasksView = document.getElementById('tasksView');
  var tagsView = document.getElementById('tagsView');
  var viewBtn = document.getElementById('viewToggleBtn');
  var backTagsBtn = document.getElementById('backToTagsBtn');
  var fabBtn = document.getElementById('addNoteBtn');

  var mNotes = document.getElementById('menuNotesBtn');
  var mImp = document.getElementById('menuImportantBtn');
  var mTasks = document.getElementById('menuTasksBtn');
  var mTags = document.getElementById('menuTagsBtn');
  var mTrash = document.getElementById('menuTrashBtn');
  var headerTitle = document.getElementById('headerTitle');

  if (mNotes) mNotes.classList.toggle('active', screen === 'notes');
  if (mImp) mImp.classList.toggle('active', screen === 'important');
  if (mTasks) mTasks.classList.toggle('active', screen === 'tasks');
  if (mTags) mTags.classList.toggle('active', screen === 'tags');
  if (mTrash) mTrash.classList.toggle('active', screen === 'trash');

  var isTagSelected = (screen === 'tags' && !!activeTagFilter);
  if (backTagsBtn) backTagsBtn.style.display = isTagSelected ? '' : 'none';
  if (fabBtn) fabBtn.style.display = (screen === 'trash') ? 'none' : '';

  if (headerTitle) {
    if (screen === 'tasks') headerTitle.textContent = 'Мои задачи';
    else if (screen === 'important') headerTitle.textContent = 'Важное';
    else if (screen === 'trash') headerTitle.textContent = 'Корзина';
    else if (screen === 'tags') headerTitle.textContent = isTagSelected ? activeTagFilter : 'Теги';
    else headerTitle.textContent = 'Все заметки';
  }

  if (screen === 'tasks') {
    if (notesGrid) notesGrid.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (viewBtn) viewBtn.style.display = 'none';
    if (tasksView) tasksView.style.display = 'flex';
    renderTasksScreen();
  } else if (screen === 'tags' && !activeTagFilter) {
    if (notesGrid) notesGrid.style.display = 'none';
    if (tasksView) tasksView.style.display = 'none';
    if (viewBtn) viewBtn.style.display = 'none';
    if (tagsView) tagsView.style.display = 'flex';
    renderTagsScreen();
  } else {
    if (tasksView) tasksView.style.display = 'none';
    if (tagsView) tagsView.style.display = 'none';
    if (notesGrid) notesGrid.style.display = '';
    if (viewBtn) viewBtn.style.display = '';
    renderNotes();
  }
}



var updateTasksBadge = updateMenuBadges;

function switchScreen(screen) {
  currentScreen = screen;
  var notesGrid = document.getElementById('notesGrid');
  var tagsBar = document.getElementById('tagsBar');
  var tasksView = document.getElementById('tasksView');
  var viewBtn = document.getElementById('viewToggleBtn');
  var mNotes = document.getElementById('menuNotesBtn');
  var mImp = document.getElementById('menuImportantBtn');
  var mTasks = document.getElementById('menuTasksBtn');
  var headerTitle = document.getElementById('headerTitle');

  if (headerTitle) {
    if (screen === 'tasks') headerTitle.textContent = 'Мои задачи';
    else if (screen === 'important') headerTitle.textContent = 'Важное';
    else headerTitle.textContent = 'Все заметки';
  }

  if (mNotes) mNotes.classList.toggle('active', screen === 'notes');
  if (mImp) mImp.classList.toggle('active', screen === 'important');
  if (mTasks) mTasks.classList.toggle('active', screen === 'tasks');

  if (screen === 'tasks') {
    if (notesGrid) notesGrid.style.display = 'none';
    if (tagsBar) tagsBar.style.display = 'none';
    if (viewBtn) viewBtn.style.display = 'none';
    if (tasksView) tasksView.style.display = 'flex';
    renderTasksScreen();
  } else {
    if (tasksView) tasksView.style.display = 'none';
    if (notesGrid) notesGrid.style.display = '';
    if (tagsBar) tagsBar.style.display = '';
    if (viewBtn) viewBtn.style.display = '';
    renderNotes();
  }
}

