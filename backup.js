// Потоковый / покусочный экспорт и импорт бэкапа (Blob chunks без ограничения на размер файла)

async function exportBackup() {
  try {
    setStatus('Подготовка резервной копии...');
    var allNotes = await getAllNotes();
    var activeNotes = allNotes.filter(function(n) { return !n.purged; });

    // Собираем уникальные хэши всех фото и PDF-вложений из заметок
    var neededHashes = [];
    var seenHashes = {};
    activeNotes.forEach(function(n) {
      (n.images || []).forEach(function(h) {
        if (h && !seenHashes[h]) {
          seenHashes[h] = true;
          neededHashes.push(h);
        }
      });
      (n.attachments || []).forEach(function(att) {
        if (att && att.hash && !seenHashes[att.hash]) {
          seenHashes[att.hash] = true;
          neededHashes.push(att.hash);
        }
      });
    });

    // Формируем массив мелких чанков для нативной сборки Blob без единой длинной строки
    var chunks = [];
    var headerObj = {
      app: 'Jotally PWA',
      version: 2,
      exportedAt: new Date().toISOString()
    };
    var headerStr = JSON.stringify(headerObj);
    // Убираем закрывающую скобку }, чтобы продолжить JSON-объект
    chunks.push(headerStr.slice(0, -1) + ',\n"notes":');
    chunks.push(JSON.stringify(activeNotes));
    chunks.push(',\n"images":{\n');

    var exportedMediaCount = 0;
    for (var i = 0; i < neededHashes.length; i++) {
      var hash = neededHashes[i];
      var imgRec = await getLocalImage(hash);
      if (!imgRec) continue;

      var b64 = (typeof imgRec.base64 === 'string' && imgRec.base64.indexOf('[object') === -1)
        ? imgRec.base64
        : (typeof imgRec.dataUrl === 'string' && imgRec.dataUrl.indexOf(',') !== -1
            ? imgRec.dataUrl.split(',')[1]
            : '');

      if (!b64 || b64.indexOf('[object') !== -1) continue;

      var prefix = (exportedMediaCount > 0) ? ',\n' : '';
      var entryObj = {
        hash: hash,
        base64: b64
      };
      if (imgRec.dataUrl && imgRec.dataUrl.indexOf('data:') === 0) {
        entryObj.dataUrl = imgRec.dataUrl;
      }
      chunks.push(prefix + JSON.stringify(hash) + ':' + JSON.stringify(entryObj));
      exportedMediaCount++;

      if (exportedMediaCount % 25 === 0) {
        setStatus('Упаковка файлов: ' + exportedMediaCount + ' из ' + neededHashes.length + '...');
      }
    }

    chunks.push('\n}\n}');

    var blob = new Blob(chunks, { type: 'application/json' });
    chunks = null; // Освобождаем ссылки на чанки

    var dateTag = new Date().toISOString().slice(0, 10);
    var fileName = 'jotally_backup_' + dateTag + '.json';

    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 10000);

    setStatus('Бэкап сохранён (' + activeNotes.length + ' заметок, ' + exportedMediaCount + ' файлов)');
  } catch (err) {
    console.error('Export backup error:', err);
    setStatus('Ошибка экспорта: ' + (err.message || err));
    alert('Ошибка создания резервной копии: ' + (err.message || err));
  }
}

