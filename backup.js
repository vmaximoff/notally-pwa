async function exportBackup() {
  setStatus('Подготовка бэкапа...');
  try {
    var allNotes = await getAllNotes();
    var activeNotes = allNotes.filter(function(n) { return !n.deleted; });

    var uniqueHashes = {};
    activeNotes.forEach(function(n) {
      (n.images || []).forEach(function(h) { uniqueHashes[h] = true; });
    });

    var imagesMap = {};
    var hashes = Object.keys(uniqueHashes);
    for (var i = 0; i < hashes.length; i++) {
      var h = hashes[i];
      var imgObj = await getLocalImage(h);
      if (imgObj && imgObj.base64) {
        imagesMap[h] = imgObj.base64;
      }
    }

    var payload = {
      app: 'Jotally',
      version: 1,
      exportedAt: Date.now(),
      notes: activeNotes,
      images: imagesMap
    };

    var jsonStr = JSON.stringify(payload, null, 2);
    var blob = new Blob([jsonStr], { type: 'application/json' });
    var url = URL.createObjectURL(blob);

    var d = new Date();
    var yyyy = d.getFullYear();
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    var fileName = 'jotally-backup-' + yyyy + '-' + mm + '-' + dd + '.json';

    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 1000);

    setStatus('Бэкап сохранён (' + activeNotes.length + ' зам.)');
  } catch (err) {
    console.error(err);
    setStatus('Ошибка экспорта: ' + (err.message || err));
  }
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
        var b64 = imagesMap[hash];
        if (!b64) continue;
        var existingImg = await getLocalImage(hash);
        if (!existingImg) {
          await saveLocalImage({
            hash: hash,
            base64: b64,
            dataUrl: 'data:image/webp;base64,' + b64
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
