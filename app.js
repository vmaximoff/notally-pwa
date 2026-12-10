window.swRegistration = null;

function revealUpdateMenuButton() {
  var btn = document.getElementById('menuUpdateAppBtn');
  if (btn) btn.style.display = 'flex';
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(function(reg) {
    window.swRegistration = reg;

    if (reg.waiting) {
      revealUpdateMenuButton();
    }

    reg.addEventListener('updatefound', function() {
      var newWorker = reg.installing;
      if (!newWorker) return;
      newWorker.addEventListener('statechange', function() {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          revealUpdateMenuButton();
        }
      });
    });

    reg.update().catch(function() {});
  }).catch(function() {});
}


if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(function() {});
}

applyTheme();
applyViewMode();
bindUIEvents();


async function handleLaunchParams() {
  var params = new URLSearchParams(window.location.search);
  var action = params.get('action');
  var sharedTitle = (params.get('title') || '').trim();
  var sharedText = (params.get('text') || '').trim();
  var sharedUrl = (params.get('url') || '').trim();

  var hasShare = !!(sharedTitle || sharedText || sharedUrl);
  if (!action && !hasShare) return;

  // Очищаем параметры из URL, чтобы при обновлении страницы они не сработали повторно
  history.replaceState(null, '', window.location.pathname);

  if (hasShare) {
    var bodyParts = [];
    if (sharedText) bodyParts.push(sharedText);
    if (sharedUrl && sharedText.indexOf(sharedUrl) === -1) {
      bodyParts.push(sharedUrl);
    }
    await openEditor(null);
    if (sharedTitle) {
      document.getElementById('noteTitle').value = sharedTitle;
    }
    if (bodyParts.length > 0 && typeof renderEditorBlocks === 'function') {
      renderEditorBlocks(bodyParts.join('\n'));
    }
    return;
  }

  if (action === 'new') {
    await openEditor(null);
  } else if (action === 'tasks' && typeof switchScreen === 'function') {
    switchScreen('tasks');
  } else if (action === 'important' && typeof switchScreen === 'function') {
    switchScreen('important');
  }
}

initDB().then(async function() {
  await renderNotes();
  if (typeof updateMenuBadges === 'function') await updateMenuBadges();
  await handleLaunchParams();
  syncWithGitHub();
});



// Перехват системного жеста "Назад" (Android / iOS)
(function initBackGestureHandler() {
  // Создаём базовую запись в истории, чтобы первый свайп "Назад" не закрывал PWA
  history.pushState({ jotallyRoot: true }, '');

  window.addEventListener('popstate', async function() {
    // Сразу восстанавливаем буферную запись в истории
    history.pushState({ jotallyRoot: true }, '');

    // 1. Если открыт лайтбокс фото — закрываем его
    var lb = document.getElementById('lightboxModal');
    if (lb && lb.classList.contains('open')) {
      lb.classList.remove('open');
      return;
    }

    // 2. Если открыто боковое меню — закрываем его
    var drawer = document.getElementById('sideDrawer');
    if (drawer && drawer.classList.contains('open')) {
      if (typeof closeDrawer === 'function') closeDrawer();
      return;
    }

    // 3. Если открыта любая модалка (настройки, удаление, пароль) — закрываем её
    var openConfirm = document.querySelector('.confirm-overlay.open, #settingsModal.open');
    if (openConfirm) {
      openConfirm.classList.remove('open');
      return;
    }

    // 4. Если на мобильном открыт редактор заметки — сохраняем и закрываем его
    var editor = document.getElementById('editorModal');
    if (editor && editor.classList.contains('open') && window.innerWidth < 900) {
      if (typeof saveAndCloseEditor === 'function') await saveAndCloseEditor();
      return;
    }

    // 5. Если открыт фильтр по тегу — возвращаемся в каталог тегов
    if (currentScreen === 'tags' && activeTagFilter) {
      activeTagFilter = '';
      if (typeof switchScreen === 'function') await switchScreen('tags');
      return;
    }

    // 6. Если открыт любой раздел кроме "Все заметки" — возвращаемся на главный экран
    if (currentScreen !== 'notes') {
      if (typeof switchScreen === 'function') await switchScreen('notes');
    }
  });
})();

