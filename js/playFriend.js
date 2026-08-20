function loadPlayFriend() {
  if (window._activeBotEngine && typeof window._activeBotEngine.dispose === 'function') {
    try { window._activeBotEngine.dispose(); } catch (e) {}
    window._activeBotEngine = null;
  }
  document.querySelector('.content').innerHTML = `
    <!-- Play Friend Board -->
    <div class="game-screen-layout">
    <div class="center-board">
      <div class="board-timer-layout">
        <div class="board-timer-row" id="timer-row-top">
          <div class="capture-strip" id="captured-top"></div>
          <div class="game-timer-box game-timer-black board-timer-box" id="timer-top">--:--</div>
        </div>
        <div class="board-overlay-host">
          <div id="board" style="width: 570px; margin: 0;"></div>
          <div class="game-result-overlay" id="game-result-overlay" style="display:none;">
            <div class="game-result-card">
              <div class="game-result-head">
                <button class="game-result-close-btn" type="button" id="game-result-close-btn">×</button>
                <div class="game-result-trophy">🏆</div>
                <div class="game-result-title" id="game-result-title">White won</div>
                <div class="game-result-subtitle" id="game-result-subtitle">by checkmate</div>
              </div>
              <div class="game-result-body">
                <button class="game-result-review-btn" type="button" id="game-review-btn">Game Review</button>
                <div class="game-result-actions">
                  <button class="game-result-small-btn" type="button" id="new-game-btn">New 1:00</button>
                  <button class="game-result-small-btn" type="button" id="rematch-btn">Rematch</button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="board-timer-row board-timer-row-bottom" id="timer-row-bottom">
          <div class="capture-strip" id="captured-bottom"></div>
          <div class="game-timer-box game-timer-white board-timer-box" id="timer-bottom">--:--</div>
        </div>
      </div>
    </div>

    <div class="right-panel game-meta-panel">
      <div class="move-panel-shell">
        <div class="move-panel-head">Moves</div>
        <div class="move-panel-box">
          <div class="move-list-body" id="move-list-body"></div>
          <div class="move-panel-actions">
            <button class="move-panel-btn resign-btn" id="resign-btn" type="button">Resign</button>
            <div class="resign-popover" id="resign-popover" style="display:none;">
              <div class="resign-popover-text">Do you want to resign?</div>
              <div class="resign-popover-actions">
                <button class="move-panel-btn resign-popover-no" id="resign-no-btn" type="button">No</button>
                <button class="resign-popover-yes" id="resign-yes-btn" type="button">Yes</button>
              </div>
            </div>
          </div>
          <div class="review-controls" id="review-controls" style="display:none;">
            <button class="review-ctrl-btn" id="review-start-btn" type="button"><img class="review-ctrl-icon" src="button/first-move.svg" alt="First"></button>
            <button class="review-ctrl-btn" id="review-prev-btn" type="button"><img class="review-ctrl-icon" src="button/previous-move.svg" alt="Previous"></button>
            <button class="review-ctrl-btn" id="review-play-btn" type="button"><img class="review-ctrl-icon" id="review-play-icon" src="button/play.svg" alt="Play"></button>
            <button class="review-ctrl-btn" id="review-next-btn" type="button"><img class="review-ctrl-icon" src="button/next-move.svg" alt="Next"></button>
            <button class="review-ctrl-btn" id="review-last-btn" type="button"><img class="review-ctrl-icon" src="button/last-move.svg" alt="Last"></button>
          </div>
          <div class="review-side-actions" id="review-side-actions" style="display:none;">
            <button class="game-result-small-btn" type="button" id="side-new-game-btn">New 1:00</button>
            <button class="game-result-small-btn" type="button" id="side-rematch-btn">Rematch</button>
          </div>
          <button class="move-panel-review-btn" id="side-game-review-btn" type="button" style="display:none;">Game Review</button>
        </div>
      </div>
    </div>
    </div>
  `;

  function formatClockFromConfig(timeCfg) {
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

  function formatClockFromMs(totalMs, showTenths) {
    var safeMs = Math.max(0, Number(totalMs) || 0);
    var totalSecs = Math.floor(safeMs / 1000);
    var hrs = Math.floor(totalSecs / 3600);
    var mins = Math.floor(totalSecs / 60);
    var secs = totalSecs % 60;
    if (hrs > 0) {
      var remMin = Math.floor((totalSecs % 3600) / 60);
      return hrs + ':' + String(remMin).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    }
    if (showTenths) {
      var tenths = Math.floor((safeMs % 1000) / 100);
      return mins + ':' + String(secs).padStart(2, '0') + '.' + tenths;
    }
    return mins + ':' + String(secs).padStart(2, '0');
  }

  var selectedTimeCfg = (window._pendingGameConfig && window._pendingGameConfig.time) || { type: 'none', min: 0, sec: 0 };
  var selectedMode = (window._pendingGameConfig && window._pendingGameConfig.mode) || 'friend';
  var selectedSide = (window._pendingGameConfig && window._pendingGameConfig.side) === 'black' ? 'black' : 'white';
  var selectedSideChoice = (window._pendingGameConfig && window._pendingGameConfig.sideChoice) || selectedSide;
  var selectedDifficulty = (window._pendingGameConfig && window._pendingGameConfig.difficulty) || null;
  var isBotGame = selectedMode === 'bot';
  var botController = (isBotGame && window.PlayBotRuntime && typeof window.PlayBotRuntime.createController === 'function')
    ? window.PlayBotRuntime.createController({ mode: selectedMode, side: selectedSide, difficulty: selectedDifficulty })
    : null;
  var topColor = selectedSide === 'black' ? 'w' : 'b';
  var bottomColor = topColor === 'w' ? 'b' : 'w';
  var initialClockText = formatClockFromConfig(selectedTimeCfg);
  var isTimedGame = !!selectedTimeCfg && selectedTimeCfg.type !== 'none';
  var initialSeconds = Math.max(0, (Number(selectedTimeCfg.min) || 0) * 60 + (Number(selectedTimeCfg.sec) || 0));
  var startWhiteTimeMs = initialSeconds * 1000;
  var startBlackTimeMs = initialSeconds * 1000;
  var whiteTimeMs = startWhiteTimeMs;
  var blackTimeMs = startBlackTimeMs;
  var turnStartWhiteMs = whiteTimeMs;
  var turnStartBlackMs = blackTimeMs;
  var timerTickId = null;
  var checkAlertTimeoutId = null;
  var checkAlertStartDelayId = null;
  var finishDelayId = null;
  var resultShowDelayId = null;
  var gameFinished = false;
  var topTimerEl = document.getElementById('timer-top');
  var bottomTimerEl = document.getElementById('timer-bottom');
  var topTimerRowEl = document.getElementById('timer-row-top');
  var bottomTimerRowEl = document.getElementById('timer-row-bottom');
  var capturedTopEl = document.getElementById('captured-top');
  var capturedBottomEl = document.getElementById('captured-bottom');
  var gameResultOverlayEl = document.getElementById('game-result-overlay');
  var gameResultTitleEl = document.getElementById('game-result-title');
  var gameResultSubtitleEl = document.getElementById('game-result-subtitle');
  var gameResultCloseBtnEl = document.getElementById('game-result-close-btn');
  var gameReviewBtnEl = document.getElementById('game-review-btn');
  var moveListBodyEl = document.getElementById('move-list-body');
  var resignBtnEl = document.getElementById('resign-btn');
  var resignPopoverEl = document.getElementById('resign-popover');
  var resignNoBtnEl = document.getElementById('resign-no-btn');
  var resignYesBtnEl = document.getElementById('resign-yes-btn');
  var reviewControlsEl = document.getElementById('review-controls');
  var reviewSideActionsEl = document.getElementById('review-side-actions');
  var reviewStartBtnEl = document.getElementById('review-start-btn');
  var reviewPrevBtnEl = document.getElementById('review-prev-btn');
  var reviewPlayBtnEl = document.getElementById('review-play-btn');
  var reviewPlayIconEl = document.getElementById('review-play-icon');
  var reviewNextBtnEl = document.getElementById('review-next-btn');
  var reviewLastBtnEl = document.getElementById('review-last-btn');
  var sideNewGameBtnEl = document.getElementById('side-new-game-btn');
  var sideRematchBtnEl = document.getElementById('side-rematch-btn');
  var sideGameReviewBtnEl = document.getElementById('side-game-review-btn');
  var newGameBtnEl = document.getElementById('new-game-btn');
  var rematchBtnEl = document.getElementById('rematch-btn');
  var board = null;
  if (topTimerEl) {
    topTimerEl.classList.toggle('game-timer-black', topColor === 'b');
    topTimerEl.classList.toggle('game-timer-white', topColor === 'w');
  }
  if (bottomTimerEl) {
    bottomTimerEl.classList.toggle('game-timer-black', bottomColor === 'b');
    bottomTimerEl.classList.toggle('game-timer-white', bottomColor === 'w');
  }
  if (topTimerEl) topTimerEl.textContent = initialClockText;
  if (bottomTimerEl) bottomTimerEl.textContent = initialClockText;
  if (!isTimedGame) {
    if (topTimerEl) {
      topTimerEl.style.visibility = 'hidden';
      topTimerEl.style.pointerEvents = 'none';
    }
    if (bottomTimerEl) {
      bottomTimerEl.style.visibility = 'hidden';
      bottomTimerEl.style.pointerEvents = 'none';
    }
  } else {
    if (topTimerEl) {
      topTimerEl.style.visibility = '';
      topTimerEl.style.pointerEvents = '';
    }
    if (bottomTimerEl) {
      bottomTimerEl.style.visibility = '';
      bottomTimerEl.style.pointerEvents = '';
    }
  }
  var capturedByWhite = [];
  var capturedByBlack = [];
  var finishedWinner = null;
  var finishedReason = null;
  var moveHistory = [];
  var lastMovePly = 0;
  var reviewControlsVisible = false;
  var reviewPulseArmed = false;
  var reviewPly = 0;
  var reviewPlayId = null;
  var reviewStepDelayId = null;
  var reviewCheckPulseTimeoutId = null;
  var reviewCheckPulseStartDelayId = null;
  var CHECK_PULSE_DELAY_MS = 100;
  var GAME_END_POPUP_DELAY_MS = 1120;
  var piecePointMap = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  var pieceNameMap = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  var closePromotionMenuFn = null;
  var lowTimeWarnKey = '';
  var SOUND_SRC = {
    move_piece: 'sound/move_piece.mp3',
    capture: 'sound/capture.mp3',
    castle: 'sound/castle.mp3',
    check: 'sound/check.mp3',
    checkmate: 'sound/checkmate.mp3',
    illegal: 'sound/illegal.mp3',
    promote: 'sound/promote.mp3',
    stalemate: 'sound/stalemate.mp3',
    game_over: 'sound/game_over.mp3',
    start_game: 'sound/start_game.mp3',
    ten_seconds: 'sound/ten seconds.mp3'
  };
  var SOUND_POOL = {};

  function preloadGameSounds() {
    if (window.ChessSfx && typeof window.ChessSfx.init === 'function') {
      window.ChessSfx.init(SOUND_SRC);
    }
    Object.keys(SOUND_SRC).forEach(function(key) {
      if (SOUND_POOL[key]) return;
      var a = new Audio(SOUND_SRC[key]);
      a.preload = 'auto';
      SOUND_POOL[key] = a;
    });
  }

  function playGameSound(key) {
    if (window.ChessSfx && typeof window.ChessSfx.play === 'function') {
      if (window.ChessSfx.play(key)) return;
    }
    var src = SOUND_SRC[key];
    if (!src) return;
    try {
      var base = SOUND_POOL[key] || new Audio(src);
      SOUND_POOL[key] = base;
      base.pause();
      base.currentTime = 0;
      base.play().catch(function() {});
    } catch (e) {}
  }

  function playMoveSound(moveObj, gameObj) {
    if (!moveObj) return;
    var g = gameObj || window._localGame;
    if (g) {
      var mateNow =
        (typeof g.isCheckmate === 'function' && g.isCheckmate()) ||
        (typeof g.in_checkmate === 'function' && g.in_checkmate());
      if (mateNow) {
        playGameSound('checkmate');
        return;
      }
      var checkNow =
        (typeof g.isCheck === 'function' && g.isCheck()) ||
        (typeof g.in_check === 'function' && g.in_check());
      if (checkNow) {
        playGameSound('check');
        return;
      }
    }
    var flags = String(moveObj.flags || '');
    var san = String(moveObj.san || '');
    if (moveObj.promotion) playGameSound('promote');
    else if (flags.indexOf('k') !== -1 || flags.indexOf('q') !== -1 || san.indexOf('O-O') !== -1) playGameSound('castle');
    else if (moveObj.captured || flags.indexOf('c') !== -1 || flags.indexOf('e') !== -1) playGameSound('capture');
    else playGameSound('move_piece');
  }

  function playHistoryMoveSound(moveObj) {
    if (!moveObj) return;
    var san = String(moveObj.san || '');
    if (san.indexOf('#') !== -1) {
      playGameSound('checkmate');
      return;
    }
    if (san.indexOf('+') !== -1) {
      playGameSound('check');
      return;
    }
    if (moveObj.promotion) playGameSound('promote');
    else if (san.indexOf('O-O') !== -1) playGameSound('castle');
    else if (moveObj.captured || san.indexOf('x') !== -1) playGameSound('capture');
    else playGameSound('move_piece');
  }

  preloadGameSounds();

  function getCapturedPoints(list) {
    return list.reduce(function(sum, pieceCode) {
      return sum + (piecePointMap[pieceCode] || 0);
    }, 0);
  }

  function pieceImgPath(colorCode, pieceCode) {
    var colorName = colorCode === 'w' ? 'white' : 'black';
    var name = pieceNameMap[pieceCode] || 'pawn';
    return 'chessboard/img/' + colorName + '/' + name + '.png';
  }

  function renderCaptureStrip(containerEl, capturedList, capturedColor) {
    if (!containerEl) return;
    containerEl.innerHTML = '';
    var pieceOrder = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };
    var grouped = capturedList.slice().sort(function(a, b) {
      return (pieceOrder[a] ?? 99) - (pieceOrder[b] ?? 99);
    });

    grouped.forEach(function(pieceCode, idx) {
      var img = document.createElement('img');
      img.className = 'capture-piece-img';
      if (idx > 0 && grouped[idx - 1] === pieceCode) {
        img.classList.add('capture-piece-tight');
      }
      img.src = pieceImgPath(capturedColor, pieceCode);
      img.alt = pieceCode;
      containerEl.appendChild(img);
    });
  }

  function renderCapturedPieces() {
    var topCapturedBy = topColor === 'w' ? capturedByWhite : capturedByBlack;
    var bottomCapturedBy = topColor === 'w' ? capturedByBlack : capturedByWhite;
    var topCapturedColor = topColor === 'w' ? 'b' : 'w';
    var bottomCapturedColor = bottomColor === 'w' ? 'b' : 'w';

    renderCaptureStrip(capturedTopEl, topCapturedBy, topCapturedColor);
    renderCaptureStrip(capturedBottomEl, bottomCapturedBy, bottomCapturedColor);

    var whiteGain = getCapturedPoints(capturedByWhite);
    var blackGain = getCapturedPoints(capturedByBlack);
    var diff = whiteGain - blackGain;

    if (capturedTopEl) {
      capturedTopEl.classList.remove('has-lead');
      capturedTopEl.removeAttribute('data-lead');
    }
    if (capturedBottomEl) {
      capturedBottomEl.classList.remove('has-lead');
      capturedBottomEl.removeAttribute('data-lead');
    }

    var whiteLeadEl = topColor === 'w' ? capturedTopEl : capturedBottomEl;
    var blackLeadEl = topColor === 'b' ? capturedTopEl : capturedBottomEl;

    if (diff > 0 && whiteLeadEl) {
      whiteLeadEl.classList.add('has-lead');
      whiteLeadEl.setAttribute('data-lead', '+' + diff);
    } else if (diff < 0 && blackLeadEl) {
      blackLeadEl.classList.add('has-lead');
      blackLeadEl.setAttribute('data-lead', '+' + Math.abs(diff));
    }
  }

  function handleCapturedPiece(moveObj) {
    if (!moveObj || !moveObj.captured) return;
    var capturedCode = String(moveObj.captured).toLowerCase();
    if (moveObj.color === 'w') {
      capturedByWhite.push(capturedCode);
    } else {
      capturedByBlack.push(capturedCode);
    }
    renderCapturedPieces();
  }
  renderCapturedPieces();

  function createMoveCell(moveObj, plyIndex) {
    var cell = document.createElement('div');
    cell.className = 'move-cell';
    if (!moveObj) return cell;
    cell.dataset.ply = String(plyIndex);
    cell.classList.add('move-cell-clickable');

    var main = document.createElement('div');
    main.className = 'move-main';

    var icon = document.createElement('img');
    icon.className = 'move-piece-icon';
    icon.src = pieceImgPath(moveObj.color, moveObj.piece);
    icon.alt = moveObj.piece;
    main.appendChild(icon);

    var text = document.createElement('span');
    text.className = 'move-text';
    text.textContent = moveObj.san || '';
    main.appendChild(text);
    cell.appendChild(main);

    var highlightedPly = reviewControlsVisible ? reviewPly : lastMovePly;
    if (plyIndex === highlightedPly) {
      cell.classList.add('latest');
    }
    return cell;
  }

  function createTimeLine(moveObj, isWhiteLine) {
    var line = document.createElement('div');
    line.className = 'move-time-line';
    if (!moveObj || typeof moveObj.spentMs !== 'number') {
      line.classList.add('empty');
      return line;
    }

    var track = document.createElement('div');
    track.className = 'move-time-track';
    var fill = document.createElement('div');
    fill.className = 'move-time-fill ' + (isWhiteLine ? 'white' : 'black');
    var pct = Math.max(8, Math.min(100, (moveObj.spentMs / 10000) * 100));
    fill.style.width = pct + '%';
    track.appendChild(fill);

    var txt = document.createElement('span');
    txt.className = 'move-time-text';
    txt.textContent = (Math.max(0, moveObj.spentMs) / 1000).toFixed(1) + 's';

    line.appendChild(track);
    line.appendChild(txt);
    return line;
  }

  function renderMoveList() {
    if (!moveListBodyEl) return;
    var keepBottom = !gameFinished && !reviewControlsVisible;
    moveListBodyEl.innerHTML = '';

    for (var i = 0; i < moveHistory.length; i += 2) {
      var whiteMove = moveHistory[i];
      var blackMove = moveHistory[i + 1];
      var row = document.createElement('div');
      row.className = 'move-row' + (((i / 2) % 2 === 0) ? ' row-dark' : ' row-light');

      var num = document.createElement('div');
      num.className = 'move-num';
      num.textContent = (Math.floor(i / 2) + 1) + '.';
      row.appendChild(num);

      row.appendChild(createMoveCell(whiteMove, i + 1));
      row.appendChild(createMoveCell(blackMove, i + 2));

      var timeCol = document.createElement('div');
      timeCol.className = 'move-time-col';
      timeCol.appendChild(createTimeLine(whiteMove, true));
      timeCol.appendChild(createTimeLine(blackMove, false));
      row.appendChild(timeCol);

      moveListBodyEl.appendChild(row);
    }

    if (gameFinished && finishedWinner) {
      var resultRow = document.createElement('div');
      resultRow.className = 'move-result-row';
      if (String(finishedWinner).toLowerCase() === 'draw') {
        resultRow.textContent = '♚½  ½-½  ♔½';
      } else {
        resultRow.textContent = finishedWinner === 'White' ? '1-0' : '0-1';
      }
      moveListBodyEl.appendChild(resultRow);
    }

    if (keepBottom) {
      moveListBodyEl.scrollTop = moveListBodyEl.scrollHeight;
    }
  }

  function getCurrentMoveSpentMs(moverColor) {
    if (!isTimedGame) return null;
    if (moverColor === 'w') return Math.max(0, turnStartWhiteMs - whiteTimeMs);
    return Math.max(0, turnStartBlackMs - blackTimeMs);
  }

  function recordMove(moveObj, spentMs) {
    if (!moveObj) return;
    var normalizedSpent = typeof spentMs === 'number' ? spentMs : (isTimedGame ? 0 : null);
    moveHistory.push({
      san: moveObj.san,
      piece: String(moveObj.piece || 'p').toLowerCase(),
      color: String(moveObj.color || 'w').toLowerCase(),
      from: moveObj.from,
      to: moveObj.to,
      promotion: moveObj.promotion || null,
      captured: moveObj.captured ? String(moveObj.captured).toLowerCase() : null,
      spentMs: normalizedSpent
    });
    lastMovePly = moveHistory.length;
    renderMoveList();
  }

  function stopReviewPlayback() {
    if (reviewPlayId) {
      clearInterval(reviewPlayId);
      reviewPlayId = null;
    }
    if (reviewStepDelayId) {
      clearTimeout(reviewStepDelayId);
      reviewStepDelayId = null;
    }
    if (reviewPlayIconEl) {
      reviewPlayIconEl.src = 'button/play.svg';
      reviewPlayIconEl.alt = 'Play';
    }
  }

  function renderBoardAtPly(ply) {
    if (!board || !window.Chess) return;
    var n = Math.max(0, Math.min(moveHistory.length, Number(ply) || 0));
    var temp = new Chess();
    for (var i = 0; i < n; i++) {
      var m = moveHistory[i];
      temp.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
    }
    board.position(temp.fen(), true);
    document.querySelectorAll('.square-55d63.move-highlight').forEach(function(sq) {
      sq.classList.remove('move-highlight');
    });
    if (n > 0) {
      var lm = moveHistory[n - 1];
      var srcEl = document.querySelector('.square-55d63[data-square="' + lm.from + '"]');
      var tgtEl = document.querySelector('.square-55d63[data-square="' + lm.to + '"]');
      if (srcEl) srcEl.classList.add('move-highlight');
      if (tgtEl) tgtEl.classList.add('move-highlight');
    }
    clearGameEndDecorForBoard('#board');
    if (gameFinished && n === moveHistory.length) {
      applyGameEndDecorForBoard(temp, '#board', finishedWinner, finishedReason);
    }
    if (reviewPulseArmed) {
      scheduleReviewCheckAlert(temp, '#board');
    } else {
      clearCheckAlertVisualForBoard('#board');
    }
  }

  function getRemainingTimesAtPly(ply) {
    var n = Math.max(0, Math.min(moveHistory.length, Number(ply) || 0));
    var whiteRemaining = startWhiteTimeMs;
    var blackRemaining = startBlackTimeMs;
    for (var i = 0; i < n; i++) {
      var mv = moveHistory[i];
      var spent = Math.max(0, Number(mv && mv.spentMs) || 0);
      if (mv && mv.color === 'w') whiteRemaining = Math.max(0, whiteRemaining - spent);
      else blackRemaining = Math.max(0, blackRemaining - spent);
    }
    return { white: whiteRemaining, black: blackRemaining };
  }

  function renderTimersForReviewPly(ply) {
    if (!isTimedGame) return;
    var remain = getRemainingTimesAtPly(ply);
    whiteTimeMs = remain.white;
    blackTimeMs = remain.black;
    var activeTurn = (Math.max(0, Number(ply) || 0) % 2 === 0) ? 'w' : 'b';
    renderTurnTimers(activeTurn);
  }

  function setReviewPly(nextPly, silent) {
    var prevPly = reviewPly;
    reviewPly = Math.max(0, Math.min(moveHistory.length, Number(nextPly) || 0));
    if (!silent && reviewPly > prevPly) {
      playHistoryMoveSound(moveHistory[reviewPly - 1]);
    }
    renderBoardAtPly(reviewPly);
    renderTimersForReviewPly(reviewPly);
    renderMoveList();
    updateReviewButtons();
  }

  function queueReviewPly(targetPly) {
    if (reviewStepDelayId) clearTimeout(reviewStepDelayId);
    reviewStepDelayId = setTimeout(function() {
      reviewStepDelayId = null;
      setReviewPly(targetPly);
    }, 75);
  }

  function updateReviewButtons() {
    if (!reviewControlsVisible) return;
    var atStart = reviewPly <= 0;
    var atEnd = reviewPly >= moveHistory.length;
    if (reviewStartBtnEl) reviewStartBtnEl.disabled = atStart;
    if (reviewPrevBtnEl) reviewPrevBtnEl.disabled = atStart;
    if (reviewNextBtnEl) reviewNextBtnEl.disabled = atEnd;
    if (reviewLastBtnEl) reviewLastBtnEl.disabled = atEnd;
    if (reviewPlayBtnEl) reviewPlayBtnEl.disabled = moveHistory.length === 0;
  }

  function enableReviewControls() {
    reviewControlsVisible = true;
    reviewPulseArmed = false;
    if (reviewCheckPulseStartDelayId) {
      clearTimeout(reviewCheckPulseStartDelayId);
      reviewCheckPulseStartDelayId = null;
    }
    if (reviewControlsEl) reviewControlsEl.style.display = 'grid';
    setReviewPly(moveHistory.length, true);
  }

  function getTimeControlLabel(timeCfg) {
    if (!timeCfg || timeCfg.type === 'none') return 'No timer';
    var totalSeconds = Math.max(0, (Number(timeCfg.min) || 0) * 60 + (Number(timeCfg.sec) || 0));
    var hrs = Math.floor(totalSeconds / 3600);
    var minsPart = Math.floor((totalSeconds % 3600) / 60);
    var secsPart = totalSeconds % 60;
    if (hrs > 0) return hrs + ':' + String(minsPart).padStart(2, '0') + ':' + String(secsPart).padStart(2, '0');
    return minsPart + ':' + String(secsPart).padStart(2, '0');
  }

  function buildFinishedGamePayload() {
    return {
      mode: selectedMode,
      time: selectedTimeCfg,
      side: selectedSide,
      sideChoice: selectedSideChoice,
      difficulty: selectedDifficulty,
      result: { winner: finishedWinner, reason: finishedReason },
      moves: moveHistory.map(function(m) {
        return {
          san: m.san,
          piece: m.piece,
          color: m.color,
          from: m.from,
          to: m.to,
          promotion: m.promotion || null,
          captured: m.captured || null,
          spentMs: typeof m.spentMs === 'number' ? m.spentMs : null
        };
      })
    };
  }

  function openGameReview() {
    window._lastFinishedGame = buildFinishedGamePayload();
    if (typeof loadGameReview === 'function') {
      loadGameReview();
    }
  }

  function showGameResult(winnerColor, reasonText) {
    var reason = String(reasonText || '').toLowerCase();
    var isDraw = reason.indexOf('stalemate') !== -1 || reason.indexOf('insufficient') !== -1 || String(winnerColor || '').toLowerCase() === 'draw';
    if (gameResultTitleEl) {
      if (reason.indexOf('stalemate') !== -1) gameResultTitleEl.textContent = 'Stalemate';
      else if (isDraw) gameResultTitleEl.textContent = 'Draw';
      else gameResultTitleEl.textContent = winnerColor + ' won';
    }
    if (gameResultSubtitleEl) {
      if (reason.indexOf('stalemate') !== -1) gameResultSubtitleEl.textContent = 'by stalemate';
      else if (reason.indexOf('insufficient') !== -1) gameResultSubtitleEl.textContent = 'insufficient material';
      else gameResultSubtitleEl.textContent = reasonText;
    }
    if (newGameBtnEl) newGameBtnEl.textContent = 'New ' + getTimeControlLabel(selectedTimeCfg);
    if (gameResultOverlayEl) gameResultOverlayEl.style.display = 'flex';
  }

  function disposeBotEngine() {
    if (botController && typeof botController.dispose === 'function') {
      try { botController.dispose(); } catch (e) {}
    }
  }

  function canPlayerControl(game, pieceColor) {
    if (!botController || typeof botController.canPlayerMove !== 'function') return true;
    return botController.canPlayerMove(game, pieceColor);
  }

  function finishGame(winnerColor, reasonText) {
    if (gameFinished) return;
    if (finishDelayId) {
      clearTimeout(finishDelayId);
      finishDelayId = null;
    }
    gameFinished = true;
    finishedWinner = winnerColor;
    finishedReason = reasonText;
    window._lastFinishedGame = buildFinishedGamePayload();
    disposeBotEngine();
    stopTurnTimer();
    if (typeof closePromotionMenuFn === 'function') closePromotionMenuFn();
    setTimerActiveVisual(null);
    clearCheckAlertVisual();
    var reason = String(reasonText || '').toLowerCase();
    if (reason.indexOf('checkmate') === -1) {
      if (reason.indexOf('stalemate') !== -1 || reason.indexOf('insufficient') !== -1) playGameSound('stalemate');
      else playGameSound('game_over');
    }
    if (window._localGame) {
      var isDraw = reason.indexOf('stalemate') !== -1 || reason.indexOf('insufficient') !== -1 || String(winnerColor || '').toLowerCase() === 'draw';
      requestAnimationFrame(function() {
        if (isDraw) applyGameDrawDecorForBoard(window._localGame, '#board');
        else applyGameEndDecorForBoard(window._localGame, '#board', winnerColor, reasonText);
      });
    }
    if (resultShowDelayId) {
      clearTimeout(resultShowDelayId);
      resultShowDelayId = null;
    }
    resultShowDelayId = setTimeout(function() {
      resultShowDelayId = null;
      showGameResult(winnerColor, reasonText);
    }, GAME_END_POPUP_DELAY_MS);
    if (resignPopoverEl) resignPopoverEl.style.display = 'none';
    if (resignBtnEl) resignBtnEl.style.display = 'none';
  }

  function scheduleFinishGame(winnerColor, reasonText, delayMs) {
    if (gameFinished) return;
    if (finishDelayId) clearTimeout(finishDelayId);
    finishDelayId = setTimeout(function() {
      finishDelayId = null;
      finishGame(winnerColor, reasonText);
    }, Math.max(0, delayMs || 0));
  }

  if (newGameBtnEl) {
    newGameBtnEl.addEventListener('click', function() {
      window._pendingGameConfig = {
        mode: selectedMode,
        time: selectedTimeCfg,
        side: selectedSide,
        sideChoice: selectedSideChoice,
        difficulty: selectedDifficulty
      };
      loadPlayFriend();
    });
  }
  if (sideNewGameBtnEl) {
    sideNewGameBtnEl.addEventListener('click', function() {
      window._pendingGameConfig = {
        mode: selectedMode,
        time: selectedTimeCfg,
        side: selectedSide,
        sideChoice: selectedSideChoice,
        difficulty: selectedDifficulty
      };
      loadPlayFriend();
    });
  }

  if (rematchBtnEl) {
    rematchBtnEl.addEventListener('click', function() {
      window._pendingGameConfig = {
        mode: selectedMode,
        time: { type: 'bullet', min: 1, sec: 0 },
        side: selectedSide,
        sideChoice: selectedSideChoice,
        difficulty: selectedDifficulty
      };
      if (typeof loadPlayWithTimeSelection === 'function') {
        loadPlayWithTimeSelection(selectedMode);
      } else {
        loadPlay();
      }
    });
  }
  if (sideRematchBtnEl) {
    sideRematchBtnEl.addEventListener('click', function() {
      window._pendingGameConfig = {
        mode: selectedMode,
        time: { type: 'bullet', min: 1, sec: 0 },
        side: selectedSide,
        sideChoice: selectedSideChoice,
        difficulty: selectedDifficulty
      };
      if (typeof loadPlayWithTimeSelection === 'function') {
        loadPlayWithTimeSelection(selectedMode);
      } else {
        loadPlay();
      }
    });
  }

  if (gameResultCloseBtnEl) {
    gameResultCloseBtnEl.addEventListener('click', function() {
      if (gameResultOverlayEl) gameResultOverlayEl.style.display = 'none';
      enableReviewControls();
      if (reviewSideActionsEl) reviewSideActionsEl.style.display = 'grid';
      if (sideNewGameBtnEl) sideNewGameBtnEl.textContent = 'New ' + getTimeControlLabel(selectedTimeCfg);
      if (sideGameReviewBtnEl) sideGameReviewBtnEl.style.display = '';
      if (moveListBodyEl) {
        requestAnimationFrame(function() {
          moveListBodyEl.scrollTop = 0;
        });
      }
    });
  }

  if (gameReviewBtnEl) {
    gameReviewBtnEl.addEventListener('click', function() {
      openGameReview();
    });
  }

  if (moveListBodyEl) {
    moveListBodyEl.addEventListener('click', function(evt) {
      var target = evt.target && evt.target.closest ? evt.target.closest('.move-cell[data-ply]') : null;
      if (!target) return;
      if (!reviewControlsVisible) return;
      var ply = Number(target.getAttribute('data-ply'));
      if (!Number.isFinite(ply)) return;
      reviewPulseArmed = true;
      stopReviewPlayback();
      setReviewPly(ply);
    });
  }

  if (sideGameReviewBtnEl) {
    sideGameReviewBtnEl.addEventListener('click', function() {
      openGameReview();
    });
  }

  if (reviewStartBtnEl) {
    reviewStartBtnEl.addEventListener('click', function() {
      reviewPulseArmed = true;
      stopReviewPlayback();
      setReviewPly(0);
    });
  }

  if (reviewPrevBtnEl) {
    reviewPrevBtnEl.addEventListener('click', function() {
      reviewPulseArmed = true;
      stopReviewPlayback();
      queueReviewPly(reviewPly - 1);
    });
  }

  if (reviewNextBtnEl) {
    reviewNextBtnEl.addEventListener('click', function() {
      reviewPulseArmed = true;
      stopReviewPlayback();
      queueReviewPly(reviewPly + 1);
    });
  }

  if (reviewLastBtnEl) {
    reviewLastBtnEl.addEventListener('click', function() {
      reviewPulseArmed = true;
      stopReviewPlayback();
      setReviewPly(moveHistory.length);
    });
  }

  if (reviewPlayBtnEl) {
    reviewPlayBtnEl.addEventListener('click', function() {
      reviewPulseArmed = true;
      if (reviewPlayId) {
        stopReviewPlayback();
        updateReviewButtons();
        return;
      }
      if (moveHistory.length === 0) return;
      if (reviewPly >= moveHistory.length) {
        setReviewPly(0);
      }
      if (reviewPlayIconEl) {
        reviewPlayIconEl.src = 'button/pause.svg';
        reviewPlayIconEl.alt = 'Pause';
      }
      reviewPlayId = setInterval(function() {
        if (reviewPly >= moveHistory.length) {
          stopReviewPlayback();
          updateReviewButtons();
          return;
        }
        setReviewPly(reviewPly + 1);
      }, 700);
      updateReviewButtons();
    });
  }

  if (resignBtnEl && resignPopoverEl) {
    resignBtnEl.addEventListener('click', function() {
      if (gameFinished) return;
      resignPopoverEl.style.display = resignPopoverEl.style.display === 'none' ? 'block' : 'none';
    });
  }

  if (resignNoBtnEl && resignPopoverEl) {
    resignNoBtnEl.addEventListener('click', function() {
      resignPopoverEl.style.display = 'none';
    });
  }

  if (resignYesBtnEl && resignPopoverEl) {
    resignYesBtnEl.addEventListener('click', function() {
      if (gameFinished) return;
      resignPopoverEl.style.display = 'none';
      var turn = (window._localGame && typeof window._localGame.turn === 'function') ? window._localGame.turn() : 'w';
      var winner = turn === 'w' ? 'Black' : 'White';
      finishGame(winner, 'by resignation');
    });
  }

  document.addEventListener('mousedown', function(evt) {
    if (!resignPopoverEl || resignPopoverEl.style.display === 'none') return;
    var insidePopover = resignPopoverEl.contains(evt.target);
    var onResignBtn = resignBtnEl && resignBtnEl.contains(evt.target);
    if (!insidePopover && !onResignBtn) {
      resignPopoverEl.style.display = 'none';
    }
  });

  function stopTurnTimer() {
    if (timerTickId) {
      clearInterval(timerTickId);
      timerTickId = null;
    }
    if (topTimerEl) topTimerEl.classList.remove('game-timer-danger');
    if (bottomTimerEl) bottomTimerEl.classList.remove('game-timer-danger');
  }

  function setTimerActiveVisual(activeTurn) {
    if (!topTimerEl || !bottomTimerEl) return;
    if (!activeTurn) {
      topTimerEl.classList.remove('game-timer-active', 'game-timer-inactive', 'game-timer-danger');
      bottomTimerEl.classList.remove('game-timer-active', 'game-timer-inactive', 'game-timer-danger');
      return;
    }
    var topActive = activeTurn === topColor;
    var bottomActive = activeTurn === bottomColor;
    topTimerEl.classList.toggle('game-timer-active', topActive);
    topTimerEl.classList.toggle('game-timer-inactive', !topActive);
    bottomTimerEl.classList.toggle('game-timer-active', bottomActive);
    bottomTimerEl.classList.toggle('game-timer-inactive', !bottomActive);
  }

  function renderTurnTimers(activeTurn) {
    var topMs = topColor === 'w' ? whiteTimeMs : blackTimeMs;
    var bottomMs = bottomColor === 'w' ? whiteTimeMs : blackTimeMs;
    var topActive = activeTurn === topColor;
    var bottomActive = activeTurn === bottomColor;
    var topTenths = topActive && topMs <= 20000;
    var bottomTenths = bottomActive && bottomMs <= 20000;
    if (topTimerEl) topTimerEl.textContent = isTimedGame ? formatClockFromMs(topMs, topTenths) : '--:--';
    if (bottomTimerEl) bottomTimerEl.textContent = isTimedGame ? formatClockFromMs(bottomMs, bottomTenths) : '--:--';
    setTimerActiveVisual(activeTurn || 'w');
    var timerRunning = !!timerTickId || (isTimedGame && !gameFinished && !!activeTurn);
    if (topTimerEl) topTimerEl.classList.toggle('game-timer-danger', timerRunning && topActive && topMs < 10000);
    if (bottomTimerEl) bottomTimerEl.classList.toggle('game-timer-danger', timerRunning && bottomActive && bottomMs < 10000);
    if (timerRunning && activeTurn) {
      var activeMs = activeTurn === 'w' ? whiteTimeMs : blackTimeMs;
      var nowKey = activeTurn + ':' + (activeMs < 10000 ? 'low' : 'ok');
      if (activeMs < 10000 && lowTimeWarnKey !== nowKey) playGameSound('ten_seconds');
      lowTimeWarnKey = nowKey;
    }
  }

  function isGameOverNow() {
    if (!window._localGame) return false;
    if (typeof window._localGame.isGameOver === 'function') return window._localGame.isGameOver();
    if (typeof window._localGame.game_over === 'function') return window._localGame.game_over();
    return false;
  }

  function clearCheckAlertVisual() {
    if (checkAlertStartDelayId) {
      clearTimeout(checkAlertStartDelayId);
      checkAlertStartDelayId = null;
    }
    document.querySelectorAll('#board .square-55d63.king-check-alert').forEach(function(el) {
      el.classList.remove('king-check-alert');
    });
    document.querySelectorAll('#board .piece-417db.king-check-piece-alert, #board [data-piece].king-check-piece-alert').forEach(function(el) {
      el.classList.remove('king-check-piece-alert');
    });
  }

  function clearCheckAlertVisualForBoard(rootSelector) {
    var root = rootSelector || '#board';
    if (root === '#board' && reviewCheckPulseStartDelayId) {
      clearTimeout(reviewCheckPulseStartDelayId);
      reviewCheckPulseStartDelayId = null;
    }
    document.querySelectorAll(root + ' .square-55d63.king-check-alert').forEach(function(el) {
      el.classList.remove('king-check-alert');
    });
    document.querySelectorAll(root + ' .piece-417db.king-check-piece-alert, ' + root + ' [data-piece].king-check-piece-alert').forEach(function(el) {
      el.classList.remove('king-check-piece-alert');
    });
  }

  function clearGameEndDecorForBoard(rootSelector) {
    var root = rootSelector || '#board';
    document.querySelectorAll(root + ' .square-55d63.game-end-win-square, ' + root + ' .square-55d63.game-end-lose-square, ' + root + ' .square-55d63.game-end-draw-square').forEach(function(el) {
      el.classList.remove('game-end-win-square', 'game-end-lose-square', 'game-end-draw-square');
    });
    document.querySelectorAll(root + ' .square-55d63.board-end-emoji-host').forEach(function(el) {
      el.classList.remove('board-end-emoji-host');
    });
    document.querySelectorAll(root + ' .piece-417db.game-end-win-piece, ' + root + ' [data-piece].game-end-win-piece, ' + root + ' .piece-417db.game-end-lose-piece, ' + root + ' [data-piece].game-end-lose-piece, ' + root + ' .piece-417db.game-end-draw-piece, ' + root + ' [data-piece].game-end-draw-piece').forEach(function(el) {
      el.classList.remove('game-end-win-piece', 'game-end-lose-piece', 'game-end-draw-piece');
    });
    document.querySelectorAll(root + ' .board-end-emoji').forEach(function(el) {
      el.remove();
    });
  }

  function crownSvgMarkup() {
    return '<svg width="220" height="160" viewBox="0 0 220 160" xmlns="http://www.w3.org/2000/svg"><path d="M20 60 L20 20 L60 60 L110 10 L150 60 L190 20 L190 60 L190 120 Q110 150 20 120 Z" fill="white"/></svg>';
  }

  function emojiForLoseReason(reasonText, loserColorCode) {
    var reason = String(reasonText || '').toLowerCase();
    if (reason.indexOf('resign') !== -1) {
      return { kind: 'img', src: 'button/white-flag.png', alt: 'Resigned', imgClass: 'board-end-badge-img-flag' };
    }
    if (reason.indexOf('time') !== -1) {
      return { kind: 'img', src: 'button/timer.png', alt: 'Time out', imgClass: 'board-end-badge-img-timer' };
    }
    if (reason.indexOf('checkmate') !== -1) {
      return {
        kind: 'img',
        src: 'chessboard/img/' + (loserColorCode === 'w' ? 'white' : 'black') + '/king.png',
        alt: 'Checkmated',
        imgClass: 'board-end-badge-img-king board-end-badge-img-rotate-left'
      };
    }
    return {
      kind: 'img',
      src: 'chessboard/img/' + (loserColorCode === 'w' ? 'white' : 'black') + '/king.png',
      alt: 'King',
      imgClass: 'board-end-badge-img-king'
    };
  }

  function addBoardEndEmoji(root, square, payload, className) {
    if (!payload || !square) return;
    var sqEl = document.querySelector(root + ' .square-55d63[data-square="' + square + '"]');
    if (!sqEl) return;
    sqEl.classList.add('board-end-emoji-host');
    var badge = document.createElement('span');
    badge.className = 'board-end-emoji ' + (className || '');
    if (square.length === 2) {
      var topRank = selectedSide === 'black' ? '1' : '8';
      var rightFile = selectedSide === 'black' ? 'a' : 'h';
      if (square[1] === topRank) badge.classList.add('board-end-emoji-top-rank');
      if (square[0] === rightFile) badge.classList.add('board-end-emoji-h-file');
    }
    if (typeof payload === 'string') {
      badge.textContent = payload;
    } else if (payload.kind === 'svg') {
      badge.innerHTML = payload.markup || '';
    } else if (payload.kind === 'img' && payload.src) {
      var img = document.createElement('img');
      img.src = payload.src;
      img.alt = payload.alt || '';
      img.className = 'board-end-badge-img ' + (payload.imgClass || '');
      if ((payload.imgClass || '').indexOf('board-end-badge-img-flag') !== -1) {
        badge.classList.add('board-end-emoji-flag');
      }
      badge.appendChild(img);
    } else if (payload.text) {
      badge.textContent = payload.text;
    }
    sqEl.appendChild(badge);
  }

  function applyGameEndDecorForBoard(gameObj, rootSelector, winnerColorText, reasonText) {
    var root = rootSelector || '#board';
    if (!gameObj) return;
    clearGameEndDecorForBoard(root);

    var winnerCode = String(winnerColorText || '').toLowerCase() === 'black' ? 'b' : 'w';
    var loserCode = winnerCode === 'w' ? 'b' : 'w';
    var winnerKingSq = findKingSquareOnGame(gameObj, winnerCode);
    var loserKingSq = findKingSquareOnGame(gameObj, loserCode);

    if (winnerKingSq) {
      var wSqEl = document.querySelector(root + ' .square-55d63[data-square="' + winnerKingSq + '"]');
      if (wSqEl) {
        wSqEl.classList.add('game-end-win-square');
        var wPieceEl = wSqEl.querySelector('.piece-417db, [data-piece]');
        if (wPieceEl) wPieceEl.classList.add('game-end-win-piece');
      }
      addBoardEndEmoji(root, winnerKingSq, { kind: 'svg', markup: crownSvgMarkup() }, 'board-end-emoji-win');
    }

    if (loserKingSq) {
      var lSqEl = document.querySelector(root + ' .square-55d63[data-square="' + loserKingSq + '"]');
      if (lSqEl) {
        lSqEl.classList.add('game-end-lose-square');
        var lPieceEl = lSqEl.querySelector('.piece-417db, [data-piece]');
        if (lPieceEl) lPieceEl.classList.add('game-end-lose-piece');
      }
      var loseEmoji = emojiForLoseReason(reasonText, loserCode);
      addBoardEndEmoji(root, loserKingSq, loseEmoji, 'board-end-emoji-lose');
    }
  }

  function applyGameDrawDecorForBoard(gameObj, rootSelector) {
    var root = rootSelector || '#board';
    if (!gameObj) return;
    clearGameEndDecorForBoard(root);
    ['w', 'b'].forEach(function(colorCode) {
      var kingSq = findKingSquareOnGame(gameObj, colorCode);
      if (!kingSq) return;
      var sqEl = document.querySelector(root + ' .square-55d63[data-square="' + kingSq + '"]');
      if (sqEl) {
        sqEl.classList.add('game-end-draw-square');
        var pieceEl = sqEl.querySelector('.piece-417db, [data-piece]');
        if (pieceEl) pieceEl.classList.add('game-end-draw-piece');
      }
      addBoardEndEmoji(root, kingSq, { text: '½' }, 'board-end-emoji-draw');
    });
  }

  function findKingSquareOnGame(gameObj, colorCode) {
    if (!gameObj || typeof gameObj.board !== 'function') return null;
    var rows = gameObj.board();
    if (!Array.isArray(rows)) return null;
    for (var r = 0; r < rows.length; r++) {
      for (var c = 0; c < rows[r].length; c++) {
        var p = rows[r][c];
        if (!p) continue;
        if (p.type !== 'k' || p.color !== colorCode) continue;
        var file = String.fromCharCode(97 + c);
        var rank = String(8 - r);
        return file + rank;
      }
    }
    return null;
  }

  function findKingSquareForColor(colorCode) {
    return findKingSquareOnGame(window._localGame, colorCode);
  }

  function triggerCheckAlertOnBoard(gameObj, rootSelector) {
    if (!gameObj) return;
    var inCheck =
      (typeof gameObj.isCheck === 'function' && gameObj.isCheck()) ||
      (typeof gameObj.in_check === 'function' && gameObj.in_check());
    clearCheckAlertVisualForBoard(rootSelector);
    if (!inCheck) return;
    var checkedColor = typeof gameObj.turn === 'function' ? gameObj.turn() : 'w';
    var kingSquare = findKingSquareOnGame(gameObj, checkedColor);
    if (!kingSquare) return;
    var root = rootSelector || '#board';
    var sqEl = document.querySelector(root + ' .square-55d63[data-square="' + kingSquare + '"]');
    if (!sqEl) return;
    sqEl.classList.add('king-check-alert');
    var kingPieceEl = sqEl.querySelector('.piece-417db, [data-piece]');
    if (kingPieceEl) kingPieceEl.classList.add('king-check-piece-alert');
    if (reviewCheckPulseTimeoutId) clearTimeout(reviewCheckPulseTimeoutId);
    reviewCheckPulseTimeoutId = setTimeout(function() {
      reviewCheckPulseTimeoutId = null;
      clearCheckAlertVisualForBoard(root);
    }, 300);
  }

  function scheduleReviewCheckAlert(gameObj, rootSelector) {
    if (reviewCheckPulseStartDelayId) clearTimeout(reviewCheckPulseStartDelayId);
    reviewCheckPulseStartDelayId = setTimeout(function() {
      reviewCheckPulseStartDelayId = null;
      requestAnimationFrame(function() {
        triggerCheckAlertOnBoard(gameObj, rootSelector || '#board');
      });
    }, CHECK_PULSE_DELAY_MS);
  }

  function triggerCheckAlert() {
    if (!window._localGame) return;
    var checkedColor = null;
    if (window.Chess && typeof window._localGame.fen === 'function') {
      var fen = String(window._localGame.fen() || '');
      var parts = fen.split(' ');
      if (parts.length >= 2) {
        try {
          parts[1] = 'w';
          var wProbe = new Chess(parts.join(' '));
          var wInCheck =
            (typeof wProbe.isCheck === 'function' && wProbe.isCheck()) ||
            (typeof wProbe.in_check === 'function' && wProbe.in_check());
          if (wInCheck) checkedColor = 'w';
        } catch (e) {}
        try {
          parts[1] = 'b';
          var bProbe = new Chess(parts.join(' '));
          var bInCheck =
            (typeof bProbe.isCheck === 'function' && bProbe.isCheck()) ||
            (typeof bProbe.in_check === 'function' && bProbe.in_check());
          if (bInCheck) checkedColor = 'b';
        } catch (e2) {}
      }
    }
    if (!checkedColor) {
      var checkNow =
        (typeof window._localGame.isCheck === 'function' && window._localGame.isCheck()) ||
        (typeof window._localGame.in_check === 'function' && window._localGame.in_check());
      if (!checkNow) return;
      checkedColor = typeof window._localGame.turn === 'function' ? window._localGame.turn() : 'w';
    }

    var kingSquare = findKingSquareForColor(checkedColor);
    if (!kingSquare) return;

    clearCheckAlertVisual();
    var sqEl = document.querySelector('.square-55d63[data-square="' + kingSquare + '"]');
    if (!sqEl) return;
    sqEl.classList.add('king-check-alert');
    var kingPieceEl = sqEl.querySelector('.piece-417db, [data-piece]');
    if (kingPieceEl) kingPieceEl.classList.add('king-check-piece-alert');

    if (checkAlertTimeoutId) clearTimeout(checkAlertTimeoutId);
    checkAlertTimeoutId = setTimeout(function() {
      checkAlertTimeoutId = null;
      clearCheckAlertVisual();
    }, 300);
  }

  function scheduleLiveCheckAlert() {
    if (checkAlertStartDelayId) clearTimeout(checkAlertStartDelayId);
    checkAlertStartDelayId = setTimeout(function() {
      checkAlertStartDelayId = null;
      requestAnimationFrame(triggerCheckAlert);
    }, CHECK_PULSE_DELAY_MS);
  }

  function syncTurnTimerFromGame() {
    stopTurnTimer();
    if (!window._localGame) return;
    if (gameFinished) return;

    var checkmateNow =
      (typeof window._localGame.isCheckmate === 'function' && window._localGame.isCheckmate()) ||
      (typeof window._localGame.in_checkmate === 'function' && window._localGame.in_checkmate());
    if (checkmateNow) {
      var sideToMove = typeof window._localGame.turn === 'function' ? window._localGame.turn() : 'w';
      var winner = sideToMove === 'w' ? 'Black' : 'White';
      scheduleFinishGame(winner, 'by checkmate', 360);
      return;
    }

    var stalemateNow =
      (typeof window._localGame.isStalemate === 'function' && window._localGame.isStalemate()) ||
      (typeof window._localGame.in_stalemate === 'function' && window._localGame.in_stalemate());
    if (stalemateNow) {
      if (window._localGame) {
        requestAnimationFrame(function() {
          applyGameDrawDecorForBoard(window._localGame, '#board');
        });
      }
      scheduleFinishGame('Draw', 'by stalemate', 360);
      return;
    }

    var insufficientNow =
      (typeof window._localGame.isInsufficientMaterial === 'function' && window._localGame.isInsufficientMaterial()) ||
      (typeof window._localGame.insufficient_material === 'function' && window._localGame.insufficient_material());
    if (insufficientNow) {
      if (window._localGame) {
        requestAnimationFrame(function() {
          applyGameDrawDecorForBoard(window._localGame, '#board');
        });
      }
      scheduleFinishGame('Draw', 'insufficient material', 360);
      return;
    }

    var activeTurn = typeof window._localGame.turn === 'function' ? window._localGame.turn() : 'w';
    if (activeTurn === 'w') turnStartWhiteMs = whiteTimeMs;
    else turnStartBlackMs = blackTimeMs;
    renderTurnTimers(activeTurn);
    scheduleLiveCheckAlert();

    if (!isTimedGame) return;
    if (isGameOverNow()) return;

    var lastTickAt = Date.now();
    timerTickId = setInterval(function() {
      if (isGameOverNow()) {
        stopTurnTimer();
        return;
      }

      var now = Date.now();
      var deltaMs = Math.max(0, now - lastTickAt);
      lastTickAt = now;

      if (activeTurn === 'w') {
        whiteTimeMs = Math.max(0, whiteTimeMs - deltaMs);
      } else {
        blackTimeMs = Math.max(0, blackTimeMs - deltaMs);
      }

      renderTurnTimers(activeTurn);
      if (whiteTimeMs === 0 || blackTimeMs === 0) {
        var timeoutWinner = whiteTimeMs === 0 ? 'Black' : 'White';
        finishGame(timeoutWinner, 'on time');
      }
    }, 100);
  }

  // inject chessboard CSS once
  if (!document.querySelector('link[data-chessboard-css]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'chessboard/css/chessboard-1.0.0.min.css';
    link.setAttribute('data-chessboard-css', '1');
    document.head.appendChild(link);
  }

  function loadScript(src, isModule) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      if (isModule) s.type = 'module';
      s.src = src;
      s.onload = () => resolve();
      s.onerror = (e) => reject(e);
      document.body.appendChild(s);
    });
  }

  // Load jQuery -> chessboard plugin -> chess engine (as module) -> init board
  loadScript('https://code.jquery.com/jquery-3.6.0.min.js')
    .then(() => loadScript('chessboard/js/chessboard.js'))
    .then(() => {
      // load chess.js as a module and expose Chess globally
      const m = document.createElement('script');
      m.type = 'module';
      m.textContent = "import { Chess } from './chessboard/js/chess.js'; window.Chess = Chess;";
      document.body.appendChild(m);
      return new Promise((res) => setTimeout(res, 150));
    })
    .then(() => {
      // piece name mapping
      const pieceMap = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };

      // Initialize chess game engine
      if (window.Chess) {
        window._localGame = new Chess();
      }

      let isDragging = false;

      function syncBoardOverlaySize() {
        var hostEl = document.querySelector('.board-overlay-host');
        var boardSurfaceEl = document.querySelector('#board .board-b72b1');
        if (!hostEl || !boardSurfaceEl) return;
        var rect = boardSurfaceEl.getBoundingClientRect();
        hostEl.style.width = Math.round(rect.width) + 'px';
        hostEl.style.height = Math.round(rect.height) + 'px';
      }

      function parseUciMove(uci) {
        var text = String(uci || '').toLowerCase();
        if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(text)) return null;
        return {
          from: text.slice(0, 2),
          to: text.slice(2, 4),
          promotion: text.length > 4 ? text[4] : 'q'
        };
      }

      var promotionMenuEl = null;
      var pendingPromotion = null;
      var PROMOTION_CHOICES = ['q', 'n', 'r', 'b'];

      function pieceNameFromCode(code) {
        var c = String(code || '').toLowerCase();
        if (c === 'q') return 'queen';
        if (c === 'r') return 'rook';
        if (c === 'b') return 'bishop';
        if (c === 'n') return 'knight';
        return 'queen';
      }

      function closePromotionMenu() {
        if (promotionMenuEl && promotionMenuEl.parentNode) {
          promotionMenuEl.parentNode.removeChild(promotionMenuEl);
        }
        promotionMenuEl = null;
        pendingPromotion = null;
      }
      closePromotionMenuFn = closePromotionMenu;

      function squareToBoardCoords(squareId) {
        if (!squareId || squareId.length < 2) return null;
        var file = squareId.charCodeAt(0) - 97; // a=0 ... h=7
        var rank = Number(squareId[1]); // 1..8
        if (file < 0 || file > 7 || rank < 1 || rank > 8) return null;
        var row, col;
        if (selectedSide === 'black') {
          row = rank - 1;
          col = 7 - file;
        } else {
          row = 8 - rank;
          col = file;
        }
        return { row: row, col: col };
      }

      function requiresPromotion(fromSquare, toSquare) {
        if (!window._localGame || typeof window._localGame.get !== 'function') return false;
        var p = window._localGame.get(fromSquare);
        if (!p || p.type !== 'p') return false;
        return toSquare && (toSquare[1] === '8' || toSquare[1] === '1');
      }

      function getLegalMoveForTarget(fromSquare, toSquare) {
        if (!window._localGame || typeof window._localGame.moves !== 'function') return null;
        var legal = window._localGame.moves({ square: fromSquare, verbose: true }) || [];
        for (var i = 0; i < legal.length; i++) {
          if (legal[i] && legal[i].to === toSquare) return legal[i];
        }
        return null;
      }

      function openPromotionMenu(fromSquare, toSquare, moverColor, onPick, onCancel) {
        closePromotionMenu();
        var hostEl = document.querySelector('.board-overlay-host');
        var boardSurfaceEl = document.querySelector('#board .board-b72b1');
        if (!hostEl || !boardSurfaceEl) return false;
        var size = boardSurfaceEl.clientWidth || 570;
        var hostHeight = hostEl.clientHeight || size;
        var cell = size / 8;
        var coords = squareToBoardCoords(toSquare);
        if (!coords) return false;

        var panelHeight = Math.round(cell * 4.5);
        var topBase = coords.row <= 3 ? 0 : (hostHeight - panelHeight);
        var top = Math.max(0, Math.min(hostHeight - panelHeight, topBase));
        var left = Math.max(0, Math.min(size - cell, coords.col * cell));
        var colorName = moverColor === 'b' ? 'black' : 'white';

        var menu = document.createElement('div');
        menu.className = 'promotion-picker';
        menu.style.left = Math.round(left) + 'px';
        menu.style.top = Math.round(top) + 'px';
        menu.style.width = Math.round(cell) + 'px';
        menu.style.height = panelHeight + 'px';

        var cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'promotion-cancel-btn';
        cancelBtn.style.height = Math.round(cell * 0.5) + 'px';
                cancelBtn.textContent = 'X';
        cancelBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          closePromotionMenu();
          if (typeof onCancel === 'function') onCancel();
        });

        if (moverColor === 'b') {
          menu.appendChild(cancelBtn);
        }

        PROMOTION_CHOICES.forEach(function(code) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'promotion-piece-btn ' + (colorName === 'white' ? 'promotion-piece-btn-white' : 'promotion-piece-btn-black');
          btn.style.height = Math.round(cell) + 'px';
          btn.dataset.promotion = code;
          var img = document.createElement('img');
          img.className = 'promotion-piece-img';
          img.src = 'chessboard/img/' + colorName + '/' + pieceNameFromCode(code) + '.png';
          img.alt = code;
          btn.appendChild(img);
          btn.addEventListener('click', function(evt) {
            evt.preventDefault();
            evt.stopPropagation();
            closePromotionMenu();
            if (typeof onPick === 'function') onPick(code);
          });
          menu.appendChild(btn);
        });
        if (moverColor !== 'b') {
          menu.appendChild(cancelBtn);
        }

        hostEl.appendChild(menu);
        promotionMenuEl = menu;
        pendingPromotion = { from: fromSquare, to: toSquare, color: moverColor };
        return true;
      }

      function finalizePlayerMove(fromSquare, toSquare, promotionChoice, animateBoard) {
        if (gameFinished) return false;
        if (!window.Chess) return false;
        if (!window._localGame) window._localGame = new Chess();
        if (isBotGame) {
          if (!canPlayerControl(window._localGame)) return false;
        }
        var move = window._localGame.move({
          from: fromSquare,
          to: toSquare,
          promotion: promotionChoice || 'q'
        });
        if (move === null) return false;
        playMoveSound(move, window._localGame);
        handleCapturedPiece(move);
        recordMove(move, getCurrentMoveSpentMs(move.color));
        board.position(window._localGame.fen(), animateBoard !== false);
        clearUserSelection();
        clearLegalMoves();
        setMoveHighlight(fromSquare, toSquare);
        clearHover();
        clearDragSource();
        isDragging = false;
        clearPieceLifted();
        syncTurnTimerFromGame();
        requestBotMoveIfNeeded();
        return true;
      }

      function applyBotMoveObject(moveObj) {
        if (gameFinished) return false;
        closePromotionMenu();
        if (!moveObj || !window._localGame) return false;
        var move = window._localGame.move({
          from: moveObj.from,
          to: moveObj.to,
          promotion: moveObj.promotion || 'q'
        });
        if (!move) return false;
        playMoveSound(move, window._localGame);
        handleCapturedPiece(move);
        recordMove(move, getCurrentMoveSpentMs(move.color));
        board.position(window._localGame.fen(), true);
        clearUserSelection();
        clearLegalMoves();
        setMoveHighlight(move.from, move.to);
        clearHover();
        clearDragSource();
        clearPieceLifted();
        return true;
      }

      function applyRandomBotMove() {
        if (gameFinished) return false;
        if (!window._localGame || typeof window._localGame.moves !== 'function') return false;
        var legal = window._localGame.moves({ verbose: true }) || [];
        if (!legal.length) return false;
        var idx = Math.floor(Math.random() * legal.length);
        var pick = legal[idx];
        return applyBotMoveObject({
          from: pick.from,
          to: pick.to,
          promotion: pick.promotion || 'q'
        });
      }

      function applyRetryBestMove() {
        if (gameFinished) return false;
        if (!window._localGame || typeof window._localGame.moves !== 'function') return false;
        var legal = window._localGame.moves({ verbose: true }) || [];
        if (!legal.length) return false;

        function scorePiece(type) {
          if (type === 'q') return 9;
          if (type === 'r') return 5;
          if (type === 'b' || type === 'n') return 3;
          if (type === 'p') return 1;
          return 0;
        }

        var best = legal[0];
        var bestScore = -999999;
        for (var i = 0; i < legal.length; i++) {
          var mv = legal[i];
          var score = 0;
          if (mv.captured) score += 100 + scorePiece(String(mv.captured).toLowerCase()) * 10;
          if (mv.promotion) score += 90;
          if (mv.san && mv.san.indexOf('#') !== -1) score += 10000;
          else if (mv.san && mv.san.indexOf('+') !== -1) score += 40;
          if ((mv.flags || '').indexOf('k') !== -1 || (mv.flags || '').indexOf('q') !== -1) score += 25;
          if (score > bestScore) {
            bestScore = score;
            best = mv;
          }
        }
        return applyBotMoveObject({
          from: best.from,
          to: best.to,
          promotion: best.promotion || 'q'
        });
      }

      function requestBotMoveIfNeeded() {
        if (!botController || !window._localGame || gameFinished) return;
        botController.maybePlay({
          game: window._localGame,
          isGameOver: function() { return isGameOverNow(); },
          applyParsedMove: function(parsed) { return applyBotMoveObject(parsed); },
          applyRandomMove: function() { return applyRandomBotMove(); },
          retryBestMove: function() { return applyRetryBestMove(); },
          afterMove: function() { syncTurnTimerFromGame(); }
        });
      }

      board = Chessboard('board', {
        draggable: true,
        position: 'start',
        orientation: selectedSide,
        onDragStart: function(source, piece, position, orientation) {
          if (gameFinished) return false;
          if (pendingPromotion) return false;
          if (isBotGame) {
            var pieceColor = piece && piece[0] ? String(piece[0]).toLowerCase() : '';
            if (!canPlayerControl(window._localGame, pieceColor)) return false;
          }
          document.body.classList.add('play-dragging');
          isDragging = true;
          clearDragSource();
          clearHover();
          clearPieceLifted();
          // Show legal moves when dragging starts
          selectedSquare = source;
          showLegalMoves(source);
          requestAnimationFrame(function() {
            var draggedPiece = document.querySelector('body > .piece-417db');
            if (draggedPiece) draggedPiece.classList.add('piece-lifted');
          });
        },
        onDragMove: function(newLocation, oldLocation, source, piece, position, orientation) {
          // While dragging, show hover border on any target square (empty or occupied).
          clearHover();
          const sqEl = document.querySelector('.square-55d63[data-square="' + newLocation + '"]');
          if (sqEl) sqEl.classList.add('hover-piece');
        },
        onDragEnd: function(source, piece, position, orientation) {
          document.body.classList.remove('play-dragging');
          isDragging = false;
          clearDragSource();
          clearHover();
          clearLegalMoves();
          selectedSquare = null;
        },
        pieceTheme: function(piece) {
          if (!piece) return '';
          const color = piece[0] === 'w' ? 'white' : 'black';
          const name = pieceMap[piece[1]] || piece[1].toLowerCase();
          return `chessboard/img/${color}/${name}.png`;
        },
        onDrop: function(source, target, piece, newPos, oldPos, orientation) {
          if (gameFinished) return 'snapback';
          if (pendingPromotion) return 'snapback';
          // initialize engine if available
          if (!window.Chess) return;
          if (!window._localGame) window._localGame = new Chess();
          if (isBotGame) {
            var pieceColor = piece && piece[0] ? String(piece[0]).toLowerCase() : '';
            if (!canPlayerControl(window._localGame, pieceColor)) return 'snapback';
          }

          var legalMove = getLegalMoveForTarget(source, target);
          if (!legalMove) {
            playGameSound('illegal');
            return 'snapback';
          }

          var movingPiece = (typeof window._localGame.get === 'function') ? window._localGame.get(source) : null;
          var moverColor = movingPiece && movingPiece.color ? movingPiece.color : (piece && piece[0] ? String(piece[0]).toLowerCase() : 'w');
          if (requiresPromotion(source, target) && legalMove.promotion) {
            openPromotionMenu(source, target, moverColor, function(chosenPromotion) {
              finalizePlayerMove(source, target, chosenPromotion, false);
            }, function() {
              clearUserSelection();
              clearLegalMoves();
            });
            return 'snapback';
          }
          if (!finalizePlayerMove(source, target, 'q', false)) {
            playGameSound('illegal');
            return 'snapback';
          }
        },
        onSnapEnd: function() {
          if (window._localGame) board.position(window._localGame.fen(), false);
          clearPieceLifted();
          syncBoardOverlaySize();
        }
      });
      syncBoardOverlaySize();
      window.addEventListener('resize', syncBoardOverlaySize);

      // delegated click/mousedown handler to mark a square as selected
      const boardEl = document.getElementById('board');
      var selectedSquare = null;
      
      function clearUserSelection() {
        document.querySelectorAll('.square-55d63.selected').forEach(s => s.classList.remove('selected'));
        clearLegalMoves();
        selectedSquare = null;
      }
      
      function clearLegalMoves() {
        document.querySelectorAll('.legal-move-dot').forEach(function(dot) { dot.remove(); });
        document.querySelectorAll('.legal-move-circle').forEach(function(circle) { circle.remove(); });
      }
      
      function showLegalMoves(fromSquare) {
        clearLegalMoves();
        if (!window.Chess || !window._localGame) return;
        if (isBotGame) {
          if (!canPlayerControl(window._localGame)) return;
          var pieceObj = (typeof window._localGame.get === 'function') ? window._localGame.get(fromSquare) : null;
          var pieceColor = pieceObj && pieceObj.color ? pieceObj.color : null;
          if (!canPlayerControl(window._localGame, pieceColor)) return;
        }
        var moves = window._localGame.moves({ square: fromSquare, verbose: true });

        function getIndicatorColor(squareId) {
          // Determine light/dark square from coordinates to avoid class/style edge-cases (e.g. promotion rank).
          if (!squareId || squareId.length < 2) return 'rgba(0, 0, 0, 0.14)';
          var file = squareId.charCodeAt(0) - 96; // a=1 ... h=8
          var rank = Number(squareId[1]);
          var isLightSquare = ((file + rank) % 2) === 1; // a1 is dark in this board theme
          return isLightSquare ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.22)';
        }

        function getPromotionRankIndicatorColor(moveObj) {
          var toSq = moveObj && moveObj.to;
          if (!toSq) return null;
          var lightOnLastRanks = {
            a8: true, c8: true, e8: true, g8: true,
            b1: true, d1: true, f1: true, h1: true
          };
          var darkOnLastRanks = {
            b8: true, d8: true, f8: true, h8: true,
            a1: true, c1: true, e1: true, g1: true
          };
          if (lightOnLastRanks[toSq]) return 'rgba(144, 144, 144, 0.1)';
          if (darkOnLastRanks[toSq]) return 'rgba(92, 92, 92, 0.1)';
          return null;
        }

        moves.forEach(function(move) {
          var sqEl = document.querySelector('.square-55d63[data-square="' + move.to + '"]');
          if (!sqEl) return;
          var indicatorColor = getIndicatorColor(move.to);
          var isPawnPromotionRank = move.piece === 'p' && (move.to[1] === '8' || move.to[1] === '1');
          if (isPawnPromotionRank) {
            var manualColor = getPromotionRankIndicatorColor(move);
            if (manualColor) indicatorColor = manualColor;
          }
          
          // Check if this is a capture move (target square has an enemy piece)
          var isCapture =
            move.flags &&
            (move.flags.indexOf('c') !== -1 || move.flags.indexOf('e') !== -1);
          
          if (isCapture) {
            // Show circle for capture moves
            var circle = document.createElement('div');
            circle.className = 'legal-move-circle';
            circle.style.borderColor = indicatorColor;
            sqEl.appendChild(circle);
          } else {
            // Show dot for regular moves
            var dot = document.createElement('div');
            dot.className = 'legal-move-dot';
            dot.style.backgroundColor = indicatorColor;
            sqEl.appendChild(dot);
          }
        });
      }
      
      function executeMove(fromSquare, toSquare) {
        if (gameFinished) return false;
        if (pendingPromotion) return false;
        if (!window.Chess) return;
        if (!window._localGame) window._localGame = new Chess();
        if (isBotGame) {
          if (!canPlayerControl(window._localGame)) return false;
        }
        if (requiresPromotion(fromSquare, toSquare)) {
          var pieceObj = (typeof window._localGame.get === 'function') ? window._localGame.get(fromSquare) : null;
          var moverColor = pieceObj && pieceObj.color ? pieceObj.color : 'w';
          clearUserSelection();
          clearLegalMoves();
          openPromotionMenu(fromSquare, toSquare, moverColor, function(chosenPromotion) {
            finalizePlayerMove(fromSquare, toSquare, chosenPromotion, true);
          }, function() {
            clearUserSelection();
            clearLegalMoves();
          });
          return true;
        }
        return finalizePlayerMove(fromSquare, toSquare, 'q', true);
      }
      function clearMoveHighlights() {
        document.querySelectorAll('.square-55d63.move-highlight').forEach(s => s.classList.remove('move-highlight'));
      }
      function setMoveHighlight(src, tgt) {
        clearMoveHighlights();
        const srcEl = document.querySelector('.square-55d63[data-square="' + src + '"]');
        const tgtEl = document.querySelector('.square-55d63[data-square="' + tgt + '"]');
        if (srcEl) srcEl.classList.add('move-highlight');
        if (tgtEl) tgtEl.classList.add('move-highlight');
      }
      function clearHover() {
        document.querySelectorAll('.square-55d63.hover-piece').forEach(s => s.classList.remove('hover-piece'));
      }
      function clearDragSource() {
        document.querySelectorAll('.square-55d63.drag-source').forEach(s => s.classList.remove('drag-source'));
      }
      function setDragSource(src) {
        clearDragSource();
        const srcEl = document.querySelector('.square-55d63[data-square="' + src + '"]');
        if (srcEl) srcEl.classList.add('drag-source');
      }
      function setHoverSquare(square) {
        clearHover();
        const sqEl = document.querySelector('.square-55d63[data-square="' + square + '"]');
        if (!sqEl) return;
        const hasPiece = sqEl.querySelector('[data-piece]');
        if (!hasPiece) return;
        sqEl.classList.add('hover-piece');
      }
      function clearPieceLifted() {
        document.querySelectorAll('.piece-417db.piece-lifted').forEach(function(p) {
          p.classList.remove('piece-lifted');
        });
      }

      // Start drag only when cursor moves (not on click); click = select only.
      var MOVE_THRESHOLD_PX = 5;
      var moveState = null;
      var allowImmediateDrag = false;

      function clearHolding() {
        document.querySelectorAll('.square-55d63.holding').forEach(function(s) { s.classList.remove('holding'); });
      }

      function cancelMoveTracking(runClick) {
        if (!moveState) return;
        var wasSelectedBeforePress = !!moveState.wasSelectedBeforePress;
        window.removeEventListener('mousemove', moveState.onMove);
        window.removeEventListener('mouseup', moveState.onUp);
        var sq = moveState.squareEl;
        moveState = null;
        sq.classList.remove('holding');
        if (runClick && sq) {
          var squareId = sq.getAttribute('data-square');
          var hasPiece = !!sq.querySelector('[data-piece]');
          if (wasSelectedBeforePress && hasPiece && selectedSquare === squareId && sq.classList.contains('selected')) {
            clearUserSelection();
            clearHover();
            return;
          }
          clearUserSelection();
          clearHover();
          sq.classList.add('selected');
          selectedSquare = squareId;
          showLegalMoves(squareId);
        }
      }

      boardEl.addEventListener('mousedown', (e) => {
        if (gameFinished) return;
        if (pendingPromotion) return;
        if (isBotGame) {
          if (!canPlayerControl(window._localGame)) {
            clearUserSelection();
            clearHover();
            return;
          }
        }
        if (allowImmediateDrag) {
          allowImmediateDrag = false;
          return;
        }
        var sq = e.target.closest('.square-55d63');
        if (!sq) return;
        var squareId = sq.getAttribute('data-square');
        var hasPiece = !!sq.querySelector('[data-piece]');
        
        // If clicking on a legal move square (has a dot or circle), execute the move
        if (selectedSquare && (sq.querySelector('.legal-move-dot') || sq.querySelector('.legal-move-circle'))) {
          if (executeMove(selectedSquare, squareId)) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
        }
        
        if (!hasPiece) {
          clearUserSelection();
          clearHover();
          return;
        }
        if (isBotGame && window._localGame && typeof window._localGame.get === 'function') {
          var pieceObj = window._localGame.get(squareId);
          var pieceColor = pieceObj && pieceObj.color ? pieceObj.color : null;
          if (!canPlayerControl(window._localGame, pieceColor)) {
            clearUserSelection();
            clearHover();
            return;
          }
        }

        var wasSelectedBeforePress = selectedSquare === squareId && sq.classList.contains('selected');
        clearHover();
        if (wasSelectedBeforePress) {
          // Keep current legal-move markers visible while holding second click.
          sq.classList.add('holding');
        } else {
          clearUserSelection();
          sq.classList.add('selected');
          sq.classList.add('holding');
          selectedSquare = squareId;
          showLegalMoves(squareId);
        }

        e.preventDefault();
        e.stopPropagation();

        var startX = e.pageX;
        var startY = e.pageY;

        var state = {
          squareEl: sq,
          wasSelectedBeforePress: wasSelectedBeforePress,
          onMove: function(moveEvt) {
            if (!moveState || moveState.squareEl !== sq) return;
            var dx = moveEvt.pageX - startX;
            var dy = moveEvt.pageY - startY;
            if (dx * dx + dy * dy < MOVE_THRESHOLD_PX * MOVE_THRESHOLD_PX) return;
            window.removeEventListener('mousemove', state.onMove);
            window.removeEventListener('mouseup', state.onUp);
            sq.classList.remove('holding');
            moveState = null;
            allowImmediateDrag = true;
            var dragEvt = new MouseEvent('mousedown', {
              bubbles: true,
              cancelable: true,
              view: window,
              clientX: moveEvt.clientX,
              clientY: moveEvt.clientY,
              button: 0,
              buttons: 1
            });
            sq.dispatchEvent(dragEvt);
          },
          onUp: function() {
            cancelMoveTracking(true);
          }
        };

        moveState = state;
        window.addEventListener('mousemove', state.onMove);
        window.addEventListener('mouseup', state.onUp);
      }, true);

      // hover: when dragging, highlight square under piece; when not dragging, only squares with a piece
      boardEl.addEventListener('mouseover', (e) => {
        if (pendingPromotion) return;
        const sq = e.target.closest('.square-55d63');
        if (!sq) return;
        clearHover();
        const hasPiece = sq.querySelector('[data-piece]');
        if (!hasPiece) return;
        sq.classList.add('hover-piece');
      });

      boardEl.addEventListener('mouseleave', () => {
        clearHover();
      });

      syncTurnTimerFromGame();
      requestBotMoveIfNeeded();
    })
    .catch((err) => {
      disposeBotEngine();
      console.error('Failed to load play-friend resources', err);
    });
}
