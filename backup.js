async function exportBackup() {
  setStatus('Подготовка бэкапа...');
  var allNotes = await getAllNotes();
  var activeNotes = allNotes.filter(function(n) { return !n.deleted; });

  var imagesMap = {};
  for (var i = 0; i < activeNotes.length; i++) {
    var imgs = activeNotes[i].images || [];
    for (var j = 0; j < imgs.length; j++) {
      var hash = imgs[j];
      if (!imagesMap[hash]) {
        var rec = await getLocalImage(hash);
        if (rec) imagesMap[hash] = rec;
      }
    }
  }

  var backupData = {
    app: 'Jotally PWA',
    version: 1,
    exportedAt: new Date().toISOString(),
    notes: activeNotes,
    images: imagesMap
  };

  var jsonStr = JSON.stringify(backupData, null, 2);
  var fileName = 'jotally_backup_' + new Date().toISOString().slice(0, 10) + '.json';
  var blob = new Blob([jsonStr], { type: 'application/json' });

  // На мобильных (iOS / Android) открываем системное меню "Поделиться" для выбора папки или мессенджера
  var isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if (isMobile && navigator.share && navigator.canShare) {
    try {
      var file = new File([blob], fileName, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Резервная копия Jotally',
          files: [file]
        });
        setStatus('Бэкап отправлен (' + activeNotes.length + ' заметок)');
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') {
        setStatus('Экспорт отменён');
        return;
      }
    }
  }

  // Стандартное скачивание для десктопа (и фолбэк)
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  setStatus('Бэкап сохранён в папку «Загрузки» (' + activeNotes.length + ' заметок)');
}





function importBackupFromFile(file) {
  if (!file) return;
  setStatus('Чтение файла бэкапа...');

  var reader = new FileReader();
  reader.onload = async function(e) {
    try {
      var data = JSON.parse(e.target.result);
      if (!data || !Array.isArray(data.notes)) {
        throw new Error('Неверный формат файла бэкапа');
      }

      // 1. Импортируем картинки (добавляем только те, которых ещё нет локально)
      var imagesMap = data.images || {};
      var imgHashes = Object.keys(imagesMap);
      var addedImages = 0;

      for (var i = 0; i < imgHashes.length; i++) {
        var hash = imgHashes[i];
        var entry = imagesMap[hash];
        if (!entry) continue;

        var b64 = (typeof entry === 'string') ? entry : (entry.base64 || '');
        var dUrl = (typeof entry === 'object' && entry.dataUrl)
          ? entry.dataUrl
          : (b64 ? 'data:image/webp;base64,' + b64 : '');

        if (!b64 || b64.indexOf('[object') !== -1) continue;

        var existingImg = await getLocalImage(hash);
        if (!existingImg) {
          await saveLocalImage({
            hash: hash,
            base64: b64,
            dataUrl: dUrl
          });
          addedImages++;
        }
      }


      // 2. Умное слияние заметок (побеждает более свежая updatedAt)
      var allLocal = await getAllNotes();
      var localMap = {};
      allLocal.forEach(function(n) { localMap[n.id] = n; });

      var importedCount = 0;
      var updatedCount = 0;

      for (var j = 0; j < data.notes.length; j++) {
        var incoming = data.notes[j];
        if (!incoming || !incoming.id || incoming.deleted) continue;

        var loc = localMap[incoming.id];
        if (!loc) {
          await saveLocalNote(incoming);
          importedCount++;
        } else if ((incoming.updatedAt || 0) > (loc.updatedAt || 0)) {
          await saveLocalNote(incoming);
          updatedCount++;
        }
      }

      if (typeof renderNotes === 'function') await renderNotes();
      if (currentScreen === 'tasks' && typeof renderTasksScreen === 'function') {
        await renderTasksScreen();
      }
      if (typeof updateMenuBadges === 'function') await updateMenuBadges();

      var msg = 'Импорт: +' + importedCount + ' новых, ' + updatedCount + ' обновлено';
      setStatus(msg);
      alert(msg + (addedImages > 0 ? ', фото: ' + addedImages : ''));

      if ((importedCount > 0 || updatedCount > 0) && typeof syncWithCloud === 'function') {
        syncWithCloud();
      }
    } catch (err) {
      console.error(err);
      setStatus('Ошибка импорта: ' + (err.message || err));
      alert('Не удалось импортировать бэкап: ' + (err.message || err));
    }
  };
  reader.readAsText(file);
}
