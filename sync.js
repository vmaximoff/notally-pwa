var syncTimer = null;

function utf8ToB64(str) { return btoa(unescape(encodeURIComponent(str))); }
function b64ToUtf8(b64) { return decodeURIComponent(escape(atob(b64))); }

function base64ToBlob(base64, mimeType) {
  var s = String(base64 || '');
  var commaIdx = s.indexOf(',');
  if (commaIdx !== -1) s = s.slice(commaIdx + 1);
  s = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4 !== 0) s += '=';

  var byteChars = atob(s);
  var byteNumbers = new Array(byteChars.length);
  for (var i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  return new Blob([new Uint8Array(byteNumbers)], { type: mimeType || 'image/webp' });
}


function blobToBase64(blob) {
  return new Promise(function(resolve) {
    var reader = new FileReader();
    reader.onloadend = function() {
      resolve(reader.result.split(',')[1]);
    };
    reader.readAsDataURL(blob);
  });
}

function getSyncConfig() {
  return {
    provider: localStorage.getItem('sync_provider') || 'github',
    ghOwner: localStorage.getItem('gh_owner') || '',
    ghRepo: localStorage.getItem('gh_repo') || '',
    ghToken: localStorage.getItem('gh_token') || '',
    ydClientId: localStorage.getItem('yd_client_id') || '',
    ydToken: localStorage.getItem('yd_token') || '',
    ydProxy: localStorage.getItem('yd_proxy') || '',
   dbxAppKey: localStorage.getItem('dbx_app_key') || '',
    dbxRefreshToken: localStorage.getItem('dbx_refresh_token') || '',
    dbxAccessToken: localStorage.getItem('dbx_access_token') || '',
    e2eeEnabled: localStorage.getItem('e2ee_enabled') === '1',
    e2eePassword: localStorage.getItem('e2ee_password') || ''


  };
}

function setStatus(text) {
  var el = document.getElementById('statusText');
  if (el) el.textContent = text;
  var edEl = document.getElementById('editorStatusText');
  if (edEl) edEl.textContent = text;
}


function scheduleSync() {
  clearTimeout(syncTimer);
  setStatus('Сохранено локально...');
  syncTimer = setTimeout(syncWithCloud, 3500);
}

// --- Драйвер GitHub API ---

function ghRequest(path, method, body) {
  var cfg = getSyncConfig();
  var cleanOwner = cfg.ghOwner.replace(/[^a-zA-Z0-9-]/g, '');
  var cleanRepo = cfg.ghRepo.replace(/[^a-zA-Z0-9._-]/g, '');
  var cleanToken = cfg.ghToken.replace(/[^\x21-\x7E]/g, '');

  var host = ['https', '://', 'api.', 'github.com'].join('');
  var url = host + '/repos/' + cleanOwner + '/' + cleanRepo + '/contents/' + path;


  var headers = {
    'Authorization': 'Bearer ' + cleanToken,
    'Accept': 'application/vnd.github+json'
  };
  if (body) headers['Content-Type'] = 'application/json';
  return fetch(url, {
    method: method || 'GET',
    headers: headers,
    body: body ? JSON.stringify(body) : null
  }).then(function(res) {
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('GitHub ' + res.status);
    return res.json();
  });
}


var ghDriver = {
  isConfigured: function(cfg) { return !!(cfg.ghOwner && cfg.ghRepo && cfg.ghToken); },
  downloadIndex: async function() {
    var file = await ghRequest('notally_index.json');
    if (!file || !file.content) return { map: {}, meta: null };
    return {
      map: JSON.parse(b64ToUtf8(file.content.replace(/\n/g, ''))),
      meta: file.sha
    };
  },
  uploadIndex: async function(map, sha) {
    var payload = {
      message: 'Sync ' + new Date().toISOString(),
      content: utf8ToB64(JSON.stringify(map, null, 2))
    };
    if (sha) payload.sha = sha;
    await ghRequest('notally_index.json', 'PUT', payload);
  },
  uploadImage: async function(hash, base64) {
    var existing = await ghRequest('images/' + hash + '.webp');
    var payload = {
      message: 'img ' + hash,
      content: base64
    };
    if (existing && existing.sha) {
      payload.sha = existing.sha;
    }
    await ghRequest('images/' + hash + '.webp', 'PUT', payload);
  },

  downloadImage: async function(hash) {
    var file = await ghRequest('images/' + hash + '.webp');
    return (file && file.content) ? file.content.replace(/\n/g, '') : null;
  },

  listImages: async function() {
    var list = await ghRequest('images');
    if (!Array.isArray(list)) return [];
    return list
      .filter(function(item) { return item && item.name && item.name.endsWith('.webp'); })
      .map(function(item) {
        return { hash: item.name.replace(/\.webp$/, ''), sha: item.sha };
      });
  },
  deleteImage: async function(imgInfo) {
    if (!imgInfo || !imgInfo.sha) return;
    await ghRequest('images/' + imgInfo.hash + '.webp', 'DELETE', {
      message: 'cleanup orphan ' + imgInfo.hash,
      sha: imgInfo.sha
    });
  }

  
};



