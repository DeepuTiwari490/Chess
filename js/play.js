function loadPlay() {
  var pendingCfg = window._pendingGameConfig || {};
  var initialTime = pendingCfg.time || { type: 'bullet', min: 1, sec: 0 };
  var initialSide = pendingCfg.side === 'black' ? 'black' : 'white';

  document.querySelector('.content').innerHTML = `
    <div class="play-screen-layout">
      <div class="center-board">
        <div class="board-timer-layout">
          <div class="board-timer-row preview-timer-row">
            <div class="game-timer-box game-timer-black board-timer-box" id="preview-timer-top">--:--</div>
          </div>
          <div id="play-preview-board" style="width: 570px; margin: 0 auto;"></div>
          <div class="board-timer-row board-timer-row-bottom preview-timer-row">
            <div class="game-timer-box game-timer-white board-timer-box" id="preview-timer-bottom">--:--</div>
          </div>
        </div>
      </div>

      <div class="right-panel play-panel-wrap">
        <div class="play-panel-shell">
          <div class="play-panel-head">
            <h1 class="play-panel-title">Play Chess</h1>
          </div>
          <div class="play-panel-box" id="play-panel-box"></div>
        </div>
      </div>
    </div>
  `;

  window._playPreviewBoard = null;

  var panelBox = document.getElementById('play-panel-box');
  if (panelBox) {
    renderModeSelection(panelBox);
  }
  updatePreviewTimers(initialTime);
  setPreviewTimersVisible(false);
  setPreviewSide(initialSide);

  if (!document.querySelector('link[data-chessboard-css]')) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'chessboard/css/chessboard-1.0.0.min.css';
    link.setAttribute('data-chessboard-css', '1');
    document.head.appendChild(link);
  }

  function loadScript(src) {
    return new Promise(function(resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.body.appendChild(s);
    });
  }

  function initPreviewBoard() {
    if (!window.Chessboard) return;
    var pieceMap = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
    window._playPreviewBoard = Chessboard('play-preview-board', {
      draggable: false,
      position: 'start',
      orientation: initialSide,
      pieceTheme: function(piece) {
        if (!piece) return '';
        var color = piece[0] === 'w' ? 'white' : 'black';
        var name = pieceMap[piece[1]] || piece[1].toLowerCase();
        return 'chessboard/img/' + color + '/' + name + '.png';
      }
    });
    setPreviewSide(initialSide);
  }

  if (window.jQuery && window.Chessboard) {
    initPreviewBoard();
    return;
  }

  var loadJQ = window.jQuery ? Promise.resolve() : loadScript('https://code.jquery.com/jquery-3.6.0.min.js');
  loadJQ
    .then(function() {
      return window.Chessboard ? Promise.resolve() : loadScript('chessboard/js/chessboard.js');
    })
    .then(initPreviewBoard)
    .catch(function(err) {
      console.error('Failed to load play preview board', err);
    });
}

function formatPlayTimeLabel(timeCfg) {
  if (!timeCfg || timeCfg.type === 'none') return '--:--';
  var totalSeconds = Math.max(0, (Number(timeCfg.min) || 0) * 60 + (Number(timeCfg.sec) || 0));
  var hrs = Math.floor(totalSeconds / 3600);
  var mins = Math.floor(totalSeconds / 60);
  var secs = totalSeconds % 60;
  if (hrs > 0) {
    var remMin = Math.floor((totalSeconds % 3600) / 60);
    return hrs + ':' + String(remMin).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }
  return mins + ':' + String(secs).padStart(2, '0');
}

function updatePreviewTimers(timeCfg) {
  var label = formatPlayTimeLabel(timeCfg);
  var top = document.getElementById('preview-timer-top');
  var bottom = document.getElementById('preview-timer-bottom');
  var isTimed = !!timeCfg && timeCfg.type !== 'none';
  if (top) top.textContent = label;
  if (bottom) bottom.textContent = label;
  if (top) {
    top.style.visibility = isTimed ? '' : 'hidden';
    top.style.pointerEvents = isTimed ? '' : 'none';
  }
  if (bottom) {
    bottom.style.visibility = isTimed ? '' : 'hidden';
    bottom.style.pointerEvents = isTimed ? '' : 'none';
  }
}

