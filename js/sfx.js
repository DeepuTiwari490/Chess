(function() {
  var ctx = null;
  var buffers = {};
  var srcMap = {};
  var initPromise = null;
  var enabled = true;
  var STORAGE_KEY = 'chess_sound_enabled';

  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw === '0') enabled = false;
    else if (raw === '1') enabled = true;
  } catch (e) {}

  function ensureContext() {
    if (ctx) return ctx;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx({ latencyHint: 'interactive' });
    return ctx;
  }

  function decodeOne(key, url) {
    var c = ensureContext();
    if (!c) return Promise.resolve();
    return fetch(url)
      .then(function(r) { return r.arrayBuffer(); })
      .then(function(ab) { return c.decodeAudioData(ab); })
      .then(function(buf) { buffers[key] = buf; })
      .catch(function() {});
  }

  function init(map) {
    srcMap = Object.assign({}, srcMap, map || {});
    if (initPromise) return initPromise;
    var keys = Object.keys(srcMap);
    initPromise = Promise.all(keys.map(function(k) { return decodeOne(k, srcMap[k]); })).then(function() {});
    return initPromise;
  }

  function play(key) {
    if (!enabled) return true;
    var c = ensureContext();
    if (!c) return false;
    if (c.state === 'suspended') c.resume().catch(function() {});
    var buf = buffers[key];
    if (buf) {
      try {
        var src = c.createBufferSource();
        src.buffer = buf;
        src.connect(c.destination);
        src.start(0);
        return true;
      } catch (e) {
        return false;
      }
    }
    var srcUrl = srcMap[key];
    if (!srcUrl) return false;
    try {
      var a = new Audio(srcUrl);
      a.preload = 'auto';
      a.currentTime = 0;
      a.play().catch(function() {});
      return true;
    } catch (err) {
      return false;
    }
  }

  window.ChessSfx = {
    init: init,
    play: play,
    setEnabled: function(next) {
      enabled = !!next;
      try { localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0'); } catch (e) {}
      return enabled;
    },
    getEnabled: function() {
      return enabled;
    }
  };
})();