// --- Драйвер Яндекс Диск REST API ---
function ydApi(endpoint, method) {
  var cfg = getSyncConfig();
  return fetch(['https', '://', 'cloud-api.', 'yandex.net/v1/disk'].join('') + endpoint, {
    method: method || 'GET',
    headers: {
      'Authorization': 'OAuth ' + cfg.ydToken,
      'Accept': 'application/json'
    },
    cache: 'no-store'
  });
}


async function ydUploadRaw(diskPath, bodyData, contentType) {
  var res = await ydApi('/resources/upload?path=' + encodeURIComponent(diskPath) + '&overwrite=true');
  if (!res.ok) {
    var errBody = await res.text().catch(function() { return ''; });
    throw new Error('YD upload link ' + res.status + ' ' + errBody);
  }
  var data = await res.json();
  var putOpts = {
    method: 'PUT',
    body: bodyData
  };
  if (contentType) {
    putOpts.headers = { 'Content-Type': contentType };
  }
  var putRes;
  try {
    putRes = await fetch(data.href, putOpts);
  } catch (e) {
    throw new Error('YD PUT fetch error: ' + (e.message || e));
  }
  if (!putRes.ok) throw new Error('YD put ' + putRes.status);
}


function ydFetchDownload(rawHref) {
  var cfg = getSyncConfig();
  var proxy = (cfg.ydProxy || '').trim().replace(/\/+$/, '');
  var sep = rawHref.indexOf('?') === -1 ? '?' : '&';
  var freshHref = rawHref + sep + '_t=' + Date.now();
  if (proxy) {
    if (proxy.indexOf('http://') !== 0 && proxy.indexOf('https://') !== 0) {
      proxy = 'https://' + proxy;
    }
    return fetch(proxy + '/?url=' + encodeURIComponent(freshHref) + '&_t=' + Date.now());
  }
  return fetch(freshHref);
}








// --- Драйвер ЯДиска ---
var ydDriver = {
  isConfigured: function(cfg) { return !!cfg.ydToken; },
  ensureFolder: async function() {
    await ydApi('/resources?path=' + encodeURIComponent('app:/'), 'PUT').catch(function() {});
    await ydApi('/resources?path=' + encodeURIComponent('app:/images'), 'PUT').catch(function() {});
  },
  downloadIndex: async function() {
    await this.ensureFolder();
    var res = await ydApi('/resources/download?path=' + encodeURIComponent('app:/notally_index.json'));
    if (res.status === 404) return { map: {}, meta: null };
    if (!res.ok) throw new Error('YD index ' + res.status);
    var data = await res.json();
    var fileRes;
    try {
      fileRes = await ydFetchDownload(data.href);
    } catch (e) {
      throw new Error('YD download fetch error: ' + (e.message || e));
    }
    if (!fileRes.ok) throw new Error('YD file ' + fileRes.status);
    var map = await fileRes.json();
    return { map: map, meta: null };
  },
  uploadIndex: async function(map) {
    await this.ensureFolder();
    await ydUploadRaw('app:/notally_index.json', JSON.stringify(map, null, 2), 'application/json');
  },
  uploadImage: async function(hash, base64) {
    await this.ensureFolder();
    var path = 'app:/images/' + hash + '.webp';
    await ydUploadRaw(path, base64ToBlob(base64, 'image/webp'), 'image/webp');
  },
  downloadImage: async function(hash) {
    var path = 'app:/images/' + hash + '.webp';
    var res = await ydApi('/resources/download?path=' + encodeURIComponent(path));
    if (!res.ok) return null;
    var data = await res.json();
    var fileRes = await ydFetchDownload(data.href);
    if (!fileRes.ok) return null;
    var blob = await fileRes.blob();
    return await blobToBase64(blob);
  },
  listImages: async function() {
    var res = await ydApi('/resources?path=' + encodeURIComponent('app:/images') + '&limit=1000');
    if (!res.ok) return [];
    var data = await res.json();
    var items = (data && data._embedded && data._embedded.items) || [];
    return items
      .filter(function(item) { return item && item.name && item.name.endsWith('.webp'); })
      .map(function(item) {
        return { hash: item.name.replace(/\.webp$/, '') };
      });
  },
  deleteImage: async function(imgInfo) {
    if (!imgInfo || !imgInfo.hash) return;
    var path = 'app:/images/' + imgInfo.hash + '.webp';
    await ydApi('/resources?path=' + encodeURIComponent(path) + '&permanently=true', 'DELETE');
  }
};