function setPreviewTimersVisible(isVisible) {
  var top = document.getElementById('preview-timer-top');
  var bottom = document.getElementById('preview-timer-bottom');
  if (top) {
    top.style.visibility = isVisible ? '' : 'hidden';
    top.style.pointerEvents = isVisible ? '' : 'none';
  }
  if (bottom) {
    bottom.style.visibility = isVisible ? '' : 'hidden';
    bottom.style.pointerEvents = isVisible ? '' : 'none';
  }
}

function setPreviewSide(side) {
  var resolved = side === 'black' ? 'black' : 'white';
  var top = document.getElementById('preview-timer-top');
  var bottom = document.getElementById('preview-timer-bottom');
  if (top) {
    top.classList.toggle('game-timer-black', resolved === 'white');
    top.classList.toggle('game-timer-white', resolved === 'black');
  }
  if (bottom) {
    bottom.classList.toggle('game-timer-white', resolved === 'white');
    bottom.classList.toggle('game-timer-black', resolved === 'black');
  }
  if (window._playPreviewBoard && typeof window._playPreviewBoard.orientation === 'function') {
    window._playPreviewBoard.orientation(resolved);
  }
}

function resolveSelectedSide(sideChoice) {
  if (sideChoice === 'white' || sideChoice === 'black') return sideChoice;
  return Math.random() < 0.5 ? 'white' : 'black';
}

function renderModeSelection(panelBox) {
  setPreviewTimersVisible(false);
  panelBox.classList.remove('play-panel-configured');
  panelBox.innerHTML = `
    <button class="play-mode-btn" data-mode="friend">
      <span class="play-mode-label">Play Friend</span>
      <span class="play-mode-desc">Challenge a friend on the same device</span>
    </button>
    <button class="play-mode-btn" data-mode="bot">
      <span class="play-mode-label">Play Bot</span>
      <span class="play-mode-desc">Challenge a bot from easy to master</span>
    </button>
  `;

  panelBox.querySelectorAll('.play-mode-btn[data-mode]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      renderTimeSelection(panelBox, btn.getAttribute('data-mode'));
    });
  });
}

