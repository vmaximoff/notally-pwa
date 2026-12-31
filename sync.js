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
  var opts = (typeof AbortSignal !== 'undefined' && AbortSignal.timeout)
    ? { signal: AbortSignal.timeout(7000) }
    : {};
  if (proxy) {
    if (proxy.indexOf('http://') !== 0 && proxy.indexOf('https://') !== 0) {
      proxy = 'https://' + proxy;
    }
    return fetch(proxy + '/?url=' + encodeURIComponent(freshHref) + '&_t=' + Date.now(), opts);
  }
  return fetch(freshHref, opts);
}









// --- Драйвер ЯДиска ---
var ydFoldersEnsured = false;
var ydDriver = {
  isConfigured: function(cfg) { return !!cfg.ydToken; },
  ensureFolder: async function() {
    if (ydFoldersEnsured) return;
    await ydApi('/resources?path=' + encodeURIComponent('app:/'), 'PUT').catch(function() {});
    await ydApi('/resources?path=' + encodeURIComponent('app:/images'), 'PUT').catch(function() {});
    ydFoldersEnsured = true;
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
      if (cfg.provider === 'local') return null;

      var candidates = [];
      if (ydDriver.isConfigured(cfg)) candidates.push({ name: 'yandex', driver: ydDriver });
      if (ghDriver.isConfigured(cfg)) candidates.push({ name: 'github', driver: ghDriver });
      if (dropboxDriver.isConfigured(cfg)) candidates.push({ name: 'dropbox', driver: dropboxDriver });
      if (candidates.length === 0) return null;

      for (var c = 0; c < candidates.length; c++) {
        var item = candidates[c];
        try {
          var syncKey = 'synced_' + item.name + (cfg.e2eeEnabled ? '_enc' : '_plain');
          var cloudB64 = await item.driver.downloadImage(hash);
          var b64 = cloudB64 ? await decryptCloudImageB64(cloudB64, cfg.e2eePassword) : null;
          if (b64) {
            var isPdf = (b64.indexOf('JVBERi') === 0);
            var isZipOffice = (b64.indexOf('UEsDB') === 0);
            var mime = isPdf ? 'application/pdf' : (isZipOffice ? 'application/octet-stream' : 'image/webp');
            var newImg = {
              hash: hash,
              base64: b64,
              dataUrl: 'data:' + mime + ';base64,' + b64
            };
            newImg[syncKey] = true;
            await saveLocalImage(newImg);
            return newImg;
          }
        } catch (drvErr) {
          console.warn('Image fetch failed from ' + item.name + ':', hash, drvErr);
        }
      }
      return null;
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
  var baseUrl = ['https', '://', 'api.', 'github.com'].join('') + encodeURIComponent(cfg.ghOwner) + '/' + encodeURIComponent(cfg.ghRepo);

 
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

async function syncSingleProvider(providerName, cfg) {
  var driver = (providerName === 'yandex') ? ydDriver : (providerName === 'dropbox' ? dropboxDriver : ghDriver);
  var label = (providerName === 'yandex') ? 'ЯДиск' : (providerName === 'dropbox' ? 'Dropbox' : 'GitHub');
  var pulledChanges = false;

  if (!driver.isConfigured(cfg)) return null;

  setStatus('Синхронизация (' + label + ')...');



  // ФАЗА 1: Обмен текстовым индексом
  var remoteData = await driver.downloadIndex();
  var rawRemoteMap = remoteData.map || {};
  var remoteWasEncrypted = !!(rawRemoteMap && rawRemoteMap.__encrypted);
  var remoteMap = {};

  if (remoteWasEncrypted) {
    if (!cfg.e2eePassword) {
      setStatus('Требуется мастер-пароль облака');
      var pModal = document.getElementById('decryptPromptModal');
      if (pModal) pModal.classList.add('open');
      throw new Error('Требуется мастер-пароль');
    }
    remoteMap = await decryptCloudJson(rawRemoteMap, cfg.e2eePassword);
    if (!cfg.e2eeEnabled) {
      cfg.e2eeEnabled = true;
      localStorage.setItem('e2ee_enabled', '1');
    }
  } else {
    remoteMap = rawRemoteMap;
  }

  var syncKey = 'synced_' + providerName + (cfg.e2eeEnabled ? '_enc' : '_plain');
  var localNotes = await getAllNotes();
  var needPush = false;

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

  var lastSyncTs = Number(localStorage.getItem('last_sync_ts_' + providerName) || '0');

      // 1. Синхронизация настроек Общего канала между личными устройствами пользователя
  var localTeamEnabled = localStorage.getItem('team_enabled') === '1';
  var localTeamUpdated = Number(localStorage.getItem('team_settings_updated_at') || '0');
  if (localTeamEnabled && localTeamUpdated === 0) {
    localTeamUpdated = Date.now();
    localStorage.setItem('team_settings_updated_at', String(localTeamUpdated));
  }

  var remoteTeamMeta = remoteMap.__team_settings__;
  if (remoteTeamMeta && remoteTeamMeta.data && (remoteTeamMeta.updatedAt || 0) > localTeamUpdated) {
    var tsObj = remoteTeamMeta.data;
    Object.keys(tsObj).forEach(function(lsKey) {
      localStorage.setItem(lsKey, tsObj[lsKey]);
    });
    localStorage.setItem('team_settings_updated_at', String(remoteTeamMeta.updatedAt));
  } else if (localTeamUpdated > 0 && (!remoteTeamMeta || localTeamUpdated > (remoteTeamMeta.updatedAt || 0))) {
    var keysToSync = [
      'team_enabled', 'team_my_name', 'team_provider',
      'team_gh_owner', 'team_gh_repo', 'team_gh_token',
      'team_yd_token', 'team_yd_proxy',
      'team_dbx_app_key', 'team_dbx_refresh_token',
      'team_e2ee_password'
    ];
    var packed = {};
    keysToSync.forEach(function(kName) {
      var val = localStorage.getItem(kName);
      if (val !== null) packed[kName] = val;
    });
    remoteMap.__team_settings__ = { updatedAt: localTeamUpdated, data: packed };
    needPush = true;
  }


  function normalizeCompareText(str) {
    return (str || '')
      .replace(/\u00A0/g, ' ')
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(function(line) { return line.replace(/\s+/g, ' ').trim(); })
      .join('\n')
      .trim();
  }

  var lastSyncTs = Number(localStorage.getItem('last_personal_sync_ts') || '0');

  for (var k = 0; k < allIds.length; k++) {
    var id = allIds[k];
    if (id === '__team_settings__') continue;
    var loc = localMap[id], rem = remoteMap[id];

    var locTitleNorm = normalizeCompareText(loc && loc.title);
    var remTitleNorm = normalizeCompareText(rem && rem.title);
    var locBodyNorm = normalizeCompareText(loc && loc.body);
    var remBodyNorm = normalizeCompareText(rem && rem.body);

    var isAlreadyConflictNote = (locTitleNorm.indexOf('(конфликтная копия') !== -1 || remTitleNorm.indexOf('(конфликтная копия') !== -1);

    // Conflict Copy создаём только при существенном расхождении реального текста после общей синхронизации
    if (
      loc && rem &&
      !loc.deleted && !rem.deleted &&
      !isAlreadyConflictNote &&
      lastSyncTs > 0 &&
      loc.updatedAt > lastSyncTs + 5000 &&
      rem.updatedAt > lastSyncTs + 5000 &&
      Math.abs(loc.updatedAt - rem.updatedAt) > 10000 &&
      (locTitleNorm !== remTitleNorm || locBodyNorm !== remBodyNorm)
    ) {
      var dNow = new Date();
      var stamp = ('0' + dNow.getDate()).slice(-2) + '.' + ('0' + (dNow.getMonth() + 1)).slice(-2) + ' ' +
                  ('0' + dNow.getHours()).slice(-2) + ':' + ('0' + dNow.getMinutes()).slice(-2);
      var conflictNote = Object.assign({}, loc, {
        id: 'note_' + Date.now() + '_conflict_' + Math.random().toString(36).slice(2, 6),
        title: ((loc.title || 'Без названия') + ' (конфликтная копия ' + stamp + ')').trim(),
        updatedAt: Date.now()
      });
      await saveLocalNote(conflictNote);
      remoteMap[conflictNote.id] = conflictNote;
      needPush = true;

      pulledChanges = true;
      await saveLocalNote(rem);
      continue;
    }


    if (loc && (!rem || loc.updatedAt > rem.updatedAt)) {
      remoteMap[id] = loc;
      needPush = true;
    } else if (rem && (!loc || rem.updatedAt > loc.updatedAt)) {
      pulledChanges = true;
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

  if (pulledChanges) {
    if (typeof renderNotes === 'function') await renderNotes();
    if (typeof updateMenuBadges === 'function') await updateMenuBadges();
  }

  // ФАЗА 2: Синхронизация фото и документов для этого облака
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
    if (id === '__team_settings__') return;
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

  var toUpload = [];
  var allUploadCandidates = Object.keys(uploadSet);
  Object.keys(remoteMap).forEach(function(id) {
    if (id === '__team_settings__') return;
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
    setStatus(label + ': загрузка файлов (0/' + totalMediaOps + ')...');

     var uploadConcurrency = (providerName === 'github') ? 1 : 4;
    await runParallelPool(toUpload, uploadConcurrency, async function(imgRecord) {

      try {
        var b64Payload = (typeof imgRecord.base64 === 'string' && imgRecord.base64.indexOf('[object') === -1)
          ? imgRecord.base64
          : (typeof imgRecord.dataUrl === 'string' && imgRecord.dataUrl.indexOf('data:') === 0 && imgRecord.dataUrl.indexOf('[object') === -1
              ? imgRecord.dataUrl.split(',')[1]
              : '');
        if (!b64Payload || b64Payload.length < 16) {
          if (imgRecord && imgRecord.hash) await deleteLocalImage(imgRecord.hash);
          doneMediaOps++;
          return;
        }
        var outB64 = (cfg.e2eeEnabled && cfg.e2eePassword)
          ? await encryptCloudImageB64(b64Payload, cfg.e2eePassword)
          : b64Payload;
        await driver.uploadImage(imgRecord.hash, outB64);
        imgRecord[syncKey] = true;
        existingRemoteHashes[imgRecord.hash] = true;
        await saveLocalImage(imgRecord);
      } catch (imgErr) {
        console.warn('Пропуск файла при выгрузке:', imgRecord && imgRecord.hash, imgErr);
      }
      doneMediaOps++;
      setStatus(label + ': файлы (' + doneMediaOps + '/' + totalMediaOps + ')...');
    });

    var downloadedAny = false;
    await runParallelPool(toDownload, 4, async function(rHash) {
      try {
        var cloudB64 = await driver.downloadImage(rHash);
        var b64 = cloudB64 ? await decryptCloudImageB64(cloudB64, cfg.e2eePassword) : null;
        if (b64) {
          var isPdf = (b64.indexOf('JVBERi') === 0);
          var isZipOffice = (b64.indexOf('UEsDB') === 0);
          var mime = isPdf ? 'application/pdf' : (isZipOffice ? 'application/octet-stream' : 'image/webp');
          var newImg = { hash: rHash, base64: b64, dataUrl: 'data:' + mime + ';base64,' + b64 };
          newImg[syncKey] = true;
          await saveLocalImage(newImg);
          downloadedAny = true;
        }
      } catch (dlErr) {}
      doneMediaOps++;
      setStatus(label + ': файлы (' + doneMediaOps + '/' + totalMediaOps + ')...');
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

   // Очистка осиротевших файлов в этом облаке
  if (driver.listImages && driver.deleteImage) {
    var usedCloudHashes = {};
    Object.keys(remoteMap).forEach(function(id) {
      if (id === '__team_settings__') return;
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

  if (providerName === 'github') {
    var lastSquash = Number(localStorage.getItem('gh_last_squash_ts') || '0');
    var SQUASH_INTERVAL = 14 * 24 * 60 * 60 * 1000;
    if (Date.now() - lastSquash > SQUASH_INTERVAL) {
      await window.squashGitHubHistory(false);
    }
  }

  

  return { label: label, pulledChanges: pulledChanges };


}


async function syncWithCloud() {
  if (isSyncing) return;
  isSyncing = true;

  try {
    if (typeof cleanupOrphanLocalImages === 'function') {
      await cleanupOrphanLocalImages();
    }

    var cfg = getSyncConfig();
    if (cfg.provider === 'local') {
      setStatus('Локальный режим (без облака)');
      return;
    }

    // Собираем список всех провайдеров, для которых заполнены учётные данные
    var activeProviders = [];
    if (ydDriver.isConfigured(cfg)) activeProviders.push('yandex');
    if (ghDriver.isConfigured(cfg)) activeProviders.push('github');
    if (dropboxDriver.isConfigured(cfg)) activeProviders.push('dropbox');

    if (activeProviders.length === 0) {
      setStatus('Локальный режим (без облака)');
      return;
    }

    var syncedLabels = [];
    var errors = [];
    var needSecondPass = false;

    for (var p = 0; p < activeProviders.length; p++) {
      var pName = activeProviders[p];
      var pLabel = (pName === 'yandex') ? 'ЯДиск' : (pName === 'dropbox' ? 'Dbox' : 'GHub');
      try {
        var res = await syncSingleProvider(pName, cfg);
        if (res && res.label) {
          syncedLabels.push(res.label);
          if (p > 0 && res.pulledChanges) {
            needSecondPass = true;
          }
        }
      } catch (err) {
        console.error('Ошибка синхронизации ' + pLabel + ':', err);
        errors.push(pLabel + ': ' + (err.message || err));
      }
    }

    // Второй проход по первому облаку запускаем только если GitHub или Dropbox принесли новые правки
    if (needSecondPass && activeProviders.length > 1) {
      try {
        await syncSingleProvider(activeProviders[0], cfg);
      } catch (e) {}
    }


    try {
      if (await syncTeamChannel()) {
        syncedLabels.push('Команда');
      }
    } catch (teamErr) {
      errors.push('Команда: ' + (teamErr.message || teamErr));
    }

    if (syncedLabels.length > 0) {
      localStorage.setItem('last_personal_sync_ts', String(Date.now()));
    }

    
    var timeStr = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    if (errors.length === 0) {
      setStatus(syncedLabels.join(' + ') + ': ' + timeStr);
    } else if (syncedLabels.length > 0) {
      setStatus(syncedLabels.join(' + ') + ' (' + timeStr + ') • Ошибка ' + errors[0]);
    } else {
      setStatus('Ошибка ' + errors[0]);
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
  var target = sessionStorage.getItem('dbx_pkce_target') || 'personal';
  var appKey = (target === 'team')
    ? localStorage.getItem('team_dbx_app_key')
    : localStorage.getItem('dbx_app_key');

  if (code && verifier && appKey) {
    sessionStorage.removeItem('dbx_pkce_verifier');
    sessionStorage.removeItem('dbx_pkce_target');
    history.replaceState(null, '', window.location.pathname);
    try {
     // var redirectUri = window.location.origin + window.location.pathname;
      var redirectUri = (window.location.origin + window.location.pathname).replace(/index\.html$/, '');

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
      if (target === 'team') {
        if (data.refresh_token) localStorage.setItem('team_dbx_refresh_token', data.refresh_token);
        if (data.access_token) {
          localStorage.setItem('team_dbx_access_token', data.access_token);
          localStorage.setItem('team_dbx_token_exp', String(Date.now() + ((data.expires_in || 14400) - 300) * 1000));
        }
        localStorage.setItem('team_enabled', '1');
        localStorage.setItem('team_provider', 'dropbox');
      } else {
        if (data.refresh_token) localStorage.setItem('dbx_refresh_token', data.refresh_token);
        if (data.access_token) {
          localStorage.setItem('dbx_access_token', data.access_token);
          localStorage.setItem('dbx_token_exp', String(Date.now() + ((data.expires_in || 14400) - 300) * 1000));
        }
        localStorage.setItem('sync_provider', 'dropbox');
      }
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


function getTeamConfig() {
  return {
    enabled: localStorage.getItem('team_enabled') === '1',
    myName: localStorage.getItem('team_my_name') || '',
    members: (localStorage.getItem('team_members') || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean),
    provider: localStorage.getItem('team_provider') || 'github',
    ghOwner: localStorage.getItem('team_gh_owner') || '',
    ghRepo: localStorage.getItem('team_gh_repo') || '',
    ghToken: localStorage.getItem('team_gh_token') || '',
    ydToken: localStorage.getItem('team_yd_token') || '',
    ydProxy: localStorage.getItem('team_yd_proxy') || '',
    dbxAppKey: localStorage.getItem('team_dbx_app_key') || '',
    dbxRefreshToken: localStorage.getItem('team_dbx_refresh_token') || '',
    e2eePassword: localStorage.getItem('team_e2ee_password') || ''
  };
}

// Построчное слияние чекбоксов и текста для совместных заметок (ни один выполненный пункт не теряется)
function mergeSharedNoteBodies(localBody, remoteBody, localNewer) {
  var locLines = (localBody || '').split('\n');
  var remLines = (remoteBody || '').split('\n');

  // Карта выполненных задач из обеих версий: текст задачи -> true, если выполнена хотя бы у одного
  var doneTasks = {};
  function collectDone(lines) {
    lines.forEach(function(ln) {
      if (ln.indexOf('[x] ') === 0 || ln.indexOf('[X] ') === 0) {
        doneTasks[ln.slice(4).trim()] = true;
      }
    });
  }
  collectDone(locLines);
  collectDone(remLines);

  var baseLines = localNewer ? locLines : remLines;
  var otherLines = localNewer ? remLines : locLines;
  var seen = {};
  var merged = [];

  baseLines.forEach(function(ln) {
    var clean = ln.replace(/^\[[ xX]\]\s*/, '').trim();
    if (ln.indexOf('[ ] ') === 0 && doneTasks[clean]) {
      merged.push('[x] ' + ln.slice(4));
    } else {
      merged.push(ln);
    }
    if (clean) seen[clean] = true;
  });

  // Добавляем новые пункты/строки, которые дописал соработник
  otherLines.forEach(function(ln) {
    var clean = ln.replace(/^\[[ xX]\]\s*/, '').trim();
    if (clean && !seen[clean]) {
      if (ln.indexOf('[ ] ') === 0 && doneTasks[clean]) {
        merged.push('[x] ' + ln.slice(4));
      } else {
        merged.push(ln);
      }
      seen[clean] = true;
    }
  });

  return merged.join('\n');
}

function createTeamDriver(tCfg) {
  if (tCfg.provider === 'yandex') {
    if (!tCfg.ydToken) return null;
    var ydReq = function(ep, method) {
      return fetch(['https', '://', 'cloud-api.', 'yandex.net/v1/disk'].join('') + ep, {
        method: method || 'GET',
        headers: { 'Authorization': 'OAuth ' + tCfg.ydToken, 'Accept': 'application/json' },
        cache: 'no-store'
      });
    };
    return {
      downloadIndex: async function() {
        await ydReq('/resources?path=' + encodeURIComponent('app:/team'), 'PUT').catch(function() {});
        var res = await ydReq('/resources/download?path=' + encodeURIComponent('app:/team/team_index.json'));
        if (res.status === 404) return { map: {}, meta: null };
        if (!res.ok) throw new Error('Team YD ' + res.status);
        var data = await res.json();
        var fileRes = await fetch(data.href);
        return { map: await fileRes.json(), meta: null };
      },
      uploadIndex: async function(map) {
        await ydReq('/resources?path=' + encodeURIComponent('app:/team'), 'PUT').catch(function() {});
        var res = await ydReq('/resources/upload?path=' + encodeURIComponent('app:/team/team_index.json') + '&overwrite=true');
        var data = await res.json();
        await fetch(data.href, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(map, null, 2) });
      },
      uploadImage: async function(hash, b64) {
        await ydReq('/resources?path=' + encodeURIComponent('app:/team'), 'PUT').catch(function() {});
        var res = await ydReq('/resources/upload?path=' + encodeURIComponent('app:/team/' + hash + '.bin') + '&overwrite=true');
        var data = await res.json();
        await fetch(data.href, { method: 'PUT', body: base64ToBlob(b64, 'application/octet-stream') });
      },

           downloadImage: async function(hash) {
        var res = await ydReq('/resources/download?path=' + encodeURIComponent('app:/team/' + hash + '.bin'));
        if (!res.ok) return null;
        var data = await res.json();
        var fRes = await fetch(data.href);
        return fRes.ok ? await blobToBase64(await fRes.blob()) : null;
      }
    };
  }

  if (tCfg.provider === 'dropbox') {
    if (!tCfg.dbxAppKey || !tCfg.dbxRefreshToken) return null;

    var getTeamDbxToken = async function() {
      var exp = Number(localStorage.getItem('team_dbx_token_exp') || '0');
      var cached = localStorage.getItem('team_dbx_access_token') || '';
      if (cached && Date.now() < exp) return cached;

      var body = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: tCfg.dbxRefreshToken,
        client_id: tCfg.dbxAppKey
      });
      var res = await fetch(DBX_API_HOST + '/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });
      if (!res.ok) throw new Error('Team DBX token ' + res.status);
      var data = await res.json();
      localStorage.setItem('team_dbx_access_token', data.access_token);
      localStorage.setItem('team_dbx_token_exp', String(Date.now() + ((data.expires_in || 14400) - 300) * 1000));
      return data.access_token;
    };

    return {
      downloadIndex: async function() {
        var token = await getTeamDbxToken();
        var res = await fetch(DBX_CONTENT_HOST + '/2/files/download', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Dropbox-API-Arg': JSON.stringify({ path: '/team/team_index.json' })
          }
        });
        if (res.status === 409) return { map: {}, meta: null };
        if (!res.ok) throw new Error('Team DBX index ' + res.status);
        return { map: await res.json(), meta: null };
      },
      uploadIndex: async function(map) {
        var token = await getTeamDbxToken();
        var res = await fetch(DBX_CONTENT_HOST + '/2/files/upload', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/octet-stream',
            'Dropbox-API-Arg': JSON.stringify({
              path: '/team/team_index.json',
              mode: 'overwrite',
              mute: true
            })
          },
          body: JSON.stringify(map, null, 2)
        });
        if (!res.ok) throw new Error('Team DBX upload ' + res.status);
      },
      uploadImage: async function(hash, b64) {
        var token = await getTeamDbxToken();
        var res = await fetch(DBX_CONTENT_HOST + '/2/files/upload', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/octet-stream',
            'Dropbox-API-Arg': JSON.stringify({
              path: '/team/' + hash + '.bin',
              mode: 'overwrite',
              mute: true
            })
          },
          body: base64ToBlob(b64, 'application/octet-stream')
        });
        if (!res.ok) throw new Error('Team DBX media ' + res.status);
      },
      downloadImage: async function(hash) {
        var token = await getTeamDbxToken();
        var res = await fetch(DBX_CONTENT_HOST + '/2/files/download', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Dropbox-API-Arg': JSON.stringify({ path: '/team/' + hash + '.bin' })
          }
        });
        if (!res.ok) return null;
        return await blobToBase64(await res.blob());
      }
    };
  }

 

 
 


  
  // По умолчанию: общий репозиторий GitHub
  if (!tCfg.ghOwner || !tCfg.ghRepo || !tCfg.ghToken) return null;
  var ghTeamReq = function(path, method, body) {
    var url = ['https', '://', 'api.', 'github.com'].join('') + encodeURIComponent(tCfg.ghOwner) + '/' + encodeURIComponent(tCfg.ghRepo) + '/contents/' + path;
    var headers = { 'Authorization': 'Bearer ' + tCfg.ghToken, 'Accept': 'application/vnd.github+json' };
    if (body) headers['Content-Type'] = 'application/json';
    return fetch(url, { method: method || 'GET', headers: headers, body: body ? JSON.stringify(body) : null }).then(function(r) {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('Team GH ' + r.status);
      return r.json();
    });
  };
  return {
    downloadIndex: async function() {
      var f = await ghTeamReq('team_index.json');
      if (!f || !f.content) return { map: {}, meta: null };
      return { map: JSON.parse(b64ToUtf8(f.content.replace(/\n/g, ''))), meta: f.sha };
    },
    uploadIndex: async function(map, sha) {
      var payload = { message: 'Team sync ' + new Date().toISOString(), content: utf8ToB64(JSON.stringify(map, null, 2)) };
      if (sha) payload.sha = sha;
      await ghTeamReq('team_index.json', 'PUT', payload);
    },
    uploadImage: async function(hash, b64) {
      var ex = await ghTeamReq('media/' + hash + '.bin');
      var payload = { message: 'media ' + hash, content: b64 };
      if (ex && ex.sha) payload.sha = ex.sha;
      await ghTeamReq('media/' + hash + '.bin', 'PUT', payload);
    },
    downloadImage: async function(hash) {
      var f = await ghTeamReq('media/' + hash + '.bin');
      return (f && f.content) ? f.content.replace(/\n/g, '') : null;
    }
  };
}

async function syncTeamChannel() {
  var tCfg = getTeamConfig();
  if (!tCfg.enabled) return false;
  var driver = createTeamDriver(tCfg);
  if (!driver) return false;

  setStatus('Синхронизация (Команда)...');
  var needPush = false;
  var teamChanged = false;

  var remoteData = await driver.downloadIndex();
  var rawMap = remoteData.map || {};
  var remoteMap = (rawMap.__encrypted && tCfg.e2eePassword)
    ? await decryptCloudJson(rawMap, tCfg.e2eePassword)
    : rawMap;

  var allLocal = await getAllNotes();
  var localById = {};
  allLocal.forEach(function(n) { localById[n.id] = n; });

  // Автоматически регистрируем текущее имя пользователя в общем реестре команды
  var remoteRoster = Array.isArray(remoteMap.__team_roster__) ? remoteMap.__team_roster__.slice() : [];
  var myCleanName = (tCfg.myName || '').trim();
  if (myCleanName && remoteRoster.indexOf(myCleanName) === -1) {
    remoteRoster.push(myCleanName);
    remoteMap.__team_roster__ = remoteRoster;
    needPush = true;
  }
  if (remoteRoster.length > 0) {
    localStorage.setItem('team_auto_roster', JSON.stringify(remoteRoster));
  }

  // Собираем все локальные общие заметки + связанные с ними заметки-результаты (links)
  var sharedIds = {};
  allLocal.forEach(function(n) {
    if (n && n.shared && !n.purged) {
      sharedIds[n.id] = true;
      (n.links || []).forEach(function(lid) {
        if (localById[lid] && !localById[lid].deleted) sharedIds[lid] = true;
      });
    }
  });
  Object.keys(remoteMap).forEach(function(rid) {
    if (rid === '__team_roster__') return;
    sharedIds[rid] = true;
  });

  var allSharedKeys = Object.keys(sharedIds);

  for (var i = 0; i < allSharedKeys.length; i++) {
    var id = allSharedKeys[i];
    var loc = localById[id];
    var rem = remoteMap[id];

    if (loc && loc.deleted) {
      if (rem) {
        delete remoteMap[id];
        needPush = true;
      }
      continue;
    }

    if (loc && !rem) {
      remoteMap[id] = Object.assign({}, loc, { shared: true });
      needPush = true;
    } else if (rem && !loc) {
      var incoming = Object.assign({}, rem, { shared: true });
      await saveLocalNote(incoming);
      teamChanged = true;
    } else if (loc && rem) {
      var lastTeamTs = Number(localStorage.getItem('last_team_sync_ts') || '0');
      var bothEditedConcurrently = (
        lastTeamTs > 0 &&
        (loc.updatedAt || 0) > lastTeamTs &&
        (rem.updatedAt || 0) > lastTeamTs &&
        (loc.body || '') !== (rem.body || '')
      );

      if (bothEditedConcurrently) {
        var localNewer = (loc.updatedAt || 0) >= (rem.updatedAt || 0);
        var mergedBody = mergeSharedNoteBodies(loc.body, rem.body, localNewer);
        var winner = localNewer ? loc : rem;
        var mergedNote = Object.assign({}, winner, {
          body: mergedBody,
          shared: true,
          updatedAt: Math.max(loc.updatedAt || 0, rem.updatedAt || 0)
        });
        await saveLocalNote(mergedNote);
        remoteMap[id] = mergedNote;
        needPush = true;
        teamChanged = true;
      } else if ((loc.updatedAt || 0) > (rem.updatedAt || 0)) {
        remoteMap[id] = Object.assign({}, loc, { shared: true });
        needPush = true;
      } else if ((rem.updatedAt || 0) > (loc.updatedAt || 0) || !loc.shared || (loc.assignee || '') !== (rem.assignee || '') || (loc.dueDate || '') !== (rem.dueDate || '')) {
        await saveLocalNote(Object.assign({}, rem, { shared: true }));
        teamChanged = true;
      }
    }
  }




  

  // Синхронизируем фото и документы из общих заметок
  var mediaHashes = {};
  Object.keys(remoteMap).forEach(function(id) {
    var n = remoteMap[id];
    if (id === '__team_roster__') return;
    if (!n || n.deleted) return;
    (n.images || []).forEach(function(h) { mediaHashes[h] = true; });
    (n.attachments || []).forEach(function(a) { if (a && a.hash) mediaHashes[a.hash] = true; });
  });

  var hKeys = Object.keys(mediaHashes);
  for (var m = 0; m < hKeys.length; m++) {
    var h = hKeys[m];
    var locRec = await getLocalImage(h);
    if (locRec && !locRec.synced_team) {
      var b64 = locRec.base64 || (locRec.dataUrl ? locRec.dataUrl.split(',')[1] : '');
      if (b64) {
        var out = tCfg.e2eePassword ? await encryptCloudImageB64(b64, tCfg.e2eePassword) : b64;
        await driver.uploadImage(h, out);
        locRec.synced_team = true;
        await saveLocalImage(locRec);
      }
    } else if (!locRec) {
      var cloudB64 = await driver.downloadImage(h);
      var decB64 = cloudB64 ? await decryptCloudImageB64(cloudB64, tCfg.e2eePassword) : null;
      if (decB64) {
        var isPdf = (decB64.indexOf('JVBERi') === 0);
        var isZip = (decB64.indexOf('UEsDB') === 0);
        var mime = isPdf ? 'application/pdf' : (isZip ? 'application/octet-stream' : 'image/webp');
        await saveLocalImage({ hash: h, base64: decB64, dataUrl: 'data:' + mime + ';base64,' + decB64, synced_team: true });
      }
    }
  }

  if (needPush) {
    var payload = tCfg.e2eePassword ? await encryptCloudJson(remoteMap, tCfg.e2eePassword) : remoteMap;
    await driver.uploadIndex(payload, remoteData.meta);
  }
  localStorage.setItem('last_team_sync_ts', String(Date.now()));

  if (teamChanged) {
    if (typeof renderNotes === 'function') await renderNotes();
    if (typeof updateTasksBadge === 'function') await updateTasksBadge();
  }
  return true;
}