// --- Единый процесс синхронизации ---

var inFlightImages = {};

// Скачивает одну картинку из облака по хэшу (с дедупликацией одновременных запросов)
window.ensureCloudImageLocal = async function(hash) {
  if (!hash) return null;
  var existing = await getLocalImage(hash);
  if (existing && existing.dataUrl) return existing;

  if (inFlightImages[hash]) {
    return await inFlightImages[hash];
  }

  inFlightImages[hash] = (async function() {
    try {
      var cfg = getSyncConfig();
      var driver = (cfg.provider === 'yandex') ? ydDriver : (cfg.provider === 'dropbox' ? dropboxDriver : ghDriver);
      if (!driver.isConfigured(cfg)) return null;

      var syncKey = 'synced_' + cfg.provider + (cfg.e2eeEnabled ? '_enc' : '_plain');
      var cloudB64 = await driver.downloadImage(hash);
      var b64 = cloudB64 ? await decryptCloudImageB64(cloudB64, cfg.e2eePassword) : null;
      if (!b64) return null;

      var newImg = {
        hash: hash,
        base64: b64,
        dataUrl: 'data:image/webp;base64,' + b64
      };
      newImg[syncKey] = true;
      await saveLocalImage(newImg);
      return newImg;
    } catch (e) {
      console.warn('Image fetch failed:', hash, e);
      return null;
    } finally {
      delete inFlightImages[hash];
    }
  })();

  return await inFlightImages[hash];
};

// Пул для параллельного выполнения задач (по 4 потока одновременно)
async function runParallelPool(items, concurrency, workerFn) {
  if (!items || items.length === 0) return;
  var idx = 0;
  var workers = [];
  for (var w = 0; w < Math.min(concurrency, items.length); w++) {
    workers.push((async function() {
      while (idx < items.length) {
        var current = items[idx++];
        await workerFn(current);
      }
    })());
  }
  await Promise.all(workers);
}

// --- Единый 2-фазный процесс синхронизации ---