function renderTimeSelection(panelBox, mode) {
  setPreviewTimersVisible(true);
  panelBox.classList.add('play-panel-configured');
  var isBot = mode === 'bot';
  var modeLabel = isBot ? 'Play Bot' : 'Play Friend';
  var pending = window._pendingGameConfig || {};
  var initialSideChoice = isBot && (pending.sideChoice === 'white' || pending.sideChoice === 'black' || pending.sideChoice === 'random')
    ? pending.sideChoice
    : 'white';
  var initialDifficulty = isBot && (pending.difficulty === 'easy' || pending.difficulty === 'medium' || pending.difficulty === 'hard' || pending.difficulty === 'master')
    ? pending.difficulty
    : 'easy';

  panelBox.innerHTML = `
    <div class="play-config-scroll" id="play-config-scroll">
      ${isBot ? `
        <div class="play-bot-top-row">
          <div class="play-time-heading play-time-heading-bot">${modeLabel}</div>
          <div class="side-choice-row" id="side-choice-row">
            <button class="side-choice-btn" type="button" data-side="white" aria-label="White">
              <img class="side-choice-king" src="chessboard/img/white/king.png" alt="White king">
            </button>
            <button class="side-choice-btn side-choice-random" type="button" data-side="random" aria-label="Random">
              <span class="side-random-icon" aria-hidden="true">
                <svg width="40" height="40" viewBox="0 0 24 24"
                     xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
                  <path d="M8.5 8.5 a3.5 3.5 0 1 1 7 0 c0 2.5-3.5 2.5-3.5 5"
                        fill="none"
                        stroke="white"
                        stroke-width="3.9"
                        stroke-linecap="round"
                        stroke-linejoin="round"/>
                  <path d="M8.5 8.5 a3.5 3.5 0 1 1 7 0 c0 2.5-3.5 2.5-3.5 5"
                        fill="none"
                        stroke="#565352"
                        stroke-width="3"
                        stroke-linecap="round"
                        stroke-linejoin="round"/>
                  <circle cx="12" cy="17.7" r="2.05" fill="white"/>
                  <circle cx="12" cy="17.7" r="1.65" fill="#565352"/>
                </svg>
              </span>
            </button>
            <button class="side-choice-btn" type="button" data-side="black" aria-label="Black">
              <img class="side-choice-king side-choice-king-black" src="chessboard/img/black/king.png" alt="Black king">
            </button>
          </div>
        </div>
      ` : `
        <div class="play-time-heading">${modeLabel}</div>
      `}
      ${isBot ? `
        <button class="time-dropdown-trigger bot-dd-trigger" id="difficulty-list-toggle" type="button">
          <span id="difficulty-selected-label">&#128578; Easy</span>
          <span class="time-caret" id="difficulty-caret" aria-hidden="true">
            <svg width="120" height="100" viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 20 L60 85 L100 20" fill="none" stroke="#bababa" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
        </button>
        <div class="time-list difficulty-list" id="difficulty-list" style="display:none;">
          <div class="bot-level-grid">
            <button class="bot-level-btn selected" type="button" data-difficulty="easy">&#128578; Easy</button>
            <button class="bot-level-btn" type="button" data-difficulty="medium">&#128528; Medium</button>
            <button class="bot-level-btn" type="button" data-difficulty="hard">&#128548; Hard</button>
            <button class="bot-level-btn" type="button" data-difficulty="master">&#128081; Master</button>
          </div>
        </div>
      ` : ''}

      <button class="time-dropdown-trigger" id="time-list-toggle" type="button">
        <span id="time-selected-label">&#128640; 1 min (Bullet)</span>
        <span class="time-caret" id="time-caret" aria-hidden="true">
          <svg width="120" height="100" viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 20 L60 85 L100 20" fill="none" stroke="#bababa" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>
      </button>
      <div class="time-list" id="time-list" style="display:none;">
        <div class="time-preset-grid">
          <div class="time-preset-row">
            <div class="time-preset-title">&#128640; Bullet</div>
            <button class="time-preset-btn selected" type="button" data-time="bullet" data-min="1" data-sec="0">1 min</button>
          </div>
          <div class="time-preset-row">
            <div class="time-preset-title">&#9889; Blitz</div>
            <button class="time-preset-btn" type="button" data-time="blitz" data-min="3" data-sec="0">3 min</button>
          </div>
          <div class="time-preset-row">
            <div class="time-preset-title">&#9201; Rapid</div>
            <button class="time-preset-btn" type="button" data-time="rapid" data-min="10" data-sec="0">10 min</button>
          </div>
          <div class="time-preset-row">
            <div class="time-preset-title">&#128683; None</div>
            <button class="time-preset-btn" type="button" data-time="none" data-min="0" data-sec="0">No timer</button>
          </div>
        </div>
        <button class="time-custom-btn" id="custom-time-toggle" type="button">Custom Time</button>
      </div>
      <div class="custom-time-inputs" id="custom-time-inputs" style="display:none;">
        <input id="custom-min" class="custom-time-field" type="number" min="0" max="180" value="5" />
        <span class="custom-time-sep">min</span>
        <input id="custom-sec" class="custom-time-field" type="number" min="0" max="59" value="0" />
        <span class="custom-time-sep">sec</span>
      </div>
    </div>
    <div class="play-start-wrap">
      <button class="get-started-btn play-start-btn" id="start-game-btn">Start Game</button>
    </div>
  `;

  var selected = { type: 'bullet', min: 1, sec: 0 };
  var selectedSide = initialSideChoice;
  var selectedDifficulty = initialDifficulty;
  var useCustomTime = false;

  var listToggleBtn = panelBox.querySelector('#time-list-toggle');
  var timeListEl = panelBox.querySelector('#time-list');
  var selectedLabelEl = panelBox.querySelector('#time-selected-label');
  var caretEl = panelBox.querySelector('#time-caret');
  var presetButtons = panelBox.querySelectorAll('.time-preset-btn');
  var customToggleBtn = panelBox.querySelector('#custom-time-toggle');
  var customWrap = panelBox.querySelector('#custom-time-inputs');
  var customMinEl = panelBox.querySelector('#custom-min');
  var customSecEl = panelBox.querySelector('#custom-sec');

  var sideButtons = panelBox.querySelectorAll('.side-choice-btn[data-side]');
  var difficultyToggleBtn = panelBox.querySelector('#difficulty-list-toggle');
  var difficultyListEl = panelBox.querySelector('#difficulty-list');
  var difficultyLabelEl = panelBox.querySelector('#difficulty-selected-label');
  var difficultyCaretEl = panelBox.querySelector('#difficulty-caret');
  var difficultyButtons = panelBox.querySelectorAll('.bot-level-btn[data-difficulty]');
  var DROPDOWN_ANIM_MS = 180;

  function setSelectedLabel() {
    if (!selectedLabelEl) return;
    if (useCustomTime) {
      selectedLabelEl.textContent = formatPlayTimeLabel(selected) + ' (Custom)';
      return;
    }
    if (selected.type === 'blitz') selectedLabelEl.textContent = '\u26a1 3 min (Blitz)';
    else if (selected.type === 'rapid') selectedLabelEl.textContent = '\u23f1 10 min (Rapid)';
    else if (selected.type === 'none') selectedLabelEl.textContent = '\ud83d\udeab No timer (None)';
    else selectedLabelEl.textContent = '\ud83d\ude80 1 min (Bullet)';
  }

  function setDropdownOpen(el, open) {
    if (!el) return;
    if (open) {
      el.style.display = 'flex';
      requestAnimationFrame(function() {
        el.classList.add('dd-open');
      });
      return;
    }
    el.classList.remove('dd-open');
    setTimeout(function() {
      if (!el.classList.contains('dd-open')) {
        el.style.display = 'none';
      }
    }, DROPDOWN_ANIM_MS);
  }

  function setListOpen(open) {
    setDropdownOpen(timeListEl, !!open);
    if (caretEl) caretEl.classList.toggle('open', !!open);
    if (open) setDifficultyOpen(false);
  }

  function getDifficultyLabel(level) {
    if (level === 'medium') return '\ud83d\ude10 Medium';
    if (level === 'hard') return '\ud83d\ude24 Hard';
    if (level === 'master') return '\ud83d\udc51 Master';
    return '\ud83d\ude42 Easy';
  }

  function setDifficultyOpen(open) {
    setDropdownOpen(difficultyListEl, !!open);
    if (difficultyCaretEl) difficultyCaretEl.classList.toggle('open', !!open);
    if (open) setListOpen(false);
  }

  function applySideSelection(sideValue) {
    selectedSide = sideValue;
    sideButtons.forEach(function(btn) {
      btn.classList.toggle('selected', btn.getAttribute('data-side') === sideValue);
    });
    setPreviewSide(sideValue === 'black' ? 'black' : 'white');
  }

  function applyDifficultySelection(level) {
    selectedDifficulty = level;
    difficultyButtons.forEach(function(btn) {
      btn.classList.toggle('selected', btn.getAttribute('data-difficulty') === level);
    });
    if (difficultyLabelEl) difficultyLabelEl.textContent = getDifficultyLabel(level);
  }

  setPreviewTimersVisible(true);
  updatePreviewTimers(selected);
  setSelectedLabel();

  if (isBot) {
    applySideSelection(selectedSide);
    applyDifficultySelection(selectedDifficulty);
  } else {
    setPreviewSide('white');
  }

  if (listToggleBtn) {
    listToggleBtn.addEventListener('click', function() {
      var isOpen = timeListEl && timeListEl.style.display !== 'none';
      setListOpen(!isOpen);
    });
  }

  if (difficultyToggleBtn) {
    difficultyToggleBtn.addEventListener('click', function() {
      var isOpen = difficultyListEl && difficultyListEl.style.display !== 'none';
      setDifficultyOpen(!isOpen);
    });
  }

  sideButtons.forEach(function(btn) {
    btn.addEventListener('click', function() {
      applySideSelection(btn.getAttribute('data-side') || 'white');
    });
  });

  difficultyButtons.forEach(function(btn) {
    btn.addEventListener('click', function() {
      applyDifficultySelection(btn.getAttribute('data-difficulty') || 'easy');
      setDifficultyOpen(false);
    });
  });

  presetButtons.forEach(function(btn) {
    btn.addEventListener('click', function() {
      presetButtons.forEach(function(x) { x.classList.remove('selected'); });
      btn.classList.add('selected');
      if (customToggleBtn) customToggleBtn.classList.remove('selected');
      useCustomTime = false;
      if (customWrap) customWrap.style.display = 'none';
      selected = {
        type: btn.getAttribute('data-time') || 'bullet',
        min: Number(btn.getAttribute('data-min') || 0),
        sec: Number(btn.getAttribute('data-sec') || 0)
      };
      if (selected.type === 'none') setPreviewTimersVisible(false);
      else setPreviewTimersVisible(true);
      updatePreviewTimers(selected);
      setSelectedLabel();
      setListOpen(false);
    });
  });

  if (customToggleBtn) {
    customToggleBtn.addEventListener('click', function() {
      useCustomTime = true;
      presetButtons.forEach(function(x) { x.classList.remove('selected'); });
      customToggleBtn.classList.add('selected');
      if (customWrap) customWrap.style.display = 'flex';
      selected = { type: 'custom', min: 5, sec: 0 };
      setPreviewTimersVisible(true);
      updatePreviewTimers(selected);
      setSelectedLabel();
      setListOpen(true);
      requestAnimationFrame(function() {
        if (customWrap && typeof customWrap.scrollIntoView === 'function') {
          customWrap.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      });
    });
  }

  function syncCustomTimePreviewFromInputs() {
    if (!useCustomTime) return;
    var min = Math.max(0, Number(customMinEl ? customMinEl.value : 0) || 0);
    var secRaw = Math.max(0, Number(customSecEl ? customSecEl.value : 0) || 0);
    var sec = Math.min(59, secRaw);
    selected = { type: 'custom', min: min, sec: sec };
    updatePreviewTimers(selected);
    setSelectedLabel();
  }

  if (customMinEl) {
    customMinEl.addEventListener('input', syncCustomTimePreviewFromInputs);
    customMinEl.addEventListener('change', syncCustomTimePreviewFromInputs);
  }
  if (customSecEl) {
    customSecEl.addEventListener('input', syncCustomTimePreviewFromInputs);
    customSecEl.addEventListener('change', syncCustomTimePreviewFromInputs);
  }

  var startBtn = panelBox.querySelector('#start-game-btn');
  if (!startBtn) return;

  startBtn.addEventListener('click', function() {
    try {
      if (window.ChessSfx && typeof window.ChessSfx.init === 'function') {
        window.ChessSfx.init({ start_game: 'sound/start_game.mp3' });
      }
      if (window.ChessSfx && typeof window.ChessSfx.play === 'function') {
        window.ChessSfx.play('start_game');
      } else {
        var a = new Audio('sound/start_game.mp3');
        a.preload = 'auto';
        a.currentTime = 0;
        a.play().catch(function() {});
      }
    } catch (e) {}

    var finalTime;
    if (useCustomTime) {
      var min = Math.max(0, Number(customMinEl ? customMinEl.value : 0) || 0);
      var secRaw = Math.max(0, Number(customSecEl ? customSecEl.value : 0) || 0);
      var sec = Math.min(59, secRaw);
      finalTime = { type: 'custom', min: min, sec: sec };
      selected = finalTime;
      updatePreviewTimers(selected);
      setSelectedLabel();
    } else {
      finalTime = selected;
    }

    var resolvedSide = isBot ? resolveSelectedSide(selectedSide) : 'white';
    window._pendingGameConfig = {
      mode: mode,
      time: finalTime,
      side: resolvedSide,
      sideChoice: isBot ? selectedSide : 'white',
      difficulty: isBot ? selectedDifficulty : null
    };

    if (mode === 'friend') {
      loadPlayFriend();
    } else {
      loadPlayBot();
    }
  });
}

function loadPlayWithTimeSelection(mode) {
  loadPlay();
  var panelBox = document.getElementById('play-panel-box');
  if (!panelBox) return;
  renderTimeSelection(panelBox, mode || 'friend');
}
