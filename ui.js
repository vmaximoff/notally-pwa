window.appConfirm = function(message, okLabel) {
  return new Promise(function(resolve) {
    var modal = document.getElementById('customConfirmModal');
    var textEl = document.getElementById('customConfirmText');
    var okBtn = document.getElementById('customConfirmOkBtn');
    var cancelBtn = document.getElementById('customConfirmCancelBtn');

    if (!modal || !textEl || !okBtn || !cancelBtn) {
      resolve(window.confirm(message));
      return;
    }

    textEl.textContent = message;
    okBtn.textContent = okLabel || 'Удалить';
    modal.style.display = 'flex';

    function cleanup(result) {
      modal.style.display = 'none';
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      modal.onclick = null;
      resolve(result);
    }

    okBtn.onclick = function() { cleanup(true); };
    cancelBtn.onclick = function() { cleanup(false); };
    modal.onclick = function(e) {
      if (e.target === modal) cleanup(false);
    };
  });
};


function openDrawer() {
  document.getElementById('sideDrawer').classList.add('open');
  document.getElementById('drawerBackdrop').classList.add('open');
  if (window.swRegistration) window.swRegistration.update().catch(function() {});
   if (typeof updateNotesBadge === 'function') updateNotesBadge();
  if (typeof updateTasksBadge === 'function') updateTasksBadge();
  if (typeof updatePhotosBadge === 'function') updatePhotosBadge();
  if (typeof updateDocsBadge === 'function') updateDocsBadge();
  if (typeof getStorageStats === 'function') {
    getStorageStats().then(function(stats) {
      var elN = document.getElementById('statNotes');
      var elI = document.getElementById('statImages');
      var elS = document.getElementById('statSize');
      if (elN) elN.textContent = stats.notesCount;
      if (elI) elI.textContent = stats.imagesCount;
      if (elS) elS.textContent = stats.sizeFormatted;
    });
  }
}




function closeDrawer() {
  document.getElementById('sideDrawer').classList.remove('open');
  document.getElementById('drawerBackdrop').classList.remove('open');
}

var ICON_LIST_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="4" cy="6" r="1.5" fill="currentColor" stroke="none"/><line x1="9" y1="6" x2="20" y2="6"/><circle cx="4" cy="12" r="1.5" fill="currentColor" stroke="none"/><line x1="9" y1="12" x2="20" y2="12"/><circle cx="4" cy="18" r="1.5" fill="currentColor" stroke="none"/><line x1="9" y1="18" x2="20" y2="18"/></svg>';
var ICON_GRID_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>';

function applyViewMode() {
  var grid = document.getElementById('notesGrid');
  var btn = document.getElementById('viewToggleBtn');
  var mode = localStorage.getItem('view_mode') || 'grid';
  if (!grid || !btn) return;

  grid.classList.remove('list-view', 'compact-view');

  if (mode === 'list') {
    grid.classList.add('list-view');
    btn.title = 'Режим: Список (нажмите для компактного)';
    btn.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>';
  } else if (mode === 'compact') {
    grid.classList.add('compact-view');
    btn.title = 'Режим: Компактный (нажмите для плитки)';
    btn.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="14" x2="21" y2="14"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';
  } else {
    btn.title = 'Режим: Плитка (нажмите для списка)';
    btn.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>';
  }
}



var ICON_MOON_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

var ICON_SUN_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';

function applyTheme() {
  var icon = document.getElementById('themeIcon');
  var text = document.getElementById('themeText');
  if (themeMode === 'dark') {
    document.body.classList.add('dark');
    if (icon) icon.innerHTML = ICON_SUN_SVG;
    if (text) text.textContent = 'Светлая тема';
  } else {
    document.body.classList.remove('dark');
    if (icon) icon.innerHTML = ICON_MOON_SVG;
    if (text) text.textContent = 'Тёмная тема';
  }
 
    var isDarkNow = document.body.classList.contains('dark');
   document.documentElement.classList.toggle('dark', isDarkNow);
  
  var activeColor = isDarkNow ? '#17212b' : '#f4f6f8';


  document.documentElement.style.backgroundColor = activeColor;
  document.body.style.backgroundColor = activeColor;
  document.documentElement.style.colorScheme = isDarkNow ? 'dark' : 'light';

  var metaTheme = document.getElementById('metaThemeColor');
  if (metaTheme) metaTheme.setAttribute('content', activeColor);




}


async function copyLightboxImage() {
  var imgEl = document.getElementById('lightboxImg');
  var btn = document.getElementById('copyLightboxBtn');
  if (!imgEl || !imgEl.src) return;

  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    alert('Ваш браузер не поддерживает копирование изображений в буфер обмена');
    return;
  }

  try {
    var img = new Image();
    img.src = imgEl.src;
    await new Promise(function(resolve, reject) {
      img.onload = resolve;
      img.onerror = reject;
    });

    var canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    var pngBlob = await new Promise(function(resolve) {
      canvas.toBlob(resolve, 'image/png');
    });

    if (!pngBlob) throw new Error('PNG conversion failed');

    await navigator.clipboard.write([
      new ClipboardItem({ 'image/png': pngBlob })
    ]);

    if (btn) {
      var origText = btn.textContent;
      btn.textContent = '✓ Скопировано';
      setTimeout(function() { btn.textContent = origText; }, 1400);
    }
    setStatus('Фото скопировано в буфер обмена');
  } catch (err) {
    console.error(err);
    setStatus('Не удалось скопировать фото');
  }
}