// Сжатие истории GitHub до 1 актуального коммита (очистка старых ревизий и удалённых фото)
window.squashGitHubHistory = async function(isManual) {
  var cfg = getSyncConfig();
  if (cfg.provider !== 'github' || !ghDriver.isConfigured(cfg)) {
    if (isManual) setStatus('Сжатие истории доступно только для GitHub');
    return false;
  }

  var baseUrl = 'https://github.com' + encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo);
  var headers = {
    'Authorization': 'Bearer ' + cfg.token,
    'Accept': 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };

  try {
    if (isManual) setStatus('GitHub: сжатие истории репозитория...');

    // 1. Узнаём основную ветку (main / master)
    var repoRes = await fetch(baseUrl + '?_t=' + Date.now(), { headers: headers, cache: 'no-store' });
    if (!repoRes.ok) throw new Error('Repo HTTP ' + repoRes.status);
    var repoInfo = await repoRes.json();
    var branch = repoInfo.default_branch || 'main';

    // 2. Получаем SHA последнего коммита ветки
    var refRes = await fetch(baseUrl + '/git/ref/heads/' + encodeURIComponent(branch) + '?_t=' + Date.now(), { headers: headers, cache: 'no-store' });
    if (!refRes.ok) throw new Error('Ref HTTP ' + refRes.status);
    var refData = await refRes.json();
    var latestSha = refData.object && refData.object.sha;
    if (!latestSha) return false;

    // 3. Получаем tree.sha текущего снимка файлов
    var commitRes = await fetch(baseUrl + '/git/commits/' + latestSha, { headers: headers, cache: 'no-store' });
    if (!commitRes.ok) throw new Error('Commit HTTP ' + commitRes.status);
    var commitData = await commitRes.json();

    // Если у коммита уже нет родителей (история уже сжата до 1 коммита) — пропускаем лишний force-push
    if (!isManual && (!commitData.parents || commitData.parents.length === 0)) {
      localStorage.setItem('gh_last_squash_ts', String(Date.now()));
      return true;
    }

    var treeSha = commitData.tree && commitData.tree.sha;
    if (!treeSha) throw new Error('Не найден tree.sha');

    // 4. Создаём новый корневой коммит без родителей (parents: [])
    var newCommitRes = await fetch(baseUrl + '/git/commits', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({
        message: 'Jotally snapshot (' + new Date().toISOString().slice(0, 10) + ')',
        tree: treeSha,
        parents: []
      })
    });
    if (!newCommitRes.ok) throw new Error('Create commit HTTP ' + newCommitRes.status);
    var newCommitData = await newCommitRes.json();

    // 5. Переводим основную ветку на новый одиночный коммит (force: true)
    var patchRes = await fetch(baseUrl + '/git/refs/heads/' + encodeURIComponent(branch), {
      method: 'PATCH',
      headers: headers,
      body: JSON.stringify({
        sha: newCommitData.sha,
        force: true
      })
    });
    if (!patchRes.ok) throw new Error('Update ref HTTP ' + patchRes.status);

    localStorage.setItem('gh_last_squash_ts', String(Date.now()));
    if (isManual) setStatus('GitHub: история сжата до 1 коммита');
    return true;
  } catch (e) {
    console.warn('GitHub squash failed:', e);
    if (isManual) setStatus('Ошибка сжатия GitHub: ' + (e.message || e));
    return false;
  }
};



var isSyncing = false;

