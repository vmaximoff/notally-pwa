function openDrawer() {
  document.getElementById('sideDrawer').classList.add('open');
  document.getElementById('drawerBackdrop').classList.add('open');
}

function closeDrawer() {
  document.getElementById('sideDrawer').classList.remove('open');
  document.getElementById('drawerBackdrop').classList.remove('open');
}

function applyViewMode() {
  var grid = document.getElementById('notesGrid');
  var btn = document.getElementById('viewToggleBtn');
  if (!grid || !btn) return;
  if (viewMode === 'list') {
    grid.classList.add('list-view');
    btn.textContent = '⊞';
    btn.title = 'Вид: Карточки';
  } else {
    grid.classList.remove('list-view');
    btn.textContent = '☰';
    btn.title = 'Вид: Список';
  }
}

function applyTheme() {
  var icon = document.getElementById('themeIcon');
  var text = document.getElementById('themeText');
  if (themeMode === 'dark') {
    document.body.classList.add('dark');
    if (icon) icon.textContent = '☀️';
    if (text) text.textContent = 'Светлая тема';
  } else {
    document.body.classList.remove('dark');
    if (icon) icon.textContent = '🌙';
    if (text) text.textContent = 'Тёмная тема';
  }
}

function bindUIEvents() {
  // Форматирование и лайтбокс
  document.getElementById('btnText').onclick = function() { setActiveBlockType('text'); };
  document.getElementById('btnSubh').onclick = function() { setActiveBlockType('subh'); };
  document.getElementById('btnBullet').onclick = function() { setActiveBlockType('bullet'); };
  document.getElementById('btnCheck').onclick = function() { setActiveBlockType('check'); };

  document.getElementById('closeLightboxBtn').onclick = function() {
    document.getElementById('lightboxModal').classList.remove('open');
  };
  document.getElementById('lightboxModal').onclick = function(e) {
    if (e.target.id === 'lightboxModal') document.getElementById('lightboxModal').classList.remove('open');
  };

  // Создание, закрытие и удаление заметки
  document.getElementById('addNoteBtn').onclick = function() { openEditor(null); };
  document.getElementById('closeEditorBtn').onclick = saveAndCloseEditor;

  document.getElementById('deleteNoteBtn').onclick = function() {
    if (!currentNote) return;
    var titlePreview = document.getElementById('noteTitle').value.trim();
    document.getElementById('confirmNoteName').textContent = titlePreview
      ? 'Заметка «' + titlePreview + '» будет удалена.'
      : 'Эта заметка будет удалена.';
    document.getElementById('confirmModal').classList.add('open');
  };
  document.getElementById('cancelDeleteBtn').onclick = function() {
    document.getElementById('confirmModal').classList.remove('open');
  };
  document.getElementById('confirmModal').onclick = function(e) {
    if (e.target.id === 'confirmModal') document.getElementById('confirmModal').classList.remove('open');
  };
  document.getElementById('confirmDeleteBtn').onclick = async function() {
    document.getElementById('confirmModal').classList.remove('open');
    if (!currentNote) return;
    currentNote.deleted = true;
    currentNote.updatedAt = Date.now();
    await saveLocalNote(currentNote);
    document.getElementById('editorModal').classList.remove('open');
    await renderNotes();
    scheduleSync();
  };

  // Загрузка картинок
  document.getElementById('imageInput').onchange = async function(e) {
    var file = e.target.files[0];
    if (!file) return;
    var compressed = await compressImageToWebP(file);
    await saveLocalImage({ hash: compressed.hash, dataUrl: compressed.dataUrl, base64: compressed.base64, synced: false });
    currentNote.images.push(compressed.hash);
    await renderEditorImages();
    e.target.value = '';
  };

  // Меню, тема, вид и настройки
  document.getElementById('menuBtn').onclick = openDrawer;
  document.getElementById('closeDrawerBtn').onclick = closeDrawer;
  document.getElementById('drawerBackdrop').onclick = closeDrawer;

  document.getElementById('viewToggleBtn').onclick = function() {
    viewMode = (viewMode === 'grid') ? 'list' : 'grid';
    localStorage.setItem('notally_view', viewMode);
    applyViewMode();
  };

  document.getElementById('menuThemeBtn').onclick = function() {
    themeMode = (themeMode === 'light') ? 'dark' : 'light';
    localStorage.setItem('notally_theme', themeMode);
    applyTheme();
    renderNotes();
    closeDrawer();
  };

  document.getElementById('menuSyncBtn').onclick = function() {
    closeDrawer();
    syncWithGitHub();
  };

  document.getElementById('menuSettingsBtn').onclick = function() {
    closeDrawer();
    var cfg = getGHConfig();
    document.getElementById('ghOwner').value = cfg.owner;
    document.getElementById('ghRepo').value = cfg.repo;
    document.getElementById('ghToken').value = cfg.token;
    document.getElementById('settingsModal').classList.add('open');
  };

  document.getElementById('searchInput').oninput = function(e) { renderNotes(e.target.value); };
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
}