function bindUIEvents() {

  function onClick(id, fn) {
  var el = document.getElementById(id);
  if (el) el.onclick = fn;
  else console.warn('Missing DOM element #' + id);
}

  
  var btnBold = document.getElementById('btnBold');
  if (btnBold) {
    btnBold.onmousedown = function(e) {
      e.preventDefault();
      toggleInlineMarker('**');
    };
  }

  var btnCode = document.getElementById('btnCode');
  if (btnCode) {
    btnCode.onmousedown = function(e) {
      e.preventDefault();
      toggleInlineMarker('`');
    };
  }


    var btnComment = document.getElementById('btnComment');
  if (btnComment) {
    btnComment.onclick = function() { setActiveBlockType('comment'); };
  }

  
  var copyLightboxBtn = document.getElementById('copyLightboxBtn');
  if (copyLightboxBtn) {
    copyLightboxBtn.onclick = function(e) {
      e.stopPropagation();
      copyLightboxImage();
    };
  }


  var squashGhBtn = document.getElementById('squashGhHistoryBtn');
  if (squashGhBtn) {
    squashGhBtn.onclick = async function() {
      if (typeof isSyncing !== 'undefined' && isSyncing) {
        setStatus('Дождитесь окончания синхронизации...');
        return;
      }
      squashGhBtn.disabled = true;
      if (typeof window.squashGitHubHistory === 'function') {
        await window.squashGitHubHistory(true);
      }
      squashGhBtn.disabled = false;
    };
  }


  var bulkCancelBtn = document.getElementById('bulkCancelBtn');
  if (bulkCancelBtn) {
    bulkCancelBtn.onclick = function() { clearBulkSelection(); };
  }

  var bulkSelectAllBtn = document.getElementById('bulkSelectAllBtn');
  if (bulkSelectAllBtn) {
    bulkSelectAllBtn.onclick = function() { selectAllVisibleNotes(); };
  }

  var bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
  if (bulkDeleteBtn) {
    bulkDeleteBtn.onclick = function() { deleteSelectedNotesBulk(); };
  }


  var bulkColorBtn = document.getElementById('bulkColorBtn');
  if (bulkColorBtn) {
    bulkColorBtn.onclick = function() { toggleBulkColorPicker(); };
  }

  var bulkArchiveBtn = document.getElementById('bulkArchiveBtn');
  if (bulkArchiveBtn) {
    bulkArchiveBtn.onclick = function() { archiveSelectedNotesBulk(); };
  }


  

  var noteTitleInput = document.getElementById('noteTitle');
  if (noteTitleInput) {
    noteTitleInput.oninput = function() {
      autoResizeNoteTitle();
    };
    noteTitleInput.onkeydown = function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var firstBlock = document.querySelector('#noteBlocks .block-text');
        if (firstBlock) focusBlockText(firstBlock, false);
      }
    };
  }



  var pdfInputEl = document.getElementById('pdfInput');
  if (pdfInputEl) {
    pdfInputEl.onchange = async function(e) {
      var imgPicker = document.getElementById('imageSourcePicker');
      if (imgPicker) imgPicker.classList.remove('open');

      var files = Array.from(e.target.files || []);
      if (!files.length || !currentNote) return;

      for (var i = 0; i < files.length; i++) {
        try {
          setStatus('Загрузка PDF (' + (i + 1) + '/' + files.length + ')...');
          var parsed = await readPdfFileWithHash(files[i]);
          await saveLocalImage({
            hash: parsed.hash,
            base64: parsed.base64,
            dataUrl: parsed.dataUrl,
            mimeType: 'application/pdf',
            synced: false
          });
          if (!currentNote.attachments) currentNote.attachments = [];
          var already = currentNote.attachments.some(function(a) { return a.hash === parsed.hash; });
        
                    if (!already) {
            currentNote.attachments.push({
              hash: parsed.hash,
              name: parsed.name,
              size: parsed.size
            });
            currentNote._attachmentsDirty = true;
          }
        } catch (err) {
          alert(err.message || 'Ошибка чтения PDF');
        }
      }

      e.target.value = '';
      renderEditorAttachments();
      updateEditorMetaBar();
      setStatus('PDF прикреплён');
    };
  }

  

   var teamDbxAuthBtn = document.getElementById('teamDbxAuthBtn');
  if (teamDbxAuthBtn) {
    teamDbxAuthBtn.onclick = async function() {
      var appKey = document.getElementById('teamDbxAppKey').value.trim();
      if (!appKey) {
        alert('Сначала введите Dropbox App Key для Общего канала');
        return;
      }
      localStorage.setItem('team_enabled', '1');
      localStorage.setItem('team_provider', 'dropbox');
      localStorage.setItem('team_dbx_app_key', appKey);
      localStorage.setItem('team_my_name', (document.getElementById('teamMyName').value || '').trim());
      localStorage.setItem('team_members', (document.getElementById('teamMembers').value || '').trim());
      localStorage.setItem('team_e2ee_password', document.getElementById('teamE2eePassword').value || '');

      var array = new Uint8Array(32);
      crypto.getRandomValues(array);
      var verifier = btoa(String.fromCharCode.apply(null, array))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      sessionStorage.setItem('dbx_pkce_verifier', verifier);
      sessionStorage.setItem('dbx_pkce_target', 'team');

      var data = new TextEncoder().encode(verifier);
      var digest = await crypto.subtle.digest('SHA-256', data);
      var challenge = btoa(String.fromCharCode.apply(null, new Uint8Array(digest)))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

     // var redirectUri = window.location.origin + window.location.pathname;
      var redirectUri = (window.location.origin + window.location.pathname).replace(/index\.html$/, '');

      var dbxAuthBase = ['https', '://', 'www.', 'dropbox.com', '/oauth2/authorize?client_id='].join('');
      window.location.href = dbxAuthBase +
        encodeURIComponent(appKey) +
        '&response_type=code&token_access_type=offline' +
        '&code_challenge=' + encodeURIComponent(challenge) +
        '&code_challenge_method=S256' +
        '&redirect_uri=' + encodeURIComponent(redirectUri);
    };
  }


  
  
  document.getElementById('menuTagsBtn').onclick = function() {
    closeDrawer();
    activeTagFilter = '';
    var sInput = document.getElementById('searchInput');
    if (sInput) sInput.value = '';
    switchScreen('tags');
  };

    var menuPhotosBtn = document.getElementById('menuPhotosBtn');
  if (menuPhotosBtn) {
    menuPhotosBtn.onclick = function() {
      closeDrawer();
      switchScreen('photos');
    };
  }