async function syncWithCloud() {
  if (isSyncing) return;
  isSyncing = true;

  try {
    if (typeof cleanupOrphanLocalImages === 'function') {
      await cleanupOrphanLocalImages();
    }

    var cfg = getSyncConfig();
    var driver = (cfg.provider === 'yandex') ? ydDriver : (cfg.provider === 'dropbox' ? dropboxDriver : ghDriver);
    var label = (cfg.provider === 'yandex') ? 'ЯДиск' : (cfg.provider === 'dropbox' ? 'Dropbox' : 'GitHub');

    if (!driver.isConfigured(cfg)) {
      setStatus('Локальный режим (без облака)');
      return;
    }

    setStatus('Синхронизация (' + label + ')...');
    try {
      // ФАЗА 1: Быстрый обмен текстовым индексом (1–2 сек)
      var remoteData = await driver.downloadIndex();
      var rawRemoteMap = remoteData.map || {};
      var remoteWasEncrypted = !!(rawRemoteMap && rawRemoteMap.__encrypted);
      var remoteMap = {};

      if (remoteWasEncrypted) {
        if (!cfg.e2eePassword) {
          setStatus('Требуется мастер-пароль облака');
          var pModal = document.getElementById('decryptPromptModal');
          if (pModal) pModal.classList.add('open');
          return;
        }
        remoteMap = await decryptCloudJson(rawRemoteMap, cfg.e2eePassword);
        if (!cfg.e2eeEnabled) {
          cfg.e2eeEnabled = true;
          localStorage.setItem('e2ee_enabled', '1');
        }
      } else {
        remoteMap = rawRemoteMap;
      }

      var syncKey = 'synced_' + cfg.provider + (cfg.e2eeEnabled ? '_enc' : '_plain');
      var localNotes = await getAllNotes();
      var needPush = false;

      // Если режим шифрования изменился — сбрасываем метки картинок
      if (cfg.e2eeEnabled !== remoteWasEncrypted) {
        needPush = true;
        for (var s = 0; s < localNotes.length; s++) {
          var sImgs = localNotes[s].images || [];
          for (var si = 0; si < sImgs.length; si++) {
            var sRec = await getLocalImage(sImgs[si]);
            if (sRec) {
              delete sRec[syncKey];
              await saveLocalImage(sRec);
            }
          }
        }
      }

      // Очистка старых надгробий (TTL 30 дней) и двусторонний merge заметок
      var localMap = {};
      localNotes.forEach(function(n) { localMap[n.id] = n; });
      var allIds = Array.from(new Set(Object.keys(localMap).concat(Object.keys(remoteMap))));

      var TOMBSTONE_TTL = 30 * 24 * 60 * 60 * 1000;
      var nowTs = Date.now();

      for (var g = 0; g < allIds.length; g++) {
        var gId = allIds[g];
        var gLoc = localMap[gId];
        var gRem = remoteMap[gId];
        var candidate = (gLoc && (!gRem || gLoc.updatedAt >= gRem.updatedAt)) ? gLoc : gRem;

        if (candidate && candidate.deleted && (nowTs - (candidate.updatedAt || 0) > TOMBSTONE_TTL)) {
          var oldImgs = (gLoc && gLoc.images) || (gRem && gRem.images) || [];
          for (var im = 0; im < oldImgs.length; im++) {
            await deleteLocalImage(oldImgs[im]);
          }
          await hardDeleteLocalNote(gId);
          delete localMap[gId];
          if (remoteMap[gId]) {
            delete remoteMap[gId];
            needPush = true;
          }
        }
      }
      allIds = Array.from(new Set(Object.keys(localMap).concat(Object.keys(remoteMap))));

      for (var k = 0; k < allIds.length; k++) {
        var id = allIds[k];
        var loc = localMap[id], rem = remoteMap[id];
        if (loc && (!rem || loc.updatedAt > rem.updatedAt)) {
          remoteMap[id] = loc;
          needPush = true;
        } else if (rem && (!loc || rem.updatedAt > loc.updatedAt)) {
          await saveLocalNote(rem);
          if (typeof currentNote !== 'undefined' && currentNote && currentNote.id === rem.id) {
            var modalEl = document.getElementById('editorModal');
            if (modalEl && modalEl.classList.contains('open')) {
              currentNote = null;
              if (typeof openEditor === 'function') await openEditor(rem);
            }
          }
        }
      }

      if (needPush) {
        var payloadToUpload = (cfg.e2eeEnabled && cfg.e2eePassword)
          ? await encryptCloudJson(remoteMap, cfg.e2eePassword)
          : remoteMap;
        await driver.uploadIndex(payloadToUpload, remoteData.meta);
      }

      // Мгновенно показываем все текстовые заметки на экране до загрузки тяжёлых картинок!
      if (typeof renderNotes === 'function') await renderNotes();
      if (typeof updateMenuBadges === 'function') await updateMenuBadges();

      // ФАЗА 2: Параллельная загрузка и выгрузка картинок в 4 потока
      var existingRemoteHashes = {};
      if (driver.listImages) {
        var existingList = await driver.listImages().catch(function() { return []; });
        existingList.forEach(function(item) {
          if (item && item.hash) existingRemoteHashes[item.hash] = true;
        });
      }


      var uploadSet = {};
      var downloadSet = {};

      Object.keys(remoteMap).forEach(function(id) {
        var n = remoteMap[id];
        if (!n || n.deleted || n.purged) return;
        (n.images || []).forEach(function(h) {
          if (!existingRemoteHashes[h]) uploadSet[h] = true;
          downloadSet[h] = true;
        });
        (n.attachments || []).forEach(function(att) {
          if (att && att.hash) {
            if (!existingRemoteHashes[att.hash]) uploadSet[att.hash] = true;
            downloadSet[att.hash] = true;
          }
        });
      });

      // Проверяем локальные записи картинок и PDF (что нужно догрузить в облако, а чего нет локально)
      var toUpload = [];
      var allUploadCandidates = Object.keys(uploadSet);
      // Также проверяем все локальные файлы на случай смены режима шифрования
      Object.keys(remoteMap).forEach(function(id) {
        var n = remoteMap[id];
        if (n && !n.deleted && Array.isArray(n.images)) {
          n.images.forEach(function(h) {
            if (allUploadCandidates.indexOf(h) === -1) allUploadCandidates.push(h);
          });
        }
        if (n && !n.deleted && Array.isArray(n.attachments)) {
          n.attachments.forEach(function(att) {
            if (att && att.hash && allUploadCandidates.indexOf(att.hash) === -1) {
              allUploadCandidates.push(att.hash);
            }
          });
        }
      });

      

      var modeChanged = (cfg.e2eeEnabled !== remoteWasEncrypted);
      for (var u = 0; u < allUploadCandidates.length; u++) {
        var uHash = allUploadCandidates[u];
        var rec = await getLocalImage(uHash);
        if (!rec) continue;

        if (existingRemoteHashes[uHash] && !modeChanged) {
          if (!rec[syncKey]) {
            rec[syncKey] = true;
            await saveLocalImage(rec);
          }
          continue;
        }

        if (!existingRemoteHashes[uHash] || !rec[syncKey]) {
          toUpload.push(rec);
        }
      }


      var toDownload = [];
      var allDownloadCandidates = Object.keys(downloadSet);
      for (var d = 0; d < allDownloadCandidates.length; d++) {
        var dHash = allDownloadCandidates[d];
        var locRec = await getLocalImage(dHash);
        if (!locRec || !locRec.dataUrl) {
          toDownload.push(dHash);
        }
      }

      var totalMediaOps = toUpload.length + toDownload.length;
      if (totalMediaOps > 0) {
        var doneMediaOps = 0;
        setStatus(label + ': загрузка фото (0/' + totalMediaOps + ')...');

        // Параллельная выгрузка новых фото в облако (4 потока)
          
        
        await runParallelPool(toUpload, 4, async function(imgRecord) {
          try {
            var b64Payload = (typeof imgRecord.base64 === 'string' && imgRecord.base64.indexOf('[object') === -1)
              ? imgRecord.base64
              : (typeof imgRecord.dataUrl === 'string' && imgRecord.dataUrl.indexOf('data:image/') === 0 && imgRecord.dataUrl.indexOf('[object') === -1
                  ? imgRecord.dataUrl.split(',')[1]
                  : '');

            if (!b64Payload || b64Payload.length < 16) {
              // Удаляем битую запись из локальной базы, чтобы она больше не мешала
              if (imgRecord && imgRecord.hash) await deleteLocalImage(imgRecord.hash);
              doneMediaOps++;
              return;
            }

            var outB64 = (cfg.e2eeEnabled && cfg.e2eePassword)
              ? await encryptCloudImageB64(b64Payload, cfg.e2eePassword)
              : b64Payload;
            await driver.uploadImage(imgRecord.hash, outB64);
            imgRecord.base64 = b64Payload;
            imgRecord.dataUrl = 'data:image/webp;base64,' + b64Payload;
            imgRecord[syncKey] = true;
            existingRemoteHashes[imgRecord.hash] = true;
            await saveLocalImage(imgRecord);
          } catch (imgErr) {
            console.warn('Пропуск битого фото при выгрузке:', imgRecord && imgRecord.hash, imgErr);
          }
          doneMediaOps++;
          setStatus(label + ': фото (' + doneMediaOps + '/' + totalMediaOps + ')...');
        });


        // Параллельное скачивание недостающих фото из облака (4 потока)
        var downloadedAny = false;
        await runParallelPool(toDownload, 4, async function(rHash) {
          var resImg = await ensureCloudImageLocal(rHash);
          if (resImg) downloadedAny = true;
          doneMediaOps++;
          setStatus(label + ': фото (' + doneMediaOps + '/' + totalMediaOps + ')...');
        });

        if (downloadedAny) {
          if (typeof renderNotes === 'function') await renderNotes();
          if (typeof currentNote !== 'undefined' && currentNote && Array.isArray(currentNote.images) && currentNote.images.length > 0) {
            var edModal = document.getElementById('editorModal');
if (edModal && edModal.classList.contains('open') && typeof renderEditorImages === 'function') {
await renderEditorImages();
}
}
}
}
// 3. Очистка осиротевших картинок локально и в облаке
if (typeof cleanupOrphanLocalImages === 'function') {
await cleanupOrphanLocalImages();
}


            if (driver.listImages && driver.deleteImage) {
        var usedCloudHashes = {};
        Object.keys(remoteMap).forEach(function(id) {
          var rNote = remoteMap[id];
          if (!rNote || rNote.purged) return;
          (rNote.images || []).forEach(function(h) { usedCloudHashes[h] = true; });
          (rNote.attachments || []).forEach(function(att) {
            if (att && att.hash) usedCloudHashes[att.hash] = true;
          });
        });

        var cloudImages = await driver.listImages();
        for (var c = 0; c < cloudImages.length; c++) {
          if (!usedCloudHashes[cloudImages[c].hash]) {
            await driver.deleteImage(cloudImages[c]);
          }
        }
      }


      // Автоматическое сжатие истории GitHub раз в 14 дней
      if (cfg.provider === 'github') {
        var lastSquash = Number(localStorage.getItem('gh_last_squash_ts') || '0');
        var SQUASH_INTERVAL = 14 * 24 * 60 * 60 * 1000;
        if (Date.now() - lastSquash > SQUASH_INTERVAL) {
          await window.squashGitHubHistory(false);
        }
      }

      setStatus(label + ': ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));

     
} catch (err) {
console.error(err);
setStatus('Ошибка ' + label + ': ' + (err.message || err));
}
} finally {
isSyncing = false;
}
}






// Совместимость со старым именем вызова
var syncWithGitHub = syncWithCloud;


var DBX_API_HOST = ['https', '://', 'api.', 'dropboxapi.com'].join('');
var DBX_CONTENT_HOST = ['https', '://', 'content.', 'dropboxapi.com'].join('');

(async function handleDropboxOAuthReturn() {
  var params = new URLSearchParams(window.location.search);
  var code = params.get('code');
  var verifier = sessionStorage.getItem('dbx_pkce_verifier');
  var appKey = localStorage.getItem('dbx_app_key');

  if (code && verifier && appKey) {
    sessionStorage.removeItem('dbx_pkce_verifier');
    history.replaceState(null, '', window.location.pathname);
    try {
      var redirectUri = window.location.origin + window.location.pathname;
      var body = new URLSearchParams({
        code: code,
        grant_type: 'authorization_code',
        client_id: appKey,
        code_verifier: verifier,
        redirect_uri: redirectUri
      });
      var res = await fetch(DBX_API_HOST + '/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });
      var data = await res.json();
      if (data.refresh_token) {
        localStorage.setItem('dbx_refresh_token', data.refresh_token);
      }
      if (data.access_token) {
        localStorage.setItem('dbx_access_token', data.access_token);
        localStorage.setItem('dbx_token_exp', String(Date.now() + ((data.expires_in || 14400) - 300) * 1000));
      }
      localStorage.setItem('sync_provider', 'dropbox');
      if (typeof syncWithCloud === 'function') syncWithCloud();
    } catch (e) {
      console.error('Dropbox OAuth error:', e);
    }
  }
})();

async function getValidDropboxToken() {
  var cfg = getSyncConfig();
  var exp = Number(localStorage.getItem('dbx_token_exp') || '0');
  if (cfg.dbxAccessToken && Date.now() < exp) {
    return cfg.dbxAccessToken;
  }
  if (!cfg.dbxAppKey || !cfg.dbxRefreshToken) {
    throw new Error('Dropbox не авторизован');
  }
  var body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: cfg.dbxRefreshToken,
    client_id: cfg.dbxAppKey
  });
  var res = await fetch(DBX_API_HOST + '/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  if (!res.ok) throw new Error('DBX token ' + res.status);
  var data = await res.json();
  localStorage.setItem('dbx_access_token', data.access_token);
  localStorage.setItem('dbx_token_exp', String(Date.now() + ((data.expires_in || 14400) - 300) * 1000));
  return data.access_token;
}

var dropboxDriver = {
  isConfigured: function(cfg) {
    return !!(cfg.dbxAppKey && cfg.dbxRefreshToken);
  },
  downloadIndex: async function() {
    var token = await getValidDropboxToken();
    var res = await fetch(DBX_CONTENT_HOST + '/2/files/download', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Dropbox-API-Arg': JSON.stringify({ path: '/notally_index.json' })
      }
    });
    if (res.status === 409) return { map: {}, meta: null };
    if (!res.ok) throw new Error('DBX index ' + res.status);
    var map = await res.json();
    return { map: map, meta: null };
  },
  uploadIndex: async function(map) {
    var token = await getValidDropboxToken();
    var res = await fetch(DBX_CONTENT_HOST + '/2/files/upload', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': JSON.stringify({
          path: '/notally_index.json',
          mode: 'overwrite',
          mute: true
        })
      },
      body: JSON.stringify(map, null, 2)
    });
    if (!res.ok) throw new Error('DBX upload ' + res.status);
  },
  uploadImage: async function(hash, base64) {
    var token = await getValidDropboxToken();
    var blob = base64ToBlob(base64, 'image/webp');
    var res = await fetch(DBX_CONTENT_HOST + '/2/files/upload', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': JSON.stringify({
          path: '/images/' + hash + '.webp',
          mode: 'overwrite',
          mute: true
        })
      },
      body: blob
    });
    if (!res.ok) throw new Error('DBX img up ' + res.status);
  },
  downloadImage: async function(hash) {
    var token = await getValidDropboxToken();
    var res = await fetch(DBX_CONTENT_HOST + '/2/files/download', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Dropbox-API-Arg': JSON.stringify({ path: '/images/' + hash + '.webp' })
      }
    });
    if (!res.ok) return null;
    var blob = await res.blob();
    return await blobToBase64(blob);
  },
  listImages: async function() {
    var token = await getValidDropboxToken();
    var res = await fetch(DBX_API_HOST + '/2/files/list_folder', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ path: '/images' })
    });
    if (!res.ok) return [];
    var data = await res.json();
    return (data.entries || [])
      .filter(function(e) { return e['.tag'] === 'file' && e.name.endsWith('.webp'); })
      .map(function(e) { return { hash: e.name.replace(/\.webp$/, '') }; });
  },
  deleteImage: async function(imgInfo) {
    if (!imgInfo || !imgInfo.hash) return;
    var token = await getValidDropboxToken();
    await fetch(DBX_API_HOST + '/2/files/delete_v2', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ path: '/images/' + imgInfo.hash + '.webp' })
    });
  }
};



