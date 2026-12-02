var syncTimer = null;

function utf8ToB64(str) { return btoa(unescape(encodeURIComponent(str))); }
function b64ToUtf8(b64) { return decodeURIComponent(escape(atob(b64))); }

function getGHConfig() {
  return {
    owner: localStorage.getItem('gh_owner') || '',
    repo: localStorage.getItem('gh_repo') || '',
    token: localStorage.getItem('gh_token') || ''
  };
}

function setStatus(text) {
  var el = document.getElementById('statusText');
  if (el) el.textContent = text;
}

function scheduleSync() {
  clearTimeout(syncTimer);
  setStatus('Сохранено локально...');
  syncTimer = setTimeout(syncWithGitHub, 3500);
}

function ghRequest(path, method, body) {
  method = method || 'GET';
  var cfg = getGHConfig();
  if (!cfg.owner || !cfg.repo || !cfg.token) return Promise.reject(new Error('No config'));
  var url = 'https://github.com' + cfg.owner + '/' + cfg.repo + '/contents/' + path;
  var headers = {
    'Authorization': 'Bearer ' + cfg.token,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (body) headers['Content-Type'] = 'application/json';
  return fetch(url, {
    method: method, headers: headers, body: body ? JSON.stringify(body) : null, cache: 'no-store'
  }).then(function(res) {
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('GitHub API ' + res.status);
    return res.json();
  });
}

async function syncWithGitHub() {
  var cfg = getGHConfig();
  if (!cfg.owner || !cfg.repo || !cfg.token) {
    setStatus('Локальный режим (без облака)');
    return;
  }
  setStatus('Синхронизация...');
  try {
    var localNotes = await getAllNotes();
    for (var i = 0; i < localNotes.length; i++) {
      var note = localNotes[i];
      if (note.deleted) continue;
      var imgs = note.images || [];
      for (var j = 0; j < imgs.length; j++) {
        var hash = imgs[j];
        var imgRecord = await getLocalImage(hash);
        if (imgRecord && !imgRecord.synced) {
          var existing = await ghRequest('images/' + hash + '.webp');
          if (!existing) {
            await ghRequest('images/' + hash + '.webp', 'PUT', {
              message: 'Add image ' + hash, content: imgRecord.base64
            });
          }
          imgRecord.synced = true;
          await saveLocalImage(imgRecord);
        }
      }
    }

    var remoteIndexFile = await ghRequest('notally_index.json');
    var remoteMap = {};
    var indexSha = null;
    if (remoteIndexFile && remoteIndexFile.content) {
      indexSha = remoteIndexFile.sha;
      remoteMap = JSON.parse(b64ToUtf8(remoteIndexFile.content.replace(/\n/g, '')));
    }

    var localMap = {};
    localNotes.forEach(function(n) { localMap[n.id] = n; });
    var allIds = Array.from(new Set(Object.keys(localMap).concat(Object.keys(remoteMap))));
    var needPushIndex = false;

    for (var k = 0; k < allIds.length; k++) {
      var id = allIds[k];
      var loc = localMap[id], rem = remoteMap[id];
      if (loc && (!rem || loc.updatedAt > rem.updatedAt)) {
        remoteMap[id] = loc; needPushIndex = true;
      } else if (rem && (!loc || rem.updatedAt > loc.updatedAt)) {
        await saveLocalNote(rem);
        var remImgs = rem.images || [];
        for (var m = 0; m < remImgs.length; m++) {
          var rHash = remImgs[m];
          if (!(await getLocalImage(rHash))) {
            var imgFile = await ghRequest('images/' + rHash + '.webp');
            if (imgFile && imgFile.content) {
              var cleanB64 = imgFile.content.replace(/\n/g, '');
              await saveLocalImage({
                hash: rHash, base64: cleanB64, dataUrl: 'data:image/webp;base64,' + cleanB64, synced: true
              });
            }
          }
        }
      }
    }

    if (needPushIndex) {
      var payload = {
        message: 'Sync notes ' + new Date().toISOString(),
        content: utf8ToB64(JSON.stringify(remoteMap, null, 2))
      };
      if (indexSha) payload.sha = indexSha;
      await ghRequest('notally_index.json', 'PUT', payload);
    }

    if (typeof renderNotes === 'function') await renderNotes();
    setStatus('Синхронизировано в ' + new Date().toLocaleTimeString().slice(0, 5));
  } catch (err) {
    setStatus('Ошибка сети/API (данные локально)');
  }
}
