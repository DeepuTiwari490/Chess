function loadSettings() {
  if (document.getElementById('settings-overlay')) return;
  var overlay = document.createElement('div');
  overlay.className = 'settings-overlay';
  overlay.id = 'settings-overlay';
  overlay.innerHTML = `
    <div class="settings-card" role="dialog" aria-modal="true" aria-label="Settings">
      <div class="game-result-head settings-head">
        <button class="game-result-close-btn" type="button" id="settings-close-btn">×</button>
        <div class="game-result-title settings-title">Settings</div>
      </div>
      <div class="game-result-body settings-body">
        <div class="settings-row">
          <span class="settings-label">Sound</span>
          <button class="settings-switch" id="settings-sound-switch" type="button" role="switch" aria-checked="true" aria-label="Toggle sound">
            <span class="settings-switch-knob"></span>
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  var closeBtn = document.getElementById('settings-close-btn');
  var switchBtn = document.getElementById('settings-sound-switch');
  var drag = { active: false, moved: false, startX: 0, startPos: 0, pos: 0 };
  var KNOB_TRAVEL_PX = 62;

  function readEnabled() {
    if (window.ChessSfx && typeof window.ChessSfx.getEnabled === 'function') {
      return !!window.ChessSfx.getEnabled();
    }
    try {
      return localStorage.getItem('chess_sound_enabled') !== '0';
    } catch (e) {
      return true;
    }
  }

  function writeEnabled(next) {
    var value = !!next;
    if (window.ChessSfx && typeof window.ChessSfx.setEnabled === 'function') {
      window.ChessSfx.setEnabled(value);
      return;
    }
    try { localStorage.setItem('chess_sound_enabled', value ? '1' : '0'); } catch (e) {}
  }

  function applySwitchUi(isOn) {
    if (!switchBtn) return;
    switchBtn.classList.toggle('on', !!isOn);
    switchBtn.setAttribute('aria-checked', isOn ? 'true' : 'false');
    switchBtn.style.setProperty('--settings-switch-pos', isOn ? '1' : '0');
    drag.pos = isOn ? 1 : 0;
  }

  function applySwitchPos(pos) {
    if (!switchBtn) return;
    var p = Math.max(0, Math.min(1, Number(pos) || 0));
    drag.pos = p;
    switchBtn.style.setProperty('--settings-switch-pos', String(p));
    var isOn = p >= 0.5;
    switchBtn.classList.toggle('on', isOn);
    switchBtn.setAttribute('aria-checked', isOn ? 'true' : 'false');
  }

  function closeSettings() {
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
  }

  applySwitchUi(readEnabled());

  if (closeBtn) closeBtn.addEventListener('click', closeSettings);
  overlay.addEventListener('mousedown', function(evt) {
    if (evt.target === overlay) closeSettings();
  });

  if (!switchBtn) return;
  switchBtn.addEventListener('click', function() {
    if (drag.moved) {
      drag.moved = false;
      return;
    }
    var next = !readEnabled();
    writeEnabled(next);
    applySwitchUi(next);
  });

  switchBtn.addEventListener('mousedown', function(evt) {
    evt.preventDefault();
    drag.active = true;
    drag.moved = false;
    drag.startX = evt.clientX;
    drag.startPos = readEnabled() ? 1 : 0;
    drag.pos = drag.startPos;
    switchBtn.classList.add('dragging');
    window.addEventListener('mousemove', onDragMove);
    window.addEventListener('mouseup', onDragEnd);
  });

  function onDragMove(evt) {
    if (!drag.active) return;
    var dx = evt.clientX - drag.startX;
    var pos = drag.startPos + (dx / KNOB_TRAVEL_PX);
    applySwitchPos(pos);
    if (Math.abs(dx) >= 4) drag.moved = true;
  }

  function onDragEnd() {
    if (drag.active) {
      var next = drag.pos >= 0.5;
      writeEnabled(next);
      applySwitchUi(next);
    }
    drag.active = false;
    if (switchBtn) switchBtn.classList.remove('dragging');
    window.removeEventListener('mousemove', onDragMove);
    window.removeEventListener('mouseup', onDragEnd);
  }
}