var inFlightImages = {};

// Скачивает одну картинку из облака по хэшу (с дедупликацией одновременных запросов)
window.ensureCloudImageLocal = async function(hash) {
  if (!hash) return null;
  var existing = await getLocalImage(hash);
  if (existing && existing.dataUrl) return existing;

  if (inFlightImages[hash]) {
    return await inFlightImages[hash];
  }

  inFlightImages[hash] = (async function() {
    try {
      var cfg = getSyncConfig();
      var driver = (cfg.provider === 'yandex') ? ydDriver : (cfg.provider === 'dropbox' ? dropboxDriver : ghDriver);
      if (!driver.isConfigured(cfg)) return null;

      var syncKey = 'synced_' + cfg.provider + (cfg.e2eeEnabled ? '_enc' : '_plain');
      var cloudB64 = await driver.downloadImage(hash);
      var b64 = cloudB64 ? await decryptCloudImageB64(cloudB64, cfg.e2eePassword) : null;
      if (!b64) return null;

      var newImg = {
        hash: hash,
        base64: b64,
        dataUrl: 'data:image/webp;base64,' + b64
      };
      newImg[syncKey] = true;
      await saveLocalImage(newImg);
      return newImg;
    } catch (e) {
      console.warn('Image fetch failed:', hash, e);
      return null;
    } finally {
      delete inFlightImages[hash];
    }
  })();

  return await inFlightImages[hash];
};

// Вспомогательный пул для параллельного выполнения задач (по 4 потока)
async function runParallelPool(items, concurrency, workerFn) {
  var idx = 0;
  var workers = [];
  for (var w = 0; w < Math.min(concurrency, items.length); w++) {
    workers.push((async function() {
      while (idx < items.length) {
        var current = items[idx++];
        await workerFn(current);
      }
    })());
  }
  await Promise.all(workers);
}

