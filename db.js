window.onerror = function(msg) {
  var st = document.getElementById('statusText');
  if (st) st.textContent = 'Ошибка: ' + msg;
};

var DB_NAME = 'NotallyLocalDB';
var DB_VERSION = 1;
var db = null;
var memoryNotes = [];
var memoryImages = {};

function initDB() {
  return new Promise(function(resolve) {
    try {
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function(e) {
        var d = e.target.result;
        if (!d.objectStoreNames.contains('notes')) d.createObjectStore('notes', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('images')) d.createObjectStore('images', { keyPath: 'hash' });
      };
      req.onsuccess = function(e) { db = e.target.result; resolve(db); };
      req.onerror = function() { resolve(null); };
    } catch (e) { resolve(null); }
  });
}

function dbOp(storeName, mode, callback) {
  return new Promise(function(resolve) {
    if (!db) return resolve(null);
    try {
      var tx = db.transaction(storeName, mode);
      var req = callback(tx.objectStore(storeName));
      req.onsuccess = function() { resolve(req.result); };
      req.onerror = function() { resolve(null); };
    } catch (e) { resolve(null); }
  });
}

function getAllNotes() {
  if (!db) return Promise.resolve(memoryNotes);
  return dbOp('notes', 'readonly', function(s) { return s.getAll(); }).then(function(r) { return r || []; });
}

function saveLocalNote(note) {
  if (!db) {
    var idx = memoryNotes.findIndex(function(n) { return n.id === note.id; });
    if (idx >= 0) {
      var prevMem = memoryNotes[idx];
      if (note.shared === undefined && prevMem.shared) note.shared = true;
      if (note.assignee === undefined && prevMem.assignee) note.assignee = prevMem.assignee;
      if (note.owner === undefined && prevMem.owner) note.owner = prevMem.owner;
      if (note.dueDate === undefined && prevMem.dueDate) note.dueDate = prevMem.dueDate;
      memoryNotes[idx] = note;
    } else {
      memoryNotes.push(note);
    }
    if (typeof currentNote !== 'undefined' && currentNote && currentNote.id === note.id) {
      currentNote.shared = !!note.shared;
      currentNote.assignee = note.assignee || '';
      currentNote.owner = note.owner || '';
      currentNote.dueDate = note.dueDate || '';
    }
    return Promise.resolve();
  }

  return dbOp('notes', 'readwrite', function(s) {
    if (note && note.id && (note.shared === undefined || note.dueDate === undefined) && !note.purged) {
      var req = s.get(note.id);
      req.onsuccess = function() {
        var prev = req.result;
        if (prev) {
          if (note.shared === undefined && prev.shared) note.shared = true;
          if (note.assignee === undefined && prev.assignee) note.assignee = prev.assignee;
          if (note.owner === undefined && prev.owner) note.owner = prev.owner;
          if (note.dueDate === undefined && prev.dueDate) note.dueDate = prev.dueDate;
        }
        if (typeof currentNote !== 'undefined' && currentNote && currentNote.id === note.id) {
          currentNote.shared = !!note.shared;
          currentNote.assignee = note.assignee || '';
          currentNote.owner = note.owner || '';
          currentNote.dueDate = note.dueDate || '';
        }
        s.put(note);
      };
      req.onerror = function() {
        s.put(note);
      };
      return req;
    }

    if (typeof currentNote !== 'undefined' && currentNote && currentNote.id === note.id) {
      currentNote.shared = !!note.shared;
      currentNote.assignee = note.assignee || '';
      currentNote.owner = note.owner || '';
      currentNote.dueDate = note.dueDate || '';
    }
    return s.put(note);
  });
}



function getLocalImage(hash) {
  if (!db) return Promise.resolve(memoryImages[hash] || null);
  return dbOp('images', 'readonly', function(s) { return s.get(hash); });
}

function saveLocalImage(imgObj) {
  if (!imgObj || !imgObj.hash) return Promise.resolve();
  if (imgObj.base64 && typeof imgObj.base64 === 'object' && typeof imgObj.base64.base64 === 'string') {
    imgObj.dataUrl = imgObj.base64.dataUrl || ('data:image/webp;base64,' + imgObj.base64.base64);
    imgObj.base64 = imgObj.base64.base64;
  }
  if (typeof imgObj.base64 !== 'string' || imgObj.base64.indexOf('[object') !== -1) {
    return Promise.resolve();
  }
  if (!db) {
    memoryImages[imgObj.hash] = imgObj;
    return Promise.resolve();
  }
  return dbOp('images', 'readwrite', function(s) { return s.put(imgObj); });
}


