
   if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(function() {});
}
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(function() {});
}

applyTheme();
applyViewMode();
bindUIEvents();

initDB().then(async function() {
  await renderNotes();
   if (typeof updateMenuBadges === 'function') await updateMenuBadges();
  syncWithGitHub();
});