var menuDocsBtn = document.getElementById('menuDocsBtn');
if (menuDocsBtn) {
  menuDocsBtn.onclick = function() {
    closeDrawer();
    switchScreen('docs');
  };
}

  

    var menuGraphBtn = document.getElementById('menuGraphBtn');
  if (menuGraphBtn) {
    menuGraphBtn.onclick = function() {
      closeDrawer();
      switchScreen('graph');
    };
  }

  var graphTagsBtn = document.getElementById('graphTagsBtn');
  if (graphTagsBtn) {
    graphTagsBtn.onclick = function() { toggleGraphTagEdges(); };
  }

  var graphOrphansBtn = document.getElementById('graphOrphansBtn');
  if (graphOrphansBtn) {
    graphOrphansBtn.onclick = function() { toggleGraphOrphans(); };
  }


  document.getElementById('backToTagsBtn').onclick = function() {
    activeTagFilter = '';
    var sInput = document.getElementById('searchInput');
    if (sInput) sInput.value = '';
    switchScreen('tags');
  };


  function buildTransferPayload() {
    var payload = {
      p: document.getElementById('cloudProvider').value,
      go: document.getElementById('ghOwner').value.trim(),
      gr: document.getElementById('ghRepo').value.trim(),
      gt: document.getElementById('ghToken').value.trim(),
      yc: document.getElementById('ydClientId').value.trim(),
      yt: document.getElementById('ydToken').value.trim(),
      yp: document.getElementById('ydProxy').value.trim(),
      da: document.getElementById('dbxAppKey').value.trim(),
      dr: document.getElementById('dbxRefreshToken').value.trim(),
      ee: document.getElementById('e2eeEnabled').checked ? 1 : 0,
      ep: document.getElementById('e2eePassword').value
    };
    var bytes = new TextEncoder().encode(JSON.stringify(payload));
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return 'JOTALLY_CFG:' + btoa(bin);
  }

  function applyTransferPayload(rawStr) {
    var clean = (rawStr || '').trim();
    if (clean.indexOf('JOTALLY_CFG:') !== 0) {
      alert('Неверный формат ключа переноса');
      return false;
    }
    try {
      var bin = atob(clean.slice('JOTALLY_CFG:'.length));
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var obj = JSON.parse(new TextDecoder().decode(bytes));

      if (obj.p) {
        document.getElementById('cloudProvider').value = obj.p;
        toggleProviderFields(obj.p);
      }
      if (obj.go !== undefined) document.getElementById('ghOwner').value = obj.go;
      if (obj.gr !== undefined) document.getElementById('ghRepo').value = obj.gr;
      if (obj.gt !== undefined) document.getElementById('ghToken').value = obj.gt;
      if (obj.yc !== undefined) document.getElementById('ydClientId').value = obj.yc;
      if (obj.yt !== undefined) document.getElementById('ydToken').value = obj.yt;
      if (obj.yp !== undefined) document.getElementById('ydProxy').value = obj.yp;
      if (obj.da !== undefined) document.getElementById('dbxAppKey').value = obj.da;
      if (obj.dr !== undefined) document.getElementById('dbxRefreshToken').value = obj.dr;

      var e2eeCheck = document.getElementById('e2eeEnabled');
      var e2eePass = document.getElementById('e2eePassword');
      var e2eeBox = document.getElementById('e2eePasswordBox');
      if (e2eeCheck) e2eeCheck.checked = !!obj.ee;
      if (e2eePass) e2eePass.value = obj.ep || '';
      if (e2eeBox) e2eeBox.style.display = obj.ee ? 'flex' : 'none';
      return true;
    } catch (e) {
      alert('Не удалось прочитать ключ настроек');
      return false;
    }
  }

  var qrStream = null;
  function stopQrScanner() {
    if (qrStream) {
      qrStream.getTracks().forEach(function(t) { t.stop(); });
      qrStream = null;
    }
    var vid = document.getElementById('qrScannerVideo');
    if (vid) {
      vid.srcObject = null;
      vid.style.display = 'none';
    }
  }

   var showQrBtn = document.getElementById('showConfigQrBtn');
  if (showQrBtn) {
    showQrBtn.onclick = function() {
      var box = document.getElementById('configQrBox');
      var holder = document.getElementById('configQrCanvas');

      // Если контейнера нет в index.html — создаём его автоматически сразу под кнопками
      if (!box) {
        box = document.createElement('div');
        box.id = 'configQrBox';
        box.style.cssText = 'display:none; flex-direction:column; align-items:center; gap:8px; padding:12px; margin-top:8px; background:#ffffff; border-radius:12px; border:1px solid var(--border);';
        holder = document.createElement('div');
        holder.id = 'configQrCanvas';
        var copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'fmt-btn';
        copyBtn.style.cssText = 'font-size:12.5px; padding:6px 12px; color:#202124;';
        copyBtn.textContent = 'Скопировать ключ текстом';
        copyBtn.onclick = async function() {
          await navigator.clipboard.writeText(buildTransferPayload());
          setStatus('Ключ настроек скопирован');
        };
        box.appendChild(holder);
        box.appendChild(copyBtn);
        showQrBtn.parentElement.parentElement.appendChild(box);
      }

      if (box.style.display === 'flex') {
        box.style.display = 'none';
        return;
      }

      var tokenStr = buildTransferPayload();
      holder.innerHTML = '';
      if (typeof renderQrSvg === 'function') {
        var svgHtml = renderQrSvg(tokenStr);
        if (svgHtml) {
          holder.innerHTML = svgHtml;
          var svg = holder.querySelector('svg');
          if (svg) {
            svg.style.width = '210px';
            svg.style.height = '210px';
            svg.style.display = 'block';
          }
        } else {
          holder.innerHTML = '<div style="font-size:12px; color:#555; text-align:center;">Ключ слишком длинный для QR.<br>Нажмите «Скопировать ключ текстом» ниже.</div>';
        }
      } else {
        holder.innerHTML = '<div style="font-size:12px; color:#d93025; text-align:center;">Модуль qrcode.js не подключён.<br>Используйте «Скопировать ключ текстом» ниже.</div>';
      }
      box.style.display = 'flex';
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
  }

  var copyKeyBtn = document.getElementById('copyConfigKeyBtn');
  if (copyKeyBtn) {
    copyKeyBtn.onclick = async function() {
      var tokenStr = buildTransferPayload();
      await navigator.clipboard.writeText(tokenStr);
      setStatus('Ключ настроек скопирован');
    };
  }

   var scanQrBtn = document.getElementById('scanConfigQrBtn');
  if (scanQrBtn) {
    scanQrBtn.onclick = async function() {
      var modal = document.getElementById('importConfigModal');
      if (!modal) return;

      document.body.appendChild(modal);
      modal.style.cssText = 'position:fixed; inset:0; z-index:99999; display:flex; align-items:center; justify-content:center; padding:16px; background:rgba(0, 0, 0, 0.6); backdrop-filter:blur(3px); box-sizing:border-box;';

      // Если внутренняя карточка ещё не обёрнута — оборачиваем содержимое в аккуратный контейнер
      var card = modal.querySelector('.qr-modal-card');
      if (!card) {
        card = document.createElement('div');
        card.className = 'qr-modal-card';
        while (modal.firstChild) {
          card.appendChild(modal.firstChild);
        }
        modal.appendChild(card);
      }
      card.style.cssText = 'width:100%; max-width:340px; max-height:88dvh; overflow-y:auto; background:var(--surface); color:var(--text); border:1px solid var(--border); border-radius:16px; padding:18px; box-shadow:0 12px 32px rgba(0, 0, 0, 0.32); text-align:left; box-sizing:border-box;';

      var inp = document.getElementById('importConfigKeyInput');
      if (inp) {
        inp.value = '';
        inp.style.cssText = 'width:100%; box-sizing:border-box; padding:10px 12px; margin-bottom:14px; border:1px solid var(--border); border-radius:10px; background:var(--bg); color:var(--text); font-size:14px;';
      }

      var vidEl = document.getElementById('qrScannerVideo');
      if (vidEl) {
        vidEl.style.cssText = 'display:none; width:100%; height:220px; object-fit:cover; border-radius:12px; margin-bottom:12px; background:#000;';
      }

      modal.classList.add('open');

            if ('BarcodeDetector' in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          var detector = new BarcodeDetector({ formats: ['qr_code'] });

          // 1. Получаем первичный доступ к задней камере, чтобы открылись названия модулей (labels)
          var initialStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false
          });

          // 2. На Samsung S24 / мультимодульных камерах выбираем основной сенсор (без ultra/wide/tele/macro)
          var selectedDeviceId = null;
          try {
            if (navigator.mediaDevices.enumerateDevices) {
              var devices = await navigator.mediaDevices.enumerateDevices();
              var backCams = devices.filter(function(d) {
                if (d.kind !== 'videoinput') return false;
                var lbl = (d.label || '').toLowerCase();
                return lbl.indexOf('back') !== -1 || lbl.indexOf('rear') !== -1 || lbl.indexOf('environment') !== -1;
              });
              if (backCams.length > 1) {
                var mainCam = backCams.find(function(d) {
                  var lbl = (d.label || '').toLowerCase();
                  return lbl.indexOf('camera2 0') !== -1 ||
                         (lbl.indexOf('wide') === -1 && lbl.indexOf('ultra') === -1 && lbl.indexOf('tele') === -1 && lbl.indexOf('macro') === -1);
                });
                if (mainCam) selectedDeviceId = mainCam.deviceId;
              }
            }
          } catch (enumErr) {}

          qrStream = initialStream;
          var curTrack = initialStream.getVideoTracks()[0];
          var curSettings = (curTrack && curTrack.getSettings) ? curTrack.getSettings() : {};

          if (selectedDeviceId && curSettings.deviceId !== selectedDeviceId) {
            initialStream.getTracks().forEach(function(t) { t.stop(); });
            qrStream = await navigator.mediaDevices.getUserMedia({
              video: {
                deviceId: { exact: selectedDeviceId },
                width: { ideal: 1280 },
                height: { ideal: 720 }
              },
              audio: false
            });
          }

          // 3. Включаем непрерывный автофокус (continuous) и лёгкий зум ~1.3x для чёткой фокусировки вблизи
          var activeTrack = qrStream.getVideoTracks()[0];
          if (activeTrack && activeTrack.getCapabilities && activeTrack.applyConstraints) {
            try {
              var caps = activeTrack.getCapabilities();
              var adv = [];
              if (Array.isArray(caps.focusMode) && caps.focusMode.indexOf('continuous') !== -1) {
                adv.push({ focusMode: 'continuous' });
              }
              if (caps.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number') {
                var targetZoom = Math.min(Math.max(1.3, caps.zoom.min), caps.zoom.max);
                if (targetZoom > caps.zoom.min) {
                  adv.push({ zoom: targetZoom });
                }
              }
              if (adv.length > 0) {
                await activeTrack.applyConstraints({ advanced: adv });
              }
            } catch (focusErr) {}
          }

          var vid = document.getElementById('qrScannerVideo');
          vid.srcObject = qrStream;
          vid.style.display = 'block';
          await vid.play();

          var scanLoop = async function() {
            if (!qrStream) return;
            try {
              var codes = await detector.detect(vid);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                if (applyTransferPayload(codes[0].rawValue)) {
                  stopQrScanner();
                  modal.classList.remove('open');
                  modal.style.display = 'none';
                  setStatus('Настройки перенесены — нажмите «Сохранить»');
                  return;
                }
              }
            } catch (e) {}
            requestAnimationFrame(scanLoop);
          };
          requestAnimationFrame(scanLoop);
        } catch (err) {}
      }



      
    };
  }


  var closeImportCfgBtn = document.getElementById('closeImportConfigBtn');
  if (closeImportCfgBtn) {
    closeImportCfgBtn.onclick = function() {
      stopQrScanner();
      var m = document.getElementById('importConfigModal');
      if (m) {
        m.classList.remove('open');
        m.style.display = 'none';
      }
    };
  }

  var applyImportCfgBtn = document.getElementById('applyImportConfigBtn');
  if (applyImportCfgBtn) {
    applyImportCfgBtn.onclick = function() {
      var val = document.getElementById('importConfigKeyInput').value;
      if (applyTransferPayload(val)) {
        stopQrScanner();
        var m = document.getElementById('importConfigModal');
        if (m) {
          m.classList.remove('open');
          m.style.display = 'none';
        }
        setStatus('Настройки перенесены — нажмите «Сохранить»');
      }
    };
  }


  var applyImportCfgBtn = document.getElementById('applyImportConfigBtn');
  if (applyImportCfgBtn) {
    applyImportCfgBtn.onclick = function() {
      var val = document.getElementById('importConfigKeyInput').value;
      if (applyTransferPayload(val)) {
        stopQrScanner();
        var m = document.getElementById('importConfigModal');
        if (m) {
          m.classList.remove('open');
          m.style.display = 'none';
        }
        setStatus('Настройки перенесены — нажмите «Сохранить»');
      }
    };
  }



  