function compressImageToWebP(file) {
  return new Promise(function(resolve) {
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() {
        var w = img.width, h = img.height, maxW = 1280;
        if (w > maxW) { h = Math.round((h * maxW) / w); w = maxW; }
        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        var dataUrl = canvas.toDataURL('image/webp', 0.8);
        resolve({
          hash: 'img_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
          dataUrl: dataUrl,
          base64: dataUrl.split(',')[1]
        });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}



async function getStorageStats() {
  var allNotes = await getAllNotes();
  var activeNotes = allNotes.filter(function(n) { return !n.deleted; });
  var notesBytes = new Blob([JSON.stringify(activeNotes)]).size;

  var uniqueHashes = {};
  activeNotes.forEach(function(n) {
    (n.images || []).forEach(function(h) { uniqueHashes[h] = true; });
  });

  var imageKeys = Object.keys(uniqueHashes);
  var imagesBytes = 0;

  for (var i = 0; i < imageKeys.length; i++) {
    var imgObj = await getLocalImage(imageKeys[i]);
    if (imgObj && imgObj.base64) {
      imagesBytes += Math.round((imgObj.base64.length * 3) / 4);
    }
  }

  var totalBytes = notesBytes + imagesBytes;
  var sizeStr = totalBytes < 1048576
    ? Math.max(1, Math.round(totalBytes / 1024)) + ' КБ'
    : (totalBytes / 1048576).toFixed(1) + ' МБ';

  return {
    notesCount: activeNotes.length,
    imagesCount: imageKeys.length,
    sizeFormatted: sizeStr
  };
}


function deleteLocalImage(hash) {
  if (!db) {
    delete memoryImages[hash];
    return Promise.resolve();
  }
  return dbOp('images', 'readwrite', function(s) { return s.delete(hash); });
}

function hardDeleteLocalNote(id) {
  if (!db) {
    memoryNotes = memoryNotes.filter(function(n) { return n.id !== id; });
    return Promise.resolve();
  }
  return dbOp('notes', 'readwrite', function(s) { return s.delete(id); });
}


function getAllLocalImageKeys() {
  if (!db) return Promise.resolve(Object.keys(memoryImages));
  return dbOp('images', 'readonly', function(s) {
    return s.getAllKeys ? s.getAllKeys() : s.getAll();
  }).then(function(res) {
    if (!res) return [];
    if (res.length > 0 && typeof res[0] === 'object') {
      return res.map(function(item) { return item.hash; });
    }
    return res;
  });
}

async function cleanupOrphanLocalImages() {
  var allNotes = await getAllNotes();
  var usedHashes = {};

  allNotes.forEach(function(n) {
    if (n.purged) return;
    (n.images || []).forEach(function(h) { usedHashes[h] = true; });
    (n.attachments || []).forEach(function(att) {
      if (att && att.hash) usedHashes[att.hash] = true;
    });
  });

  // Защищаем картинки и PDF текущей открытой в редакторе заметки (если она ещё не сохранена)
  if (typeof currentNote !== 'undefined' && currentNote) {
    if (currentNote.images) {
      currentNote.images.forEach(function(h) { usedHashes[h] = true; });
    }
    if (currentNote.attachments) {
      currentNote.attachments.forEach(function(att) {
        if (att && att.hash) usedHashes[att.hash] = true;
      });
    }
  }

  var storedKeys = await getAllLocalImageKeys();
  var removedCount = 0;

  for (var i = 0; i < storedKeys.length; i++) {
    var hash = storedKeys[i];
    if (!usedHashes[hash]) {
      await deleteLocalImage(hash);
      removedCount++;
    }
  }
  return removedCount;
}



async function removeBacklinksToNote(deletedId) {
  if (!deletedId) return;
  var all = await getAllNotes();
  for (var i = 0; i < all.length; i++) {
    var n = all[i];
    if (!n || n.id === deletedId || n.purged) continue;
    var hasLink = Array.isArray(n.links) && n.links.indexOf(deletedId) !== -1;
    var legacyPattern = new RegExp('\\[\\[' + deletedId + '\\|[^\\]]+\\]\\]', 'g');
    var hasLegacy = typeof n.body === 'string' && legacyPattern.test(n.body);

    if (hasLink || hasLegacy) {
      if (hasLink) {
        n.links = n.links.filter(function(id) { return id !== deletedId; });
      }
      if (hasLegacy) {
        n.body = n.body.replace(legacyPattern, '').trim();
      }
      n.updatedAt = Date.now();
      await saveLocalNote(n);
    }
  }
}
