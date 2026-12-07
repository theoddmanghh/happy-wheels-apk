/* Happy Wheels for Android: stand-in for the Electron "hwNative" bridge + on-screen controls. */
(function () {
  // Never let the game auto-reload on a failed asset load (it loops forever); the app shows the error instead.
  window.resourceManagerPendingReload = true;
  // Don't pre-upload every texture to the GPU at the end of loading (can blow a phone's memory).
  (function () { var v; try { Object.defineProperty(window, 'HW_SETTINGS', { configurable: true, get: function () { return v; }, set: function (x) { v = x || {}; try { v.disableTextureUpload = true; } catch (e) {} } }); } catch (e) {} })();
  var P = function (v) { return Promise.resolve(v); }, noop = function () {};
  var store = {};
  try { store = JSON.parse(localStorage.getItem('hwa_downloads') || '{}'); } catch (e) {}
  function saveStore() { try { localStorage.setItem('hwa_downloads', JSON.stringify(store)); } catch (e) {} }
  window.hwNative = {
    steam: { call: function () { return P(null); } },           // no Steam on Android
    presence: { setState: noop },
    cursorPos: function () { return P({ x: 0, y: 0 }); },
    debugInfo: function () { return P({}); },
    exit: function () { try { AndroidBridge.exit(); } catch (e) {} },
    loaded: noop, sessionPaused: noop, sessionStarted: noop, sessionEnded: noop,
    deepLink: { pending: function () { return P(null); }, onOpen: noop },
    overlay: { onActivated: noop },
    fullscreen: { set: noop, get: function () { return true; }, onChange: noop },
    auth: {
      login: function () { return P(null); }, getUser: function () { return P(null); },
      logout: function () { return P(null); }, steamLogin: function () { return P(null); },
      linkSteam: function () { return P(null); }
    },
    friends: {
      online: function () { return P([]); }, onChanged: noop, findByTjfName: function () { return P(null); },
      names: function () { return P([]); }, onNamesChanged: noop
    },
    frameGraph: { onBatch: noop },
    downloads: {
      list: function () { return P(Object.keys(store)); },
      save: function (a, b, c) { store[String(a)] = [b, c]; saveStore(); return P(true); },
      load: function (a) { var v = store[String(a)]; return P(v ? v : null); },
      delete: function (a) { delete store[String(a)]; saveStore(); return P(true); }
    }
  };

  /* ---------- on-screen keyboard ---------- */
  var KEYS = {
    Left:  { key: 'ArrowLeft',  code: 'ArrowLeft',  keyCode: 37 },
    Up:    { key: 'ArrowUp',    code: 'ArrowUp',    keyCode: 38 },
    Right: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
    Down:  { key: 'ArrowDown',  code: 'ArrowDown',  keyCode: 40 },
    Space: { key: ' ',          code: 'Space',      keyCode: 32 },
    Shift: { key: 'Shift',      code: 'ShiftLeft',  keyCode: 16 },
    Ctrl:  { key: 'Control',    code: 'ControlLeft',keyCode: 17 },
    Z:     { key: 'z',          code: 'KeyZ',       keyCode: 90 },
    Enter: { key: 'Enter',      code: 'Enter',      keyCode: 13 },
    Escape:{ key: 'Escape',     code: 'Escape',     keyCode: 27 }
  };
  function fire(name, type) {
    var k = KEYS[name]; if (!k) return;
    var ev = new KeyboardEvent(type, { key: k.key, code: k.code, keyCode: k.keyCode, which: k.keyCode, bubbles: true, cancelable: true });
    try { if (ev.keyCode !== k.keyCode) { Object.defineProperty(ev, 'keyCode', { get: function () { return k.keyCode; } }); Object.defineProperty(ev, 'which', { get: function () { return k.keyCode; } }); } } catch (e) {}
    (document.activeElement && document.activeElement !== document.body ? document.activeElement : (document.body || document)).dispatchEvent(ev);
  }
  window.__hwKey = function (n) { fire(n, 'keydown'); setTimeout(function () { fire(n, 'keyup'); }, 80); };

  function build() {
    if (document.getElementById('hwa-pad')) return;
    var css = document.createElement('style');
    css.textContent =
      '#hwa-pad{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;pointer-events:none;font-family:sans-serif;-webkit-user-select:none;user-select:none;touch-action:none}' +
      '#hwa-pad .b{position:absolute;pointer-events:auto;width:64px;height:64px;border-radius:14px;background:rgba(255,255,255,.18);border:2px solid rgba(255,255,255,.45);color:#fff;font-weight:700;font-size:16px;display:flex;align-items:center;justify-content:center;touch-action:none}' +
      '#hwa-pad .b.on{background:rgba(255,120,120,.55)}' +
      '#hwa-pad.hide .b:not(#hwa-tg){display:none}' +
      '#hwa-tg{right:8px;top:8px;width:40px!important;height:40px!important;font-size:12px!important;opacity:.6}';
    document.head.appendChild(css);
    var pad = document.createElement('div'); pad.id = 'hwa-pad';
    var defs = [
      ['Up', '▲', 'left:78px;bottom:134px'], ['Left', '◀', 'left:12px;bottom:70px'],
      ['Right', '▶', 'left:144px;bottom:70px'], ['Down', '▼', 'left:78px;bottom:6px'],
      ['Space', 'SPACE', 'right:14px;bottom:20px;width:110px'], ['Shift', 'SHIFT', 'right:138px;bottom:20px'],
      ['Ctrl', 'CTRL', 'right:138px;bottom:94px'], ['Z', 'Z', 'right:14px;bottom:94px'],
      ['Enter', '↵', 'right:14px;bottom:168px;width:48px;height:48px'], ['Escape', 'ESC', 'right:70px;bottom:168px;width:48px;height:48px;font-size:12px']
    ];

    defs.forEach(function (d) {
      var el = document.createElement('div'); el.className = 'b'; el.textContent = d[1]; el.style.cssText = d[2];
      var down = false;
      el.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (down) return; down = true; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (x) {} fire(d[0], 'keydown'); });
      var up = function (e) { e.preventDefault(); e.stopPropagation(); if (!down) return; down = false; el.classList.remove('on'); fire(d[0], 'keyup'); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
      pad.appendChild(el);
    });
    var tg = document.createElement('div'); tg.className = 'b'; tg.id = 'hwa-tg'; tg.textContent = 'PAD';
    tg.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); pad.classList.toggle('hide'); });
    pad.appendChild(tg);
    document.body.appendChild(pad);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  setInterval(function () { if (document.body && !document.getElementById('hwa-pad')) build(); }, 2000);
})();
