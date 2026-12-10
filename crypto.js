// Модуль сквозного шифрования облака (E2EE: PBKDF2 + AES-GCM 256-bit на базе Web Crypto API)
(function() {
  var ITERATIONS = 150000;

  function bufToB64(buf) {
    var bytes = new Uint8Array(buf);
    var bin = '';
    for (var i = 0; i < bytes.byteLength; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  function b64ToBuf(b64) {
    if (!b64) return new ArrayBuffer(0);
    var s = String(b64);
    var commaIdx = s.indexOf(',');
    if (commaIdx !== -1) s = s.slice(commaIdx + 1);
    s = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4 !== 0) s += '=';

    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes.buffer;
  }


  async function deriveKey(password, saltBytes) {
    var enc = new TextEncoder();
    var baseKey = await crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: ITERATIONS,
        hash: 'SHA-256'
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  // Шифрование JSON-объекта индекса
  window.encryptCloudJson = async function(obj, password) {
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var key = await deriveKey(password, salt);
    var plainBytes = new TextEncoder().encode(JSON.stringify(obj));
    var cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      plainBytes
    );
    return {
      __encrypted: true,
      v: 1,
      salt: bufToB64(salt.buffer),
      iv: bufToB64(iv.buffer),
      payload: bufToB64(cipherBuf)
    };
  };

  // Расшифровка JSON-объекта индекса
  window.decryptCloudJson = async function(envelope, password) {
    if (!envelope || !envelope.__encrypted) return envelope;
    if (!password) {
      var errNoPass = new Error('NEED_MASTER_PASSWORD');
      errNoPass.code = 'NEED_MASTER_PASSWORD';
      throw errNoPass;
    }
    try {
      var salt = new Uint8Array(b64ToBuf(envelope.salt));
      var iv = new Uint8Array(b64ToBuf(envelope.iv));
      var cipherBuf = b64ToBuf(envelope.payload);
      var key = await deriveKey(password, salt);
      var plainBuf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        cipherBuf
      );
      var jsonStr = new TextDecoder().decode(plainBuf);
      return JSON.parse(jsonStr);
    } catch (e) {
      var errWrong = new Error('Неверный мастер-пароль для расшифровки облака');
      errWrong.code = 'WRONG_MASTER_PASSWORD';
      throw errWrong;
    }
  };

  // Шифрование картинки (возвращает base64-строку зашифрованного контейнера)
  window.encryptCloudImageB64 = async function(plainBase64, password) {
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var key = await deriveKey(password, salt);
    var plainBuf = b64ToBuf(plainBase64);
    var cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      plainBuf
    );
    // Склеиваем [4 байта магии "JENC" + 16 байт salt + 12 байт iv + шифротекст]
    var magic = new Uint8Array([74, 69, 78, 67]);
    var cipherBytes = new Uint8Array(cipherBuf);
    var combined = new Uint8Array(4 + 16 + 12 + cipherBytes.length);
    combined.set(magic, 0);
    combined.set(salt, 4);
    combined.set(iv, 20);
    combined.set(cipherBytes, 32);
    return bufToB64(combined.buffer);
  };

  // Расшифровка картинки (если файл не зашифрован — возвращает как есть)
  window.decryptCloudImageB64 = async function(cloudBase64, password) {
    if (!cloudBase64) return null;
    var rawBuf = b64ToBuf(cloudBase64);
    var bytes = new Uint8Array(rawBuf);
    // Проверяем заголовок "JENC" (74, 69, 78, 67)
    if (bytes.length > 32 && bytes[0] === 74 && bytes[1] === 69 && bytes[2] === 78 && bytes[3] === 67) {
      if (!password) {
        var err = new Error('NEED_MASTER_PASSWORD');
        err.code = 'NEED_MASTER_PASSWORD';
        throw err;
      }
      var salt = bytes.slice(4, 20);
      var iv = bytes.slice(20, 32);
      var cipherBytes = bytes.slice(32);
      var key = await deriveKey(password, salt);
      var plainBuf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        cipherBytes.buffer
      );
      return bufToB64(plainBuf);
    }
    return cloudBase64;
  };
})();