//обработчик для мобильных экранов — он удержит верхнюю шапку редактора на месте и прижмёт нижнюю панель с кнопками форматирования над клавиатурой
  if (window.visualViewport) {
    var syncModalToViewport = function() {
      if (window.innerWidth >= 900) return;
      var modal = document.getElementById('editorModal');
      if (!modal || !modal.classList.contains('open')) return;
      var vv = window.visualViewport;
      modal.style.height = vv.height + 'px';
      modal.style.top = vv.offsetTop + 'px';
      modal.style.bottom = 'auto';
    };
    window.visualViewport.addEventListener('resize', syncModalToViewport);
    window.visualViewport.addEventListener('scroll', syncModalToViewport);
  }


  
  
//переход в корзину, восстановление заметки и её полное стирание с удалением WebP-картинок 
    document.getElementById('menuTrashBtn').onclick = function() {
    closeDrawer();
    switchScreen('trash');
  };


  var menuArchiveBtn = document.getElementById('menuArchiveBtn');
  if (menuArchiveBtn) {
    menuArchiveBtn.onclick = function() {
      closeDrawer();
      switchScreen('archive');
    };
  }

  var archiveNoteBtn = document.getElementById('archiveNoteBtn');
  if (archiveNoteBtn) {
    archiveNoteBtn.onclick = async function() {
      if (!currentNote) return;
      currentNote.title = document.getElementById('noteTitle').value.trim();
      currentNote.body = serializeEditorBlocks();
      currentNote.tags = parseTags(document.getElementById('noteTags').value);
      currentNote.archived = true;
      currentNote.pinned = false;
      currentNote.updatedAt = Date.now();
      await saveLocalNote(currentNote);
      currentNote = null;
      document.getElementById('editorModal').classList.remove('open');
      if (typeof highlightActiveCard === 'function') highlightActiveCard();
      await renderNotes();
      if (typeof updateMenuBadges === 'function') await updateMenuBadges();
      scheduleSync();
      setStatus('Перемещено в архив');
    };
  }

  var unarchiveNoteBtn = document.getElementById('unarchiveNoteBtn');
  if (unarchiveNoteBtn) {
    unarchiveNoteBtn.onclick = async function() {
      if (!currentNote) return;
      currentNote.title = document.getElementById('noteTitle').value.trim();
      currentNote.body = serializeEditorBlocks();
      currentNote.tags = parseTags(document.getElementById('noteTags').value);
      currentNote.archived = false;
      currentNote.updatedAt = Date.now();
      await saveLocalNote(currentNote);
      currentNote = null;
      document.getElementById('editorModal').classList.remove('open');
      if (typeof highlightActiveCard === 'function') highlightActiveCard();
      await renderNotes();
      if (typeof updateMenuBadges === 'function') await updateMenuBadges();
      scheduleSync();
      setStatus('Возвращено из архива');
    };
  }


  
    var noteTagsEl = document.getElementById('noteTags');
  if (noteTagsEl) {
    noteTagsEl.oninput = function() { renderTagSuggestions(); };
    noteTagsEl.onfocus = function() { renderTagSuggestions(); };
  }


  document.getElementById('restoreNoteBtn').onclick = async function() {
    if (!currentNote) return;
    currentNote.deleted = false;
    currentNote.purged = false;
    currentNote.updatedAt = Date.now();
    await saveLocalNote(currentNote);
    document.getElementById('editorModal').classList.remove('open');
    await renderNotes();
    if (typeof updateMenuBadges === 'function') await updateMenuBadges();
    scheduleSync();
  };

  var purgeBtn = document.getElementById('purgeNoteBtn');
  if (purgeBtn) {
    purgeBtn.onclick = async function() {
      if (!currentNote) return;
      var ok = await appConfirm('Стереть заметку и её файлы навсегда без возможности восстановления?', 'Стереть навсегда');
      if (!ok) return;

      // 1. Удаляем прикреплённые WebP-картинки из локальной базы
      var imgsToRemove = (currentNote.images || []).slice();
      for (var i = 0; i < imgsToRemove.length; i++) {
        await deleteLocalImage(imgsToRemove[i]);
      }

      // 2. Удаляем прикреплённые PDF-файлы из локальной базы
      var attsToRemove = (currentNote.attachments || []).slice();
      for (var j = 0; j < attsToRemove.length; j++) {
        if (attsToRemove[j] && attsToRemove[j].hash) {
          await deleteLocalImage(attsToRemove[j].hash);
        }
      }

      // 3. Сохраняем «надгробие» (purged: true), чтобы синхронизация удалила заметку и в облаке
      var idToPurge = currentNote.id;
      currentNote = null;

      var modal = document.getElementById('editorModal');
      if (modal) modal.classList.remove('open');
      if (typeof highlightActiveCard === 'function') highlightActiveCard();

      await saveLocalNote({
        id: idToPurge,
        title: '',
        body: '',
        tags: [],
        links: [],
        images: [],
        attachments: [],
        color: '#ffffff',
        pinned: false,
        archived: false,
        deleted: true,
        purged: true,
        updatedAt: Date.now()
      });

      if (typeof removeBacklinksToNote === 'function') {
        await removeBacklinksToNote(idToPurge);
      }

      await renderNotes();
      if (typeof updateMenuBadges === 'function') await updateMenuBadges();
      if (typeof updateNotesBadge === 'function') await updateNotesBadge();
      if (typeof updateTasksBadge === 'function') await updateTasksBadge();
      if (typeof updatePhotosBadge === 'function') await updatePhotosBadge();
      if (typeof updateDocsBadge === 'function') await updateDocsBadge();
      if (typeof scheduleSync === 'function') scheduleSync();
      setStatus('Заметка стёрта навсегда');
    };
  }



  
  // Форматирование и лайтбокс
  document.getElementById('btnText').onclick = function() { setActiveBlockType('text'); };
  document.getElementById('btnSubh').onclick = function() { setActiveBlockType('subh'); };
  document.getElementById('btnBullet').onclick = function() { setActiveBlockType('bullet'); };
  document.getElementById('btnCheck').onclick = function() { setActiveBlockType('check'); };
  document.getElementById('btnQuote').onclick = function() { setActiveBlockType('quote'); };

  document.getElementById('btnLink').onclick = function() { openLinkPicker(); };
  document.getElementById('closeLinkPickerBtn').onclick = function() {
    document.getElementById('linkPickerModal').classList.remove('open');
  };
  document.getElementById('linkPickerModal').onclick = function(e) {
    if (e.target.id === 'linkPickerModal') document.getElementById('linkPickerModal').classList.remove('open');
  };

  
  document.getElementById('closeLightboxBtn').onclick = function() {
    document.getElementById('lightboxModal').classList.remove('open');
  };
  document.getElementById('lightboxModal').onclick = function(e) {
    if (e.target.id === 'lightboxModal') document.getElementById('lightboxModal').classList.remove('open');
  };

  // Создание, закрытие и удаление заметки
    document.getElementById('toggleEditModeBtn').onclick = async function() {
    if (isEditorReadMode) {
      applyEditorMode(false);
      var firstBlock = document.querySelector('#noteBlocks .block-text');
      if (firstBlock) focusBlockText(firstBlock, true);
    } else {
      // Сохраняем текущие правки и переводим в режим чтения
      currentNote.title = document.getElementById('noteTitle').value.trim();
      currentNote.body = serializeEditorBlocks();
      currentNote.tags = parseTags(document.getElementById('noteTags').value);
      currentNote.updatedAt = Date.now();
      await saveLocalNote(currentNote);
      await renderNotes();
      if (currentScreen === 'tasks') await renderTasksScreen();
      scheduleSync();
      applyEditorMode(true);
    }
  };

  document.getElementById('pinNoteBtn').onclick = async function() {
    if (!currentNote) return;
    currentNote.pinned = !currentNote.pinned;
    applyPinButtonState();

    // Сохраняем сразу, чтобы звёздочка в левом списке и счётчик "Важные" обновлялись без закрытия заметки
    if (!currentNote.deleted) {
      currentNote.title = document.getElementById('noteTitle').value.trim();
      currentNote.body = serializeEditorBlocks();
      currentNote.tags = parseTags(document.getElementById('noteTags').value);
      currentNote.updatedAt = Date.now();
      await saveLocalNote(currentNote);
      await renderNotes();
      if (typeof updateMenuBadges === 'function') await updateMenuBadges();
      scheduleSync();
    }
  };


  var shareNoteBtn = document.getElementById('shareNoteBtn');
  if (shareNoteBtn) {
    shareNoteBtn.onclick = function() {
      shareCurrentNote();
    };
  }

  var copyNoteBtn = document.getElementById('copyNoteBtn');
  if (copyNoteBtn) {
    copyNoteBtn.onclick = function() {
      copyCurrentNote();
    };
  }


  
  document.getElementById('addImageBtn').onclick = function(e) {
    e.stopPropagation();
    var colorPicker = document.getElementById('colorPicker');
    if (colorPicker) colorPicker.classList.remove('open');
    var imgPicker = document.getElementById('imageSourcePicker');
    if (imgPicker) imgPicker.classList.toggle('open');
  };

  document.getElementById('colorPaletteBtn').onclick = function(e) {
    e.stopPropagation();
    var imgPicker = document.getElementById('imageSourcePicker');
    if (imgPicker) imgPicker.classList.remove('open');
    var picker = document.getElementById('colorPicker');
    if (picker) picker.classList.toggle('open');
  };

  document.getElementById('editorModal').onclick = function(e) {
    var picker = document.getElementById('colorPicker');
    if (picker && picker.classList.contains('open') && !picker.contains(e.target) && !e.target.closest('#colorPaletteBtn')) {
      picker.classList.remove('open');
    }
    var imgPicker = document.getElementById('imageSourcePicker');
    if (imgPicker && imgPicker.classList.contains('open') && !imgPicker.contains(e.target) && !e.target.closest('#addImageBtn')) {
      imgPicker.classList.remove('open');
    }
  };


  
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
    var deletedId = currentNote.id;
    currentNote.deleted = true;
    currentNote.archived = false;
    currentNote.pinned = false;

    currentNote.updatedAt = Date.now();
    await saveLocalNote(currentNote);
    await removeBacklinksToNote(deletedId);
    currentNote = null;
    document.getElementById('editorModal').classList.remove('open');
    if (typeof highlightActiveCard === 'function') highlightActiveCard();
    await renderNotes();
    if (typeof updateMenuBadges === 'function') await updateMenuBadges();
    scheduleSync();
  };



  // Загрузка картинок
  async function handleSelectedImageFile(file) {
    if (!file || !currentNote) return;
    var compressed = await compressImageToWebP(file);
    await saveLocalImage({ hash: compressed.hash, dataUrl: compressed.dataUrl, base64: compressed.base64, synced: false });
    currentNote.images.push(compressed.hash);
    await renderEditorImages();
  }

  document.getElementById('imageInput').onchange = async function(e) {
    var imgPicker = document.getElementById('imageSourcePicker');
    if (imgPicker) imgPicker.classList.remove('open');

    var files = Array.from(e.target.files || []);
    if (!files.length || !currentNote) return;

    for (var i = 0; i < files.length; i++) {
      setStatus(files.length > 1 ? ('Сжатие фото ' + (i + 1) + ' из ' + files.length + '...') : 'Сжатие фото...');
      var compressed = await compressImageToWebP(files[i]);
      if (compressed && compressed.hash) {
        await saveLocalImage({ hash: compressed.hash, dataUrl: compressed.dataUrl, base64: compressed.base64, synced: false });
        if (!currentNote.images) currentNote.images = [];
        if (currentNote.images.indexOf(compressed.hash) === -1) {
          currentNote.images.push(compressed.hash);
        }
      }
    }

    e.target.value = '';
    await renderEditorImages();
    setStatus(files.length > 1 ? ('Добавлено фото: ' + files.length) : 'Фото добавлено');
  };



  document.getElementById('cameraInput').onchange = async function(e) {
    var imgPicker = document.getElementById('imageSourcePicker');
    if (imgPicker) imgPicker.classList.remove('open');
    await handleSelectedImageFile(e.target.files[0]);
    e.target.value = '';
  };


  // Меню, тема, вид и настройки
  document.getElementById('menuBtn').onclick = openDrawer;
  document.getElementById('closeDrawerBtn').onclick = closeDrawer;
  document.getElementById('drawerBackdrop').onclick = closeDrawer;

  document.getElementById('viewToggleBtn').onclick = function() {
    var cur = localStorage.getItem('view_mode') || 'grid';
    var next = (cur === 'grid') ? 'list' : (cur === 'list' ? 'compact' : 'grid');
    localStorage.setItem('view_mode', next);
    applyViewMode();
  };


  document.getElementById('menuThemeBtn').onclick = function() {
    themeMode = (themeMode === 'light') ? 'dark' : 'light';
    localStorage.setItem('notally_theme', themeMode);
    applyTheme();
    renderNotes();
    closeDrawer();
  };


    var menuLangBtn = document.getElementById('menuLangBtn');
  if (menuLangBtn) {
    menuLangBtn.onclick = function() {
      if (typeof toggleAppLanguage === 'function') {
        toggleAppLanguage();
      }
      closeDrawer();
    };
  }


  document.getElementById('menuSyncBtn').onclick = function() {
    closeDrawer();
    syncWithGitHub();
  };

  
