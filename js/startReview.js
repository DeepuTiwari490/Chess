function loadStartReview() {
  var gameData = window._lastFinishedGame || null;
  var reviewData = window._lastReviewAnalysis || null;
  var boardOrientation = gameData && gameData.side === 'black' ? 'black' : 'white';
  var topTimerColor = boardOrientation === 'black' ? 'w' : 'b';
  var bottomTimerColor = topTimerColor === 'w' ? 'b' : 'w';
  var content = document.querySelector('.content');
  if (!content) return;

  content.innerHTML = `
    <div class="game-screen-layout start-review-layout">
      <div class="center-board">
        <div class="board-timer-layout">
          <div class="board-timer-row review-timer-row" id="sr-timer-row-top">
            <div class="capture-strip" id="sr-captured-top"></div>
            <div class="game-timer-box game-timer-black board-timer-box" id="sr-timer-top">--:--</div>
          </div>
          <div class="start-review-board-wrap">
            <div class="sr-eval-wrap">
              <div class="sr-eval-bar" id="sr-eval-bar">
                <div class="sr-eval-white" id="sr-eval-white"></div>
              </div>
            </div>
            <div class="start-review-board-host" id="start-review-board-host">
              <div id="start-review-board" style="width: 570px; margin: 0;"></div>
              <svg class="sr-best-arrow-svg" id="sr-best-arrow-svg" viewBox="0 0 570 570" preserveAspectRatio="none"></svg>
            </div>
          </div>
          <div class="board-timer-row board-timer-row-bottom review-timer-row" id="sr-timer-row-bottom">
            <div class="capture-strip" id="sr-captured-bottom"></div>
            <div class="game-timer-box game-timer-white board-timer-box" id="sr-timer-bottom">--:--</div>
          </div>
        </div>
      </div>

      <div class="right-panel game-meta-panel">
        <div class="move-panel-shell">
          <div class="start-review-head">
            <button class="start-review-back-btn" id="sr-back-btn" type="button">
              <img src="button/back-arrow.svg" alt="Back" class="start-review-back-icon">
            </button>
            <div class="start-review-title">Game Review</div>
            <div class="start-review-head-spacer"></div>
          </div>
          <div class="move-panel-box start-review-panel-box">
            <div class="move-list-body start-review-list" id="sr-move-list-body"></div>
            <div class="review-controls" id="sr-review-controls">
              <button class="review-ctrl-btn" id="sr-first-btn" type="button"><img class="review-ctrl-icon" src="button/first-move.svg" alt="First"></button>
              <button class="review-ctrl-btn" id="sr-prev-btn" type="button"><img class="review-ctrl-icon" src="button/previous-move.svg" alt="Previous"></button>
              <button class="review-ctrl-btn" id="sr-play-btn" type="button"><img class="review-ctrl-icon" id="sr-play-icon" src="button/play.svg" alt="Play"></button>
              <button class="review-ctrl-btn" id="sr-next-btn" type="button"><img class="review-ctrl-icon" src="button/next-move.svg" alt="Next"></button>
              <button class="review-ctrl-btn" id="sr-last-btn" type="button"><img class="review-ctrl-icon" src="button/last-move.svg" alt="Last"></button>
            </div>
            <div class="start-review-actions" id="sr-actions">
              <button class="game-result-small-btn" id="sr-new-game-btn" type="button">New 1:00</button>
              <button class="game-result-small-btn" id="sr-rematch-btn" type="button">Rematch</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  if (!gameData || !Array.isArray(gameData.moves) || !gameData.moves.length) {
    var body = document.getElementById('sr-move-list-body');
    if (body) body.innerHTML = '<div class="start-review-empty">No finished game found</div>';
    return;
  }

  var moves = gameData.moves;
  var details = Array.isArray(reviewData && reviewData.moveDetails) ? reviewData.moveDetails : [];
  var evalByPly = Array.isArray(reviewData && reviewData.evalByPly) ? reviewData.evalByPly : [0];
  var timeCfg = (gameData && gameData.time) || { type: 'none', min: 0, sec: 0 };
  var isTimedGame = !!timeCfg && timeCfg.type !== 'none';
  var initialMs = Math.max(0, ((Number(timeCfg.min) || 0) * 60 + (Number(timeCfg.sec) || 0)) * 1000);
  var board = null;
  var currentPly = 0;
  var playId = null;
  var playStepDelayId = null;
  var bestArrowEngine = null;
  var bestMoveByFen = {};
  var bestArrowReqId = 0;
  var srCheckPulseTimeoutId = null;
  var srCheckPulseStartDelayId = null;
  var CHECK_PULSE_DELAY_MS = 100;
  var piecePointMap = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  var pieceNameMap = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  var SOUND_SRC = {
    move_piece: 'sound/move_piece.mp3',
    capture: 'sound/capture.mp3',
    castle: 'sound/castle.mp3',
    check: 'sound/check.mp3',
    checkmate: 'sound/checkmate.mp3',
    promote: 'sound/promote.mp3',
    start_game: 'sound/start_game.mp3'
  };

  function preloadStartReviewSounds() {
    if (window.ChessSfx && typeof window.ChessSfx.init === 'function') {
      window.ChessSfx.init(SOUND_SRC);
    }
  }

  function playStartReviewSound(key) {
    if (window.ChessSfx && typeof window.ChessSfx.play === 'function') {
      if (window.ChessSfx.play(key)) return;
    }
    var src = SOUND_SRC[key];
    if (!src) return;
    try {
      var a = new Audio(src);
      a.preload = 'auto';
      a.currentTime = 0;
      a.play().catch(function() {});
    } catch (e) {}
  }

  function playStartReviewMoveSound(moveObj) {
    if (!moveObj) return;
    var san = String(moveObj.san || '');
    if (san.indexOf('#') !== -1) {
      playStartReviewSound('checkmate');
      return;
    }
    if (san.indexOf('+') !== -1) {
      playStartReviewSound('check');
      return;
    }
    if (moveObj.promotion) playStartReviewSound('promote');
    else if (san.indexOf('O-O') !== -1) playStartReviewSound('castle');
    else if (moveObj.captured || san.indexOf('x') !== -1) playStartReviewSound('capture');
    else playStartReviewSound('move_piece');
  }

  function pieceImgPath(colorCode, pieceCode) {
    var colorName = colorCode === 'w' ? 'white' : 'black';
    var name = pieceNameMap[pieceCode] || 'pawn';
    return 'chessboard/img/' + colorName + '/' + name + '.png';
  }

  function getCapturedPoints(list) {
    return list.reduce(function(sum, pieceCode) {
      return sum + (piecePointMap[pieceCode] || 0);
    }, 0);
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

  function getCapturedStateAtPly(ply) {
    var capturedByWhite = [];
    var capturedByBlack = [];
    var n = Math.max(0, Math.min(moves.length, Number(ply) || 0));
    for (var i = 0; i < n; i++) {
      var mv = moves[i];
      var cap = mv && mv.captured ? String(mv.captured).toLowerCase() : '';
      if (!cap) continue;
      if (mv.color === 'w') capturedByWhite.push(cap);
      else capturedByBlack.push(cap);
    }
    return { byWhite: capturedByWhite, byBlack: capturedByBlack };
  }

  function renderCapturedPiecesForPly(ply) {
    var topEl = document.getElementById('sr-captured-top');
    var bottomEl = document.getElementById('sr-captured-bottom');
    var state = getCapturedStateAtPly(ply);

    // Top strip: pieces captured by black (white pieces shown)
    renderCaptureStrip(topEl, state.byBlack, 'w');
    // Bottom strip: pieces captured by white (black pieces shown)
    renderCaptureStrip(bottomEl, state.byWhite, 'b');

    var whiteGain = getCapturedPoints(state.byWhite);
    var blackGain = getCapturedPoints(state.byBlack);
    var diff = whiteGain - blackGain;

    if (topEl) {
      topEl.classList.remove('has-lead');
      topEl.removeAttribute('data-lead');
    }
    if (bottomEl) {
      bottomEl.classList.remove('has-lead');
      bottomEl.removeAttribute('data-lead');
    }

    if (diff > 0 && bottomEl) {
      bottomEl.classList.add('has-lead');
      bottomEl.setAttribute('data-lead', '+' + diff);
    } else if (diff < 0 && topEl) {
      topEl.classList.add('has-lead');
      topEl.setAttribute('data-lead', '+' + Math.abs(diff));
    }
  }

  function shouldHighlight(detail, move) {
    if (!detail || !move) return false;
    var key = String(detail.classKey || '');
    return key === 'brilliant' ||
      key === 'great' ||
      key === 'best' ||
      key === 'inaccuracy' ||
      key === 'mistake' ||
      key === 'miss' ||
      key === 'blunder';
  }

  function getEvalAtPly(ply) {
    var idx = Math.max(0, Math.min(evalByPly.length - 1, Number(ply) || 0));
    var cp = Number(evalByPly[idx] || 0);
    if (!Number.isFinite(cp)) cp = 0;
    return cp;
  }

  function renderEvalBar(ply) {
    var whiteEl = document.getElementById('sr-eval-white');
    if (!whiteEl) return;
    var isFinal = Math.max(0, Number(ply) || 0) >= moves.length;
    if (isFinal && gameData && gameData.result && gameData.result.winner) {
      whiteEl.style.height = gameData.result.winner === 'White' ? '100%' : '0%';
      return;
    }
    var cp = getEvalAtPly(ply);
    if (cp >= 9000) {
      whiteEl.style.height = '100%';
      return;
    }
    if (cp <= -9000) {
      whiteEl.style.height = '0%';
      return;
    }
    var clamped = Math.max(-1200, Math.min(1200, cp));
    var whitePct = 50 + (clamped / 24);
    whitePct = Math.max(4, Math.min(96, whitePct));
    whiteEl.style.height = whitePct + '%';
  }

  function formatClockFromMs(totalMs, showTenths) {
    var safeMs = Math.max(0, Number(totalMs) || 0);
    var totalSecs = Math.floor(safeMs / 1000);
    var mins = Math.floor(totalSecs / 60);
    var secs = totalSecs % 60;
    if (showTenths) {
      var tenths = Math.floor((safeMs % 1000) / 100);
      return mins + ':' + String(secs).padStart(2, '0') + '.' + tenths;
    }
    return mins + ':' + String(secs).padStart(2, '0');
  }

  function getTimeControlLabel(timeCfgObj) {
    if (!timeCfgObj || timeCfgObj.type === 'none') return 'No timer';
    var totalSeconds = Math.max(0, (Number(timeCfgObj.min) || 0) * 60 + (Number(timeCfgObj.sec) || 0));
    var hrs = Math.floor(totalSeconds / 3600);
    var minsPart = Math.floor((totalSeconds % 3600) / 60);
    var secsPart = totalSeconds % 60;
    if (hrs > 0) return hrs + ':' + String(minsPart).padStart(2, '0') + ':' + String(secsPart).padStart(2, '0');
    return minsPart + ':' + String(secsPart).padStart(2, '0');
  }

  function getRemainingTimesAtPly(ply) {
    var n = Math.max(0, Math.min(moves.length, Number(ply) || 0));
    var whiteRemaining = initialMs;
    var blackRemaining = initialMs;
    for (var i = 0; i < n; i++) {
      var mv = moves[i];
      var spent = Math.max(0, Number(mv && mv.spentMs) || 0);
      if (mv && mv.color === 'w') whiteRemaining = Math.max(0, whiteRemaining - spent);
      else blackRemaining = Math.max(0, blackRemaining - spent);
    }
    return { white: whiteRemaining, black: blackRemaining };
  }

  function setTimerActiveVisual(activeTurn) {
    var top = document.getElementById('sr-timer-top');
    var bottom = document.getElementById('sr-timer-bottom');
    if (!top || !bottom) return;
    var topActive = activeTurn === topTimerColor;
    var bottomActive = activeTurn === bottomTimerColor;
    top.classList.toggle('game-timer-active', topActive);
    top.classList.toggle('game-timer-inactive', !topActive);
    bottom.classList.toggle('game-timer-active', bottomActive);
    bottom.classList.toggle('game-timer-inactive', !bottomActive);
  }

  function renderTimersForPly(ply) {
    var top = document.getElementById('sr-timer-top');
    var bottom = document.getElementById('sr-timer-bottom');
    if (!top || !bottom) return;

    if (!isTimedGame) {
      top.style.visibility = 'hidden';
      top.style.pointerEvents = 'none';
      bottom.style.visibility = 'hidden';
      bottom.style.pointerEvents = 'none';
      return;
    }

    top.style.visibility = '';
    top.style.pointerEvents = '';
    bottom.style.visibility = '';
    bottom.style.pointerEvents = '';
    top.classList.toggle('game-timer-black', topTimerColor !== 'w');
    top.classList.toggle('game-timer-white', topTimerColor === 'w');
    bottom.classList.toggle('game-timer-black', bottomTimerColor !== 'w');
    bottom.classList.toggle('game-timer-white', bottomTimerColor === 'w');

    var remain = getRemainingTimesAtPly(ply);
    var activeTurn = (Math.max(0, Number(ply) || 0) % 2 === 0) ? 'w' : 'b';
    var topMs = topTimerColor === 'w' ? remain.white : remain.black;
    var bottomMs = bottomTimerColor === 'w' ? remain.white : remain.black;
    var topTenths = activeTurn === topTimerColor && topMs <= 20000;
    var bottomTenths = activeTurn === bottomTimerColor && bottomMs <= 20000;

    top.textContent = formatClockFromMs(topMs, topTenths);
    bottom.textContent = formatClockFromMs(bottomMs, bottomTenths);
    var timerRunning = !!playId;
    top.classList.toggle('game-timer-danger', timerRunning && activeTurn === topTimerColor && topMs < 10000);
    bottom.classList.toggle('game-timer-danger', timerRunning && activeTurn === bottomTimerColor && bottomMs < 10000);
    setTimerActiveVisual(activeTurn);
  }

  function renderBoardAtPly(ply) {
    if (!board || !window.Chess) return;
    var n = Math.max(0, Math.min(moves.length, Number(ply) || 0));
    var temp = new Chess();
    for (var i = 0; i < n; i++) {
      var m = moves[i];
      temp.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
    }
    board.position(temp.fen(), true);

    document.querySelectorAll('.square-55d63.move-highlight').forEach(function(sq) {
      sq.classList.remove('move-highlight');
    });
    document.querySelectorAll('.sr-board-emoji').forEach(function(el) {
      el.remove();
    });
    if (n > 0) {
      var lm = moves[n - 1];
      var srcEl = document.querySelector('.square-55d63[data-square="' + lm.from + '"]');
      var tgtEl = document.querySelector('.square-55d63[data-square="' + lm.to + '"]');
      if (srcEl) srcEl.classList.add('move-highlight');
      if (tgtEl) tgtEl.classList.add('move-highlight');
      var moveDetail = details[n - 1] || null;
      if (tgtEl && moveDetail && moveDetail.icon) {
        var mark = document.createElement('span');
        mark.className = 'sr-board-emoji sr-board-emoji-' + (moveDetail.classKey || '');
        var targetSq = String(lm.to || '').toLowerCase();
        if (targetSq && targetSq.length === 2 && targetSq[1] === '8') {
          mark.classList.add('sr-board-emoji-top-rank');
        }
        if (targetSq && targetSq.length === 2 && targetSq[0] === 'h') {
          mark.classList.add('sr-board-emoji-h-file');
        }
        mark.textContent = moveDetail.icon;
        if (moveDetail.colorHex) {
          mark.style.background = moveDetail.colorHex;
        }
        tgtEl.appendChild(mark);
      }
    }
    clearStartReviewGameEndDecor();
    if (n === moves.length && gameData && gameData.result && gameData.result.winner) {
      applyStartReviewGameEndDecor(temp, gameData.result.winner, gameData.result.reason || '');
    }
    scheduleStartReviewCheckPulse(temp);
  }

  function findKingSquareOnTempGame(gameObj, colorCode) {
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

  function clearStartReviewGameEndDecor() {
    document.querySelectorAll('#start-review-board .square-55d63.game-end-win-square, #start-review-board .square-55d63.game-end-lose-square').forEach(function(el) {
      el.classList.remove('game-end-win-square', 'game-end-lose-square');
    });
    document.querySelectorAll('#start-review-board .square-55d63.board-end-emoji-host').forEach(function(el) {
      el.classList.remove('board-end-emoji-host');
    });
    document.querySelectorAll('#start-review-board .piece-417db.game-end-win-piece, #start-review-board [data-piece].game-end-win-piece, #start-review-board .piece-417db.game-end-lose-piece, #start-review-board [data-piece].game-end-lose-piece').forEach(function(el) {
      el.classList.remove('game-end-win-piece', 'game-end-lose-piece');
    });
    document.querySelectorAll('#start-review-board .board-end-emoji').forEach(function(el) {
      el.remove();
    });
  }

  function startReviewCrownSvgMarkup() {
    return '<svg width="220" height="160" viewBox="0 0 220 160" xmlns="http://www.w3.org/2000/svg"><path d="M20 60 L20 20 L60 60 L110 10 L150 60 L190 20 L190 60 L190 120 Q110 150 20 120 Z" fill="white"/></svg>';
  }

  function startReviewLoseBadge(reasonText, loserColorCode) {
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

  function addStartReviewEndBadge(square, payload, className) {
    if (!square || !payload) return;
    var sqEl = document.querySelector('#start-review-board .square-55d63[data-square="' + square + '"]');
    if (!sqEl) return;
    sqEl.classList.add('board-end-emoji-host');
    var badge = document.createElement('span');
    badge.className = 'board-end-emoji ' + (className || '');
    if (square.length === 2) {
      var topRank = boardOrientation === 'black' ? '1' : '8';
      var rightFile = boardOrientation === 'black' ? 'a' : 'h';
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
    }
    sqEl.appendChild(badge);
  }

  function applyStartReviewGameEndDecor(gameObj, winnerText, reasonText) {
    if (!gameObj) return;
    var winnerCode = String(winnerText || '').toLowerCase() === 'black' ? 'b' : 'w';
    var loserCode = winnerCode === 'w' ? 'b' : 'w';
    var winnerKingSq = findKingSquareOnTempGame(gameObj, winnerCode);
    var loserKingSq = findKingSquareOnTempGame(gameObj, loserCode);

    if (winnerKingSq) {
      var wSq = document.querySelector('#start-review-board .square-55d63[data-square="' + winnerKingSq + '"]');
      if (wSq) {
        wSq.classList.add('game-end-win-square');
        var wPiece = wSq.querySelector('.piece-417db, [data-piece]');
        if (wPiece) wPiece.classList.add('game-end-win-piece');
      }
      addStartReviewEndBadge(winnerKingSq, { kind: 'svg', markup: startReviewCrownSvgMarkup() }, 'board-end-emoji-win');
    }

    if (loserKingSq) {
      var lSq = document.querySelector('#start-review-board .square-55d63[data-square="' + loserKingSq + '"]');
      if (lSq) {
        lSq.classList.add('game-end-lose-square');
        var lPiece = lSq.querySelector('.piece-417db, [data-piece]');
        if (lPiece) lPiece.classList.add('game-end-lose-piece');
      }
      addStartReviewEndBadge(loserKingSq, startReviewLoseBadge(reasonText, loserCode), 'board-end-emoji-lose');
    }
  }

  function clearStartReviewCheckPulse() {
    if (srCheckPulseStartDelayId) {
      clearTimeout(srCheckPulseStartDelayId);
      srCheckPulseStartDelayId = null;
    }
    document.querySelectorAll('#start-review-board .square-55d63.king-check-alert').forEach(function(el) {
      el.classList.remove('king-check-alert');
    });
    document.querySelectorAll('#start-review-board .piece-417db.king-check-piece-alert, #start-review-board [data-piece].king-check-piece-alert').forEach(function(el) {
      el.classList.remove('king-check-piece-alert');
    });
  }

  function triggerStartReviewCheckPulse(gameObj) {
    if (!gameObj) return;
    var inCheck =
      (typeof gameObj.isCheck === 'function' && gameObj.isCheck()) ||
      (typeof gameObj.in_check === 'function' && gameObj.in_check());
    clearStartReviewCheckPulse();
    if (!inCheck) return;
    var checkedColor = typeof gameObj.turn === 'function' ? gameObj.turn() : 'w';
    var kingSquare = findKingSquareOnTempGame(gameObj, checkedColor);
    if (!kingSquare) return;
    var sqEl = document.querySelector('#start-review-board .square-55d63[data-square="' + kingSquare + '"]');
    if (!sqEl) return;
    sqEl.classList.add('king-check-alert');
    var kingPieceEl = sqEl.querySelector('.piece-417db, [data-piece]');
    if (kingPieceEl) kingPieceEl.classList.add('king-check-piece-alert');
    if (srCheckPulseTimeoutId) clearTimeout(srCheckPulseTimeoutId);
    srCheckPulseTimeoutId = setTimeout(function() {
      srCheckPulseTimeoutId = null;
      clearStartReviewCheckPulse();
    }, 300);
  }

  function scheduleStartReviewCheckPulse(gameObj) {
    if (srCheckPulseStartDelayId) clearTimeout(srCheckPulseStartDelayId);
    srCheckPulseStartDelayId = setTimeout(function() {
      srCheckPulseStartDelayId = null;
      requestAnimationFrame(function() {
        triggerStartReviewCheckPulse(gameObj);
      });
    }, CHECK_PULSE_DELAY_MS);
  }

  function clearBestArrow() {
    var svg = document.getElementById('sr-best-arrow-svg');
    if (svg) svg.innerHTML = '';
  }

  function drawBestArrow(fromSq, toSq) {
    var svg = document.getElementById('sr-best-arrow-svg');
    var host = document.getElementById('start-review-board-host');
    if (!svg || !host) return;
    var fromEl = document.querySelector('.square-55d63[data-square="' + fromSq + '"]');
    var toEl = document.querySelector('.square-55d63[data-square="' + toSq + '"]');
    if (!fromEl || !toEl) {
      clearBestArrow();
      return;
    }

    var hostRect = host.getBoundingClientRect();
    var fromRect = fromEl.getBoundingClientRect();
    var toRect = toEl.getBoundingClientRect();
    var x1 = (fromRect.left - hostRect.left) + (fromRect.width / 2);
    var y1 = (fromRect.top - hostRect.top) + (fromRect.height / 2);
    var x2 = (toRect.left - hostRect.left) + (toRect.width / 2);
    var y2 = (toRect.top - hostRect.top) + (toRect.height / 2);

    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (!len || len < 8) {
      clearBestArrow();
      return;
    }

    var ux = dx / len;
    var uy = dy / len;
    var px = -uy;
    var py = ux;
    var sq = Math.max(8, Math.min(fromRect.width, toRect.width));

    // Proportions requested by user (relative to square size)
    var headLen = sq * 0.35;
    var shaftW = sq * 0.25;
    var headBaseW = sq * 0.5;
    var startInset = sq * 0.08;

    var sx = x1 + ux * startInset;
    var sy = y1 + uy * startInset;
    var bx = x2 - ux * headLen;
    var by = y2 - uy * headLen;

    var sLx = sx + px * (shaftW / 2);
    var sLy = sy + py * (shaftW / 2);
    var sRx = sx - px * (shaftW / 2);
    var sRy = sy - py * (shaftW / 2);
    var bLx = bx + px * (shaftW / 2);
    var bLy = by + py * (shaftW / 2);
    var bRx = bx - px * (shaftW / 2);
    var bRy = by - py * (shaftW / 2);
    var hLx = bx + px * (headBaseW / 2);
    var hLy = by + py * (headBaseW / 2);
    var hRx = bx - px * (headBaseW / 2);
    var hRy = by - py * (headBaseW / 2);

    var points = [
      sLx + ',' + sLy,
      bLx + ',' + bLy,
      hLx + ',' + hLy,
      x2 + ',' + y2,
      hRx + ',' + hRy,
      bRx + ',' + bRy,
      sRx + ',' + sRy
    ].join(' ');

    svg.innerHTML = '<polygon points="' + points + '" fill="#9ec74a" opacity="0.85"></polygon>';
  }

  function getFenAtPly(ply) {
    if (!window.Chess) return null;
    var n = Math.max(0, Math.min(moves.length, Number(ply) || 0));
    var temp = new Chess();
    for (var i = 0; i < n; i++) {
      var m = moves[i];
      temp.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
    }
    return temp.fen();
  }

  async function renderBestArrowForPly(ply) {
    if (!window.Chess || !bestArrowEngine) {
      clearBestArrow();
      return;
    }
    var fen = getFenAtPly(ply);
    if (!fen) {
      clearBestArrow();
      return;
    }
    var reqId = ++bestArrowReqId;
    try {
      var uci = bestMoveByFen[fen];
      if (!uci) {
        uci = await bestArrowEngine.getBestMove(fen, 12);
        bestMoveByFen[fen] = uci || '';
      }
      if (reqId !== bestArrowReqId) return;
      if (!uci || uci.length < 4) {
        clearBestArrow();
        return;
      }
      drawBestArrow(uci.slice(0, 2), uci.slice(2, 4));
    } catch (err) {
      clearBestArrow();
    }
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

  function createMoveCell(move, detail, isCurrent) {
    var cell = document.createElement('div');
    cell.className = 'start-review-cell';
    if (!move) return cell;
    cell.classList.add('start-review-cell-clickable');

    var highlight = shouldHighlight(detail, move);
    if (isCurrent) cell.classList.add('latest');

    if (highlight && detail && detail.icon) {
      var mark = document.createElement('span');
      mark.className = 'start-review-mark-icon';
      mark.textContent = detail.icon;
      if (detail.colorHex) mark.style.background = detail.colorHex;
      cell.appendChild(mark);
    }

    var main = document.createElement('div');
    main.className = 'start-review-main';
    var icon = document.createElement('img');
    icon.className = 'start-review-piece';
    icon.src = pieceImgPath(move.color, move.piece);
    icon.alt = move.piece;
    var txt = document.createElement('span');
    txt.className = 'start-review-text';
    txt.textContent = move.san || '';

    if (highlight && detail && detail.colorHex) {
      txt.style.color = detail.colorHex;
    }

    main.appendChild(icon);
    main.appendChild(txt);
    cell.appendChild(main);
    return cell;
  }

  function renderMoveList() {
    var list = document.getElementById('sr-move-list-body');
    if (!list) return;
    list.innerHTML = '';
    for (var i = 0; i < moves.length; i += 2) {
      var whiteMove = moves[i];
      var blackMove = moves[i + 1];
      var whiteDetail = details[i] || null;
      var blackDetail = details[i + 1] || null;
      var row = document.createElement('div');
      row.className = 'start-review-row' + (((i / 2) % 2 === 0) ? ' row-dark' : ' row-light');

      var num = document.createElement('div');
      num.className = 'move-num';
      num.textContent = (Math.floor(i / 2) + 1) + '.';
      row.appendChild(num);

      var whiteCell = createMoveCell(whiteMove, whiteDetail, currentPly === i + 1);
      whiteCell.dataset.ply = String(i + 1);
      var blackCell = createMoveCell(blackMove, blackDetail, currentPly === i + 2);
      blackCell.dataset.ply = String(i + 2);
      row.appendChild(whiteCell);
      row.appendChild(blackCell);

      var timeCol = document.createElement('div');
      timeCol.className = 'move-time-col';
      timeCol.appendChild(createTimeLine(whiteMove, true));
      timeCol.appendChild(createTimeLine(blackMove, false));
      row.appendChild(timeCol);

      list.appendChild(row);
    }

    if (gameData && gameData.result && gameData.result.winner) {
      var resultRow = document.createElement('div');
      resultRow.className = 'start-review-result-row';
      if (String(gameData.result.winner).toLowerCase() === 'draw') {
        resultRow.textContent = '♚½  ½-½  ♔½';
      } else {
        resultRow.textContent = gameData.result.winner === 'White' ? '1-0' : '0-1';
      }
      list.appendChild(resultRow);
    }

    var active = list.querySelector('.start-review-cell.latest');
    if (active && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ block: 'nearest' });
    }
  }

  function stopPlay() {
    if (playId) {
      clearInterval(playId);
      playId = null;
    }
    var top = document.getElementById('sr-timer-top');
    var bottom = document.getElementById('sr-timer-bottom');
    if (top) top.classList.remove('game-timer-danger');
    if (bottom) bottom.classList.remove('game-timer-danger');
    if (playStepDelayId) {
      clearTimeout(playStepDelayId);
      playStepDelayId = null;
    }
    var icon = document.getElementById('sr-play-icon');
    if (icon) icon.src = 'button/play.svg';
  }

  function updateButtons() {
    var atStart = currentPly <= 0;
    var atEnd = currentPly >= moves.length;
    var first = document.getElementById('sr-first-btn');
    var prev = document.getElementById('sr-prev-btn');
    var next = document.getElementById('sr-next-btn');
    var last = document.getElementById('sr-last-btn');
    var play = document.getElementById('sr-play-btn');
    if (first) first.disabled = atStart;
    if (prev) prev.disabled = atStart;
    if (next) next.disabled = atEnd;
    if (last) last.disabled = atEnd;
    if (play) play.disabled = moves.length === 0;
  }

  function setPly(nextPly) {
    var prevPly = currentPly;
    currentPly = Math.max(0, Math.min(moves.length, Number(nextPly) || 0));
    if (currentPly > prevPly) {
      playStartReviewMoveSound(moves[currentPly - 1]);
    }
    renderBoardAtPly(currentPly);
    renderCapturedPiecesForPly(currentPly);
    renderEvalBar(currentPly);
    renderTimersForPly(currentPly);
    renderMoveList();
    updateButtons();
    renderBestArrowForPly(currentPly);
  }

  function queuePly(nextPly) {
    if (playStepDelayId) clearTimeout(playStepDelayId);
    playStepDelayId = setTimeout(function() {
      playStepDelayId = null;
      setPly(nextPly);
    }, 85);
  }

  function wireEvents() {
    var backBtn = document.getElementById('sr-back-btn');
    var first = document.getElementById('sr-first-btn');
    var prev = document.getElementById('sr-prev-btn');
    var play = document.getElementById('sr-play-btn');
    var next = document.getElementById('sr-next-btn');
    var last = document.getElementById('sr-last-btn');
    var playIcon = document.getElementById('sr-play-icon');
    var moveList = document.getElementById('sr-move-list-body');
    var newBtn = document.getElementById('sr-new-game-btn');
    var rematchBtn = document.getElementById('sr-rematch-btn');

    if (backBtn) {
      backBtn.addEventListener('click', function() {
        stopPlay();
        if (typeof loadGameReview === 'function') loadGameReview();
      });
    }
    if (first) first.addEventListener('click', function() { stopPlay(); setPly(0); });
    if (last) last.addEventListener('click', function() { stopPlay(); setPly(moves.length); });
    if (prev) prev.addEventListener('click', function() { stopPlay(); queuePly(currentPly - 1); });
    if (next) next.addEventListener('click', function() { stopPlay(); queuePly(currentPly + 1); });
    if (play) {
      play.addEventListener('click', function() {
        if (playId) {
          stopPlay();
          return;
        }
        if (currentPly >= moves.length) setPly(0);
        if (playIcon) playIcon.src = 'button/pause.svg';
        playId = setInterval(function() {
          if (currentPly >= moves.length) {
            stopPlay();
            updateButtons();
            return;
          }
          queuePly(currentPly + 1);
        }, 700);
      });
    }
    if (newBtn) {
      newBtn.textContent = 'New ' + getTimeControlLabel(timeCfg);
      newBtn.addEventListener('click', function() {
        stopPlay();
        window._pendingGameConfig = {
          mode: gameData.mode || 'friend',
          time: gameData.time || { type: 'none', min: 0, sec: 0 },
          side: gameData.side || 'white',
          sideChoice: gameData.sideChoice || gameData.side || 'white',
          difficulty: gameData.difficulty || null
        };
        if (typeof loadPlayFriend === 'function') loadPlayFriend();
      });
    }
    if (rematchBtn) {
      rematchBtn.addEventListener('click', function() {
        stopPlay();
        window._pendingGameConfig = {
          mode: gameData.mode || 'friend',
          time: { type: 'bullet', min: 1, sec: 0 },
          side: gameData.side || 'white',
          sideChoice: gameData.sideChoice || gameData.side || 'white',
          difficulty: gameData.difficulty || null
        };
        if (typeof loadPlayWithTimeSelection === 'function') {
          loadPlayWithTimeSelection(gameData.mode || 'friend');
        } else if (typeof loadPlay === 'function') {
          loadPlay();
        }
      });
    }
    if (moveList) {
      moveList.addEventListener('click', function(evt) {
        var target = evt.target && evt.target.closest ? evt.target.closest('.start-review-cell[data-ply]') : null;
        if (!target) return;
        var ply = Number(target.getAttribute('data-ply'));
        if (!Number.isFinite(ply)) return;
        stopPlay();
        setPly(ply);
      });
    }
  }

  function ensureAssets() {
    if (typeof ensureReviewBoardAssets === 'function') return ensureReviewBoardAssets();
    return Promise.resolve();
  }

  function createStartReviewEngineWorker() {
    return new Promise(function(resolve, reject) {
      var worker;
      try {
        worker = new Worker('Stockfish/stockfish.js');
      } catch (err) {
        reject(err);
        return;
      }

      function readLine(ev) {
        if (typeof ev.data === 'string') return ev.data;
        if (ev && ev.data && typeof ev.data.data === 'string') return ev.data.data;
        return String(ev.data || '');
      }

      function waitToken(token, timeoutMs) {
        return new Promise(function(done, fail) {
          var timer = setTimeout(function() {
            worker.removeEventListener('message', onMsg);
            fail(new Error('Engine timeout: ' + token));
          }, timeoutMs || 12000);
          function onMsg(ev) {
            var line = readLine(ev);
            if (line.indexOf(token) === -1) return;
            clearTimeout(timer);
            worker.removeEventListener('message', onMsg);
            done();
          }
          worker.addEventListener('message', onMsg);
        });
      }

      function getBestMove(fen, depth) {
        return new Promise(function(done) {
          var finished = false;
          var timer = setTimeout(function() {
            if (finished) return;
            finished = true;
            worker.removeEventListener('message', onMsg);
            try { worker.postMessage('stop'); } catch (e) {}
            done('');
          }, 5000);

          function onMsg(ev) {
            if (finished) return;
            var line = readLine(ev);
            if (line.indexOf('bestmove') !== 0) return;
            var m = line.match(/^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)/);
            finished = true;
            clearTimeout(timer);
            worker.removeEventListener('message', onMsg);
            done(m && m[1] ? String(m[1]).toLowerCase() : '');
          }
          worker.addEventListener('message', onMsg);
          worker.postMessage('position fen ' + fen);
          worker.postMessage('go depth ' + Math.max(8, Number(depth) || 12));
        });
      }

      worker.postMessage('uci');
      waitToken('uciok', 14000)
        .then(function() {
          worker.postMessage('isready');
          return waitToken('readyok', 14000);
        })
        .then(function() {
          resolve({
            getBestMove: getBestMove,
            dispose: function() {
              try { worker.postMessage('quit'); } catch (e) {}
              try { worker.terminate(); } catch (e2) {}
            }
          });
        })
        .catch(function(err) {
          try { worker.terminate(); } catch (e) {}
          reject(err);
        });
    });
  }

  ensureAssets().then(function() {
    preloadStartReviewSounds();
    playStartReviewSound('start_game');
    if (!window.Chessboard) return;
    var pieceMap = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
    board = Chessboard('start-review-board', {
      draggable: false,
      position: 'start',
      orientation: boardOrientation,
      pieceTheme: function(piece) {
        if (!piece) return '';
        var color = piece[0] === 'w' ? 'white' : 'black';
        var name = pieceMap[piece[1]] || piece[1].toLowerCase();
        return 'chessboard/img/' + color + '/' + name + '.png';
      }
    });
    createStartReviewEngineWorker().then(function(engine) {
      bestArrowEngine = engine;
      renderBestArrowForPly(currentPly);
    }).catch(function() {
      bestArrowEngine = null;
      clearBestArrow();
    });
    wireEvents();
    setPly(0);
  }).catch(function(err) {
    console.error('Failed to load start review', err);
  });
}