// Потоковый парсер JSON-бэкапа по чанкам (выдерживает файлы > 500 МБ без падения по памяти)
async function importBackupFromFile(file) {
  if (!file) return;
  try {
    setStatus('Чтение резервной копии...');

    var CHUNK_SIZE = 2 * 1024 * 1024; // 2 МБ на один проход
    var offset = 0;
    var buffer = '';
    var stage = 'seek_notes'; // seek_notes -> read_notes -> seek_images -> read_images -> done
    var importedNotes = [];
    var addedImages = 0;

    async function readNextChunk() {
      if (offset >= file.size) return false;
      var slice = file.slice(offset, offset + CHUNK_SIZE);
      offset += slice.size;
      var text = await slice.text();
      buffer += text;
      return true;
    }

    // Вспомогательная функция поиска конца JSON-значения (массива [...] или объекта {...}) с учётом кавычек
    function findBalancedEnd(str, startIdx, openChar, closeChar) {
      var depth = 0;
      var inString = false;
      var escaped = false;
      for (var i = startIdx; i < str.length; i++) {
        var ch = str[i];
        if (inString) {
          if (escaped) {
            escaped = false;
          } else if (ch === '\\') {
            escaped = true;
          } else if (ch === '"') {
            inString = false;
          }
          continue;
        }
        if (ch === '"') {
          inString = true;
        } else if (ch === openChar) {
          depth++;
        } else if (ch === closeChar) {
          depth--;
          if (depth === 0) return i;
        }
      }
      return -1;
    }

    while (stage !== 'done') {
      if (stage === 'seek_notes') {
        var notesKeyMatch = buffer.match(/"notes"\s*:\s*\[/);
        if (notesKeyMatch) {
          var arrStart = notesKeyMatch.index + notesKeyMatch[0].length - 1;
          buffer = buffer.slice(arrStart);
          stage = 'read_notes';
        } else {
          if (buffer.length > 64) buffer = buffer.slice(-64);
          if (!(await readNextChunk())) {
            throw new Error('Не найден раздел notes в файле бэкапа');
          }
        }
      } else if (stage === 'read_notes') {
        var arrEnd = findBalancedEnd(buffer, 0, '[', ']');
        if (arrEnd !== -1) {
          var notesJsonStr = buffer.slice(0, arrEnd + 1);
          importedNotes = JSON.parse(notesJsonStr);
          buffer = buffer.slice(arrEnd + 1);
          stage = 'seek_images';
        } else {
          if (!(await readNextChunk())) {
            throw new Error('Повреждён массив заметок в файле бэкапа');
          }
        }
      } else if (stage === 'seek_images') {
        var imgKeyMatch = buffer.match(/"images"\s*:\s*\{/);
        if (imgKeyMatch) {
          var objStart = imgKeyMatch.index + imgKeyMatch[0].length;
          buffer = buffer.slice(objStart);
          stage = 'read_images';
        } else {
          if (buffer.length > 64) buffer = buffer.slice(-64);
          if (!(await readNextChunk())) {
            stage = 'done'; // Файл без секции images
          }
        }
      } else if (stage === 'read_images') {
        // Пропускаем пробелы и запятые перед очередной записью "hash": ...
        var trimMatch = buffer.match(/^[\s,]+/);
        if (trimMatch) {
          buffer = buffer.slice(trimMatch[0].length);
        }

        if (buffer.charAt(0) === '}') {
          stage = 'done';
          break;
        }

        // Ищем ключ "hash":
        var entryKeyMatch = buffer.match(/^"([^"\\]+)"\s*:\s*/);
        if (!entryKeyMatch) {
          if (!(await readNextChunk())) {
            stage = 'done';
          }
          continue;
        }

        var hash = entryKeyMatch[1];
        var valStart = entryKeyMatch[0].length;
        if (valStart >= buffer.length) {
          if (!(await readNextChunk())) break;
        }

        var firstChar = buffer.charAt(valStart);
        var entryVal = null;
        var nextPos = -1;

        if (firstChar === '{') {
          var valObjEnd = findBalancedEnd(buffer, valStart, '{', '}');
          if (valObjEnd !== -1) {
            entryVal = JSON.parse(buffer.slice(valStart, valObjEnd + 1));
            nextPos = valObjEnd + 1;
          }
        } else if (firstChar === '"') {
          // Старый формат бэкапа, где значение — просто строка base64
          var strEnd = -1;
          var esc = false;
          for (var sIdx = valStart + 1; sIdx < buffer.length; sIdx++) {
            var c = buffer[sIdx];
            if (esc) { esc = false; continue; }
            if (c === '\\') { esc = true; continue; }
            if (c === '"') { strEnd = sIdx; break; }
          }
          if (strEnd !== -1) {
            entryVal = JSON.parse(buffer.slice(valStart, strEnd + 1));
            nextPos = strEnd + 1;
          }
        }

        if (nextPos === -1) {
          if (!(await readNextChunk())) break;
          continue;
        }

        buffer = buffer.slice(nextPos);

        if (entryVal) {
          var b64 = (typeof entryVal === 'string') ? entryVal : (entryVal.base64 || '');
          var isPdf = (b64.indexOf('JVBERi') === 0);
          var dUrl = (typeof entryVal === 'object' && entryVal.dataUrl)
            ? entryVal.dataUrl
            : (b64 ? (isPdf ? 'data:application/pdf;base64,' : 'data:image/webp;base64,') + b64 : '');

          if (b64 && b64.indexOf('[object') === -1) {
            var existingImg = await getLocalImage(hash);
            if (!existingImg) {
              await saveLocalImage({
                hash: hash,
                base64: b64,
                dataUrl: dUrl
              });
              addedImages++;
              if (addedImages % 15 === 0) {
                setStatus('Импорт файлов: ' + addedImages + '...');
              }
            }
          }
        }
      }
    }

    // Сохраняем и объединяем заметки (Last-Write-Wins)
    var existingNotes = await getAllNotes();
    var localMap = {};
    existingNotes.forEach(function(n) { localMap[n.id] = n; });

    var addedNotes = 0;
    var updatedNotes = 0;

    for (var k = 0; k < importedNotes.length; k++) {
      var inc = importedNotes[k];
      if (!inc || !inc.id) continue;
      if (inc.lockedBy) inc.lockedBy = null; // Очищаем возможные блокировки по ТЗ

      var loc = localMap[inc.id];
      if (!loc) {
        await saveLocalNote(inc);
        addedNotes++;
      } else if ((inc.updatedAt || 0) > (loc.updatedAt || 0)) {
        await saveLocalNote(inc);
        updatedNotes++;
      }
    }

    if (typeof renderNotes === 'function') await renderNotes();
    if (typeof updateMenuBadges === 'function') await updateMenuBadges();
    if (typeof updatePhotosBadge === 'function') await updatePhotosBadge();
    if (typeof updateDocsBadge === 'function') await updateDocsBadge();

var summary = 'Импорт завершён: новых заметок ' + addedNotes + ', обновлено ' + updatedNotes + ', файлов ' + addedImages;
setStatus(summary);
alert(summary);
if (typeof scheduleSync === 'function') scheduleSync();
} catch (err) {
console.error('Import backup error:', err);
setStatus('Ошибка импорта: ' + (err.message || err));
alert('Ошибка импорта резервной копии: ' + (err.message || err));
}
}