function toggleProviderFields(provider) {
  document.getElementById('ghFields').style.display = (provider === 'github') ? 'flex' : 'none';
  document.getElementById('ydFields').style.display = (provider === 'yandex') ? 'flex' : 'none';
  document.getElementById('dbxFields').style.display = (provider === 'dropbox') ? 'flex' : 'none';
}






  
  document.getElementById('cloudProvider').onchange = function(e) {
    toggleProviderFields(e.target.value);
  };

   document.getElementById('ydAuthBtn').onclick = function() {
    var cid = document.getElementById('ydClientId').value.trim();
    if (!cid) {
      alert('Сначала введите ClientID приложения из oauth.yandex.ru');
      return;
    }
    localStorage.setItem('yd_client_id', cid);
    localStorage.setItem('sync_provider', 'yandex');
    var oauthHost = ['https', '://', 'oauth.', 'yandex.ru'].join('');
    window.location.href = oauthHost + '/authorize?response_type=token&client_id=' + encodeURIComponent(cid);
  };


  document.getElementById('menuSettingsBtn').onclick = function() {
    closeDrawer();
    var cfg = getSyncConfig();
    document.getElementById('cloudProvider').value = cfg.provider;
    toggleProviderFields(cfg.provider);
    document.getElementById('ghOwner').value = cfg.ghOwner;
    document.getElementById('ghRepo').value = cfg.ghRepo;
    document.getElementById('ghToken').value = cfg.ghToken;
    document.getElementById('ydClientId').value = cfg.ydClientId;
    document.getElementById('ydToken').value = cfg.ydToken;
    document.getElementById('ydProxy').value = cfg.ydProxy;
    document.getElementById('dbxAppKey').value = cfg.dbxAppKey;
    document.getElementById('dbxRefreshToken').value = cfg.dbxRefreshToken;

    var e2eeCheck = document.getElementById('e2eeEnabled');
    var e2eePass = document.getElementById('e2eePassword');
    var e2eeBox = document.getElementById('e2eePasswordBox');
    if (e2eeCheck) e2eeCheck.checked = !!cfg.e2eeEnabled;
    if (e2eePass) e2eePass.value = cfg.e2eePassword || '';
    if (e2eeBox) e2eeBox.style.display = cfg.e2eeEnabled ? 'flex' : 'none';

    // Заполняем поля Общего канала (Команда)
    if (typeof getTeamConfig === 'function') {
      var tCfg = getTeamConfig();
      var tCheck = document.getElementById('teamEnabled');
      var tBox = document.getElementById('teamSettingsBox');
      if (tCheck) tCheck.checked = !!tCfg.enabled;
      if (tBox) tBox.style.display = tCfg.enabled ? 'flex' : 'none';
      if (document.getElementById('teamMyName')) document.getElementById('teamMyName').value = tCfg.myName || '';
      if (document.getElementById('teamMembers')) document.getElementById('teamMembers').value = (tCfg.members || []).join(', ');
      if (document.getElementById('teamProvider')) {
        document.getElementById('teamProvider').value = tCfg.provider || 'github';
        toggleTeamProvFields(tCfg.provider || 'github');
      }
      if (document.getElementById('teamGhOwner')) document.getElementById('teamGhOwner').value = tCfg.ghOwner || '';
      if (document.getElementById('teamGhRepo')) document.getElementById('teamGhRepo').value = tCfg.ghRepo || '';
      if (document.getElementById('teamGhToken')) document.getElementById('teamGhToken').value = tCfg.ghToken || '';
      if (document.getElementById('teamYdToken')) document.getElementById('teamYdToken').value = tCfg.ydToken || '';
      if (document.getElementById('teamYdProxy')) document.getElementById('teamYdProxy').value = tCfg.ydProxy || '';
      if (document.getElementById('teamDbxAppKey')) document.getElementById('teamDbxAppKey').value = tCfg.dbxAppKey || '';
      if (document.getElementById('teamDbxRefreshToken')) document.getElementById('teamDbxRefreshToken').value = tCfg.dbxRefreshToken || '';
      if (document.getElementById('teamE2eePassword')) document.getElementById('teamE2eePassword').value = tCfg.e2eePassword || '';
    }

    document.getElementById('settingsModal').classList.add('open');
  };



  document.getElementById('closeSettingsBtn').onclick = function() {
    document.getElementById('settingsModal').classList.remove('open');
    var qrBox = document.getElementById('configQrBox'); if (qrBox) qrBox.style.display = 'none';
  };

  document.getElementById('saveSettingsBtn').onclick = function() {
    var e2eeCheck = document.getElementById('e2eeEnabled');
    var e2eePass = document.getElementById('e2eePassword');
    var isE2ee = e2eeCheck ? e2eeCheck.checked : false;
    var pass = e2eePass ? e2eePass.value : '';

    if (isE2ee && !pass) {
      alert('Введите мастер-пароль для шифрования данных в облаке');
      return;
    }

    localStorage.setItem('sync_provider', document.getElementById('cloudProvider').value);
    localStorage.setItem('gh_owner', document.getElementById('ghOwner').value.trim());
    localStorage.setItem('gh_repo', document.getElementById('ghRepo').value.trim());
    localStorage.setItem('gh_token', document.getElementById('ghToken').value.trim());
    localStorage.setItem('yd_client_id', document.getElementById('ydClientId').value.trim());
    localStorage.setItem('yd_token', document.getElementById('ydToken').value.trim());
    localStorage.setItem('yd_proxy', document.getElementById('ydProxy').value.trim().replace(/\/+$/, ''));
    localStorage.setItem('dbx_app_key', document.getElementById('dbxAppKey').value.trim());
    localStorage.setItem('dbx_refresh_token', document.getElementById('dbxRefreshToken').value.trim());

     localStorage.setItem('e2ee_enabled', isE2ee ? '1' : '0');
    localStorage.setItem('e2ee_password', pass);

    // Сохраняем настройки Общего канала (Команда)
    var tCheckEl = document.getElementById('teamEnabled');
    if (tCheckEl) {
      localStorage.setItem('team_enabled', tCheckEl.checked ? '1' : '0');
      localStorage.setItem('team_my_name', (document.getElementById('teamMyName').value || '').trim());
      localStorage.setItem('team_members', (document.getElementById('teamMembers').value || '').trim());
      localStorage.setItem('team_provider', document.getElementById('teamProvider').value || 'github');
      localStorage.setItem('team_gh_owner', (document.getElementById('teamGhOwner').value || '').trim());
      localStorage.setItem('team_gh_repo', (document.getElementById('teamGhRepo').value || '').trim());
      localStorage.setItem('team_gh_token', (document.getElementById('teamGhToken').value || '').trim());
      localStorage.setItem('team_yd_token', (document.getElementById('teamYdToken').value || '').trim());
      localStorage.setItem('team_yd_proxy', (document.getElementById('teamYdProxy').value || '').trim().replace(/\/+$/, ''));
      localStorage.setItem('team_dbx_app_key', (document.getElementById('teamDbxAppKey').value || '').trim());
      localStorage.setItem('team_dbx_refresh_token', (document.getElementById('teamDbxRefreshToken').value || '').trim());
      localStorage.setItem('team_e2ee_password', document.getElementById('teamE2eePassword').value || '');
    }

    document.getElementById('settingsModal').classList.remove('open');
    syncWithCloud();
  };



  var e2eeCheckEl = document.getElementById('e2eeEnabled');
  var e2eeBoxEl = document.getElementById('e2eePasswordBox');
  if (e2eeCheckEl && e2eeBoxEl) {
    e2eeCheckEl.onchange = function() {
      e2eeBoxEl.style.display = e2eeCheckEl.checked ? 'flex' : 'none';
    };
  }

  var cancelDecryptBtn = document.getElementById('cancelDecryptPromptBtn');
  if (cancelDecryptBtn) {
    cancelDecryptBtn.onclick = function() {
      document.getElementById('decryptPromptModal').classList.remove('open');
    };
  }

  var submitDecryptBtn = document.getElementById('submitDecryptPromptBtn');
  if (submitDecryptBtn) {
    submitDecryptBtn.onclick = function() {
      var pass = document.getElementById('promptMasterPassword').value;
      if (!pass) {
        alert('Введите мастер-пароль');
        return;
      }
      localStorage.setItem('e2ee_enabled', '1');
      localStorage.setItem('e2ee_password', pass);
      document.getElementById('promptMasterPassword').value = '';
      document.getElementById('decryptPromptModal').classList.remove('open');
      syncWithCloud();
    };
  }


  
  
  document.getElementById('menuExportBtn').onclick = function() {
    closeDrawer();
    exportBackup();
  };

  document.getElementById('menuImportBtn').onclick = function() {
    closeDrawer();
    document.getElementById('backupFileInput').click();
  };

  document.getElementById('backupFileInput').onchange = function(e) {
    var file = e.target.files[0];
    if (file) importBackupFromFile(file);
    e.target.value = '';
  };

  

  document.getElementById('searchInput').oninput = function(e) {
    if (currentScreen === 'tasks') renderTasksScreen();
    else if (currentScreen === 'tags' && !activeTagFilter) renderTagsScreen();
    else if (currentScreen === 'photos' && typeof renderPhotosGallery === 'function') renderPhotosGallery(e.target.value);
    else if (currentScreen === 'docs' && typeof renderDocsDirectory === 'function') renderDocsDirectory(e.target.value);
    else if (currentScreen === 'graph' && typeof renderGraphScreen === 'function') renderGraphScreen();
    else renderNotes(e.target.value);
  };







document.getElementById('menuNotesBtn').onclick = function() {
  closeDrawer();
  switchScreen('notes');
};
document.getElementById('menuTasksBtn').onclick = function() {
  closeDrawer();
  switchScreen('tasks');
};

  document.getElementById('menuImportantBtn').onclick = function() {
    closeDrawer();
    switchScreen('important');
  };


  
  
  if (window.location.hash && window.location.hash.indexOf('access_token=') !== -1) {
    var match = window.location.hash.match(/access_token=([^&]+)/);
    if (match && match[1]) {
      localStorage.setItem('yd_token', match[1]);
      localStorage.setItem('sync_provider', 'yandex');
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }



  var menuUpdateAppBtn = document.getElementById('menuUpdateAppBtn');
  if (menuUpdateAppBtn) {
    menuUpdateAppBtn.onclick = async function() {
      closeDrawer();
      setStatus('Обновление приложения...');
      try {
        if ('caches' in window) {
          var keys = await caches.keys();
          await Promise.all(keys.map(function(k) { return caches.delete(k); }));
        }
        if ('serviceWorker' in navigator) {
          var regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map(function(r) { return r.unregister(); }));
        }
      } catch (e) {}
      window.location.href = window.location.pathname + '?v=' + Date.now();
    };
  }



  var teamEnabledEl = document.getElementById('teamEnabled');
  var teamBoxEl = document.getElementById('teamSettingsBox');
  var teamProvEl = document.getElementById('teamProvider');

  function toggleTeamProvFields(p) {
    var g = document.getElementById('teamGhFields');
    var y = document.getElementById('teamYdFields');
    var d = document.getElementById('teamDbxFields');
    if (g) g.style.display = (p === 'github') ? 'flex' : 'none';
    if (y) y.style.display = (p === 'yandex') ? 'flex' : 'none';
    if (d) d.style.display = (p === 'dropbox') ? 'flex' : 'none';
  }

  if (teamEnabledEl && teamBoxEl) {
    teamEnabledEl.onchange = function() {
      teamBoxEl.style.display = teamEnabledEl.checked ? 'flex' : 'none';
    };
  }
  if (teamProvEl) {
    teamProvEl.onchange = function() { toggleTeamProvFields(teamProvEl.value); };
  }

  function buildTeamInviteKey() {
    var payload = {
      p: document.getElementById('teamProvider').value,
      go: document.getElementById('teamGhOwner').value.trim(),
      gr: document.getElementById('teamGhRepo').value.trim(),
      gt: document.getElementById('teamGhToken').value.trim(),
      yt: document.getElementById('teamYdToken').value.trim(),
      yp: document.getElementById('teamYdProxy').value.trim(),
      da: document.getElementById('teamDbxAppKey').value.trim(),
      dr: document.getElementById('teamDbxRefreshToken').value.trim(),
      ep: document.getElementById('teamE2eePassword').value
    };
    var bytes = new TextEncoder().encode(JSON.stringify(payload));
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return 'JOTALLY_TEAM:' + btoa(bin);
  }

  var teamShowQrBtn = document.getElementById('teamShowQrBtn');
  if (teamShowQrBtn) {
    teamShowQrBtn.onclick = function() {
      var box = document.getElementById('teamQrBox');
      var holder = document.getElementById('teamQrCanvas');
      if (!box || !holder) return;
      if (box.style.display === 'flex') { box.style.display = 'none'; return; }
      holder.innerHTML = (typeof renderQrSvg === 'function') ? renderQrSvg(buildTeamInviteKey()) : '';
      var svg = holder.querySelector('svg');
      if (svg) { svg.style.width = '200px'; svg.style.height = '200px'; }
      box.style.display = 'flex';
    };
  }

  var teamCopyKeyBtn = document.getElementById('teamCopyKeyBtn');
  if (teamCopyKeyBtn) {
    teamCopyKeyBtn.onclick = async function() {
      await navigator.clipboard.writeText(buildTeamInviteKey());
      setStatus('Ключ Общего канала скопирован');
    };
  }

  var teamImportKeyBtn = document.getElementById('teamImportKeyBtn');
  if (teamImportKeyBtn) {
    teamImportKeyBtn.onclick = function() {
      var raw = prompt('Вставьте ключ приглашения JOTALLY_TEAM:...');
      if (!raw || raw.trim().indexOf('JOTALLY_TEAM:') !== 0) return;
      try {
        var bin = atob(raw.trim().slice('JOTALLY_TEAM:'.length));
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        var obj = JSON.parse(new TextDecoder().decode(bytes));
        if (teamEnabledEl) { teamEnabledEl.checked = true; teamBoxEl.style.display = 'flex'; }
        if (obj.p && teamProvEl) { teamProvEl.value = obj.p; toggleTeamProvFields(obj.p); }
        if (obj.go !== undefined) document.getElementById('teamGhOwner').value = obj.go;
        if (obj.gr !== undefined) document.getElementById('teamGhRepo').value = obj.gr;
        if (obj.gt !== undefined) document.getElementById('teamGhToken').value = obj.gt;
        if (obj.yt !== undefined) document.getElementById('teamYdToken').value = obj.yt;
        if (obj.yp !== undefined) document.getElementById('teamYdProxy').value = obj.yp;
        if (obj.da !== undefined) document.getElementById('teamDbxAppKey').value = obj.da;
        if (obj.dr !== undefined) document.getElementById('teamDbxRefreshToken').value = obj.dr;
        if (obj.ep !== undefined) document.getElementById('teamE2eePassword').value = obj.ep;
        setStatus('Данные Общего канала загружены — нажмите «Сохранить»');
      } catch (e) {
        alert('Не удалось прочитать ключ приглашения');
      }
    };
  }

  

}


// 1. Горячие клавиши для десктопа (Поиск, Новая заметка, Esc)
document.addEventListener('keydown', function(e) {
  var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
  var isTyping = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable));

  // Esc: поочерёдно закрывает активные окна и режимы
  if (e.key === 'Escape') {
    var confirmModal = document.getElementById('customConfirmModal');
    if (confirmModal && confirmModal.style.display !== 'none') {
      var cancelBtn = document.getElementById('customConfirmCancelBtn');
      if (cancelBtn) cancelBtn.click();
      return;
    }

    var pdfModal = document.getElementById('pdfViewerModal');
    if (pdfModal && pdfModal.style.display !== 'none') {
      if (typeof closePdfViewer === 'function') closePdfViewer();
      return;
    }

    var lightbox = document.getElementById('lightboxModal');
    if (lightbox && (lightbox.classList.contains('open') || lightbox.style.display === 'flex')) {
      lightbox.classList.remove('open');
      lightbox.style.display = 'none';
      return;
    }

    if (typeof isBulkSelectMode !== 'undefined' && isBulkSelectMode) {
      if (typeof clearBulkSelection === 'function') clearBulkSelection();
      return;
    }

    var editorModal = document.getElementById('editorModal');
    if (editorModal && editorModal.classList.contains('open')) {
      var closeEditor = document.getElementById('closeEditorBtn');
      if (closeEditor) closeEditor.click();
      return;
    }
  }

  // Ctrl/Cmd + K или '/' (вне поля ввода) -> фокус в строку поиска
  if (((e.ctrlKey || e.metaKey) && e.code === 'KeyK') || (!isTyping && e.key === '/')) {
    var searchInput = document.getElementById('searchInput');
    if (searchInput) {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
    return;
  }

  // Ctrl/Cmd + N или клавиша 'N' (вне поля ввода) -> создать новую заметку
  if (((e.ctrlKey || e.metaKey) && e.code === 'KeyN') || (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyN')) {
    var editorOpen = document.getElementById('editorModal');
    if (editorOpen && editorOpen.classList.contains('open')) return;
    var addBtn = document.getElementById('addNoteBtn');
    if (addBtn && addBtn.style.display !== 'none') {
      e.preventDefault();
      addBtn.click();
    }
  }
});

// 2. Индикатор оффлайн-режима и автосинхронизация при возврате интернета
window.addEventListener('offline', function() {
  if (typeof setStatus === 'function') {
    setStatus('Нет сети • Изменения сохраняются локально');
  }
});

window.addEventListener('online', function() {
  if (typeof setStatus === 'function') {
    setStatus('Сеть восстановлена • Синхронизация...');
  }
  if (typeof syncWithCloud === 'function') {
    syncWithCloud();
  } else if (typeof scheduleSync === 'function') {
    scheduleSync();
  }
});

if (!navigator.onLine && typeof setStatus === 'function') {
  setStatus('Нет сети • Изменения сохраняются локально');
}
