function loadGameReview() {
  const gameData = window._lastFinishedGame || null;
  var boardOrientation = gameData && gameData.side === 'black' ? 'black' : 'white';
  var topTimerColor = boardOrientation === 'black' ? 'w' : 'b';
  var bottomTimerColor = topTimerColor === 'w' ? 'b' : 'w';
  const content = document.querySelector('.content');
  if (!content) return;
  var gameSig = getReviewGameSignature(gameData);

  content.innerHTML = `
    <div class="game-screen-layout review-screen-layout">
      <div class="center-board">
        <div class="board-timer-layout">
          <div class="board-timer-row review-timer-row" id="review-timer-row-top">
            <div class="game-timer-box game-timer-black board-timer-box" id="review-timer-top">--:--</div>
          </div>
          <div id="review-board" style="width: 570px; margin: 0;"></div>
          <div class="board-timer-row board-timer-row-bottom review-timer-row" id="review-timer-row-bottom">
            <div class="game-timer-box game-timer-white board-timer-box" id="review-timer-bottom">--:--</div>
          </div>
        </div>
      </div>
      <div class="right-panel game-meta-panel review-panel-wrap">
        <div class="review-shell">
          <div class="review-head">Game Review</div>
          <div class="review-box">
            <div class="review-accuracy-row">
              <div class="review-accuracy-label">Accuracy</div>
              <div class="review-acc-box review-acc-white" id="review-acc-white">0.0</div>
              <div class="review-acc-box review-acc-black" id="review-acc-black">0.0</div>
            </div>
            <div class="review-sep"></div>
            <div class="review-class-list" id="review-class-list"></div>
            <div class="review-status" id="review-status">Analyzing...</div>
            <div class="review-actions-row" id="review-actions-row" style="display:none;">
              <button class="review-sub-btn" id="review-new-btn" type="button">New 1 min</button>
              <button class="review-sub-btn" id="review-rematch-btn" type="button">Rematch</button>
            </div>
            <button class="move-panel-review-btn review-start-btn" id="review-start-btn" type="button" style="display:none;">Start Review</button>
          </div>
        </div>
      </div>
    </div>
  `;

  renderReviewTimers(gameData && gameData.time ? gameData.time : null, topTimerColor, bottomTimerColor);

  var cached = window._lastReviewAnalysis;
  var canUseCache = !!cached && cached._gameSig && cached._gameSig === gameSig;

  ensureReviewBoardAssets()
    .then(function() {
      initReviewBoard(boardOrientation);
      if (canUseCache) return cached;
      return analyzeGameForReview(gameData);
    })
    .then(function(result) {
      result._gameSig = gameSig;
      renderReviewTable(result);
      window._lastReviewAnalysis = result;
      var statusEl = document.getElementById('review-status');
      var startBtn = document.getElementById('review-start-btn');
      var actionsRow = document.getElementById('review-actions-row');
      if (statusEl) statusEl.style.display = 'none';
      setupReviewActionButtons(gameData);
      if (actionsRow) actionsRow.style.display = 'grid';
      if (startBtn) {
        startBtn.style.display = '';
        startBtn.onclick = function() {
          if (typeof loadStartReview === 'function') {
            loadStartReview();
          }
        };
      }
    })
    .catch(function(err) {
      console.error('Review load failed', err);
      renderReviewTable(createEmptyReviewResult());
      var statusEl = document.getElementById('review-status');
      var startBtn = document.getElementById('review-start-btn');
      var actionsRow = document.getElementById('review-actions-row');
      if (statusEl) statusEl.textContent = 'Analysis unavailable';
      if (startBtn) startBtn.style.display = 'none';
      if (actionsRow) actionsRow.style.display = 'none';
    });
}

function getReviewGameSignature(gameData) {
  if (!gameData || !Array.isArray(gameData.moves)) return 'empty';
  var base = gameData.moves.map(function(m) {
    return [m.from || '', m.to || '', m.promotion || '', m.san || '', m.color || ''].join(':');
  }).join('|');
  var res = gameData.result ? [gameData.result.winner || '', gameData.result.reason || ''].join(':') : '';
  var time = gameData.time ? [gameData.time.type || '', gameData.time.min || 0, gameData.time.sec || 0].join(':') : '';
  return base + '||' + res + '||' + time;
}

function formatReviewTimeLabel(timeCfg) {
  if (!timeCfg || timeCfg.type === 'none') return 'No timer';
  var totalSeconds = Math.max(0, (Number(timeCfg.min) || 0) * 60 + (Number(timeCfg.sec) || 0));
  var hrs = Math.floor(totalSeconds / 3600);
  var mins = Math.floor((totalSeconds % 3600) / 60);
  var secs = totalSeconds % 60;
  if (hrs > 0) return hrs + ':' + String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  return Math.floor(totalSeconds / 60) + ':' + String(secs).padStart(2, '0');
}

function setupReviewActionButtons(gameData) {
  var newBtn = document.getElementById('review-new-btn');
  var rematchBtn = document.getElementById('review-rematch-btn');
  var mode = (gameData && gameData.mode) || 'friend';
  var time = (gameData && gameData.time) || { type: 'bullet', min: 1, sec: 0 };
  var side = (gameData && gameData.side) || 'white';
  var sideChoice = (gameData && gameData.sideChoice) || side;
  var difficulty = (gameData && gameData.difficulty) || null;
  if (newBtn) {
    newBtn.textContent = 'New ' + formatReviewTimeLabel(time);
    newBtn.onclick = function() {
      window._pendingGameConfig = { mode: mode, time: time, side: side, sideChoice: sideChoice, difficulty: difficulty };
      if (mode === 'bot' && typeof loadPlayBot === 'function') loadPlayBot();
      else if (typeof loadPlayFriend === 'function') loadPlayFriend();
      else if (typeof loadPlay === 'function') loadPlay();
    };
  }
  if (rematchBtn) {
    rematchBtn.onclick = function() {
      window._pendingGameConfig = {
        mode: mode,
        time: { type: 'bullet', min: 1, sec: 0 },
        side: side,
        sideChoice: sideChoice,
        difficulty: difficulty
      };
      if (typeof loadPlayWithTimeSelection === 'function') loadPlayWithTimeSelection(mode);
      else if (typeof loadPlay === 'function') loadPlay();
    };
  }
}

function formatReviewClock(timeCfg) {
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

function renderReviewTimers(timeCfg, topTimerColor, bottomTimerColor) {
  var top = document.getElementById('review-timer-top');
  var bottom = document.getElementById('review-timer-bottom');
  var isTimed = !!timeCfg && timeCfg.type !== 'none';
  var label = formatReviewClock(timeCfg);
  if (top) top.textContent = label;
  if (bottom) bottom.textContent = label;
  if (top) {
    top.classList.toggle('game-timer-black', topTimerColor !== 'w');
    top.classList.toggle('game-timer-white', topTimerColor === 'w');
  }
  if (bottom) {
    bottom.classList.toggle('game-timer-black', bottomTimerColor !== 'w');
    bottom.classList.toggle('game-timer-white', bottomTimerColor === 'w');
  }
  if (!isTimed) {
    if (top) {
      top.style.visibility = 'hidden';
      top.style.pointerEvents = 'none';
    }
    if (bottom) {
      bottom.style.visibility = 'hidden';
      bottom.style.pointerEvents = 'none';
    }
  } else {
    if (top) {
      top.style.visibility = '';
      top.style.pointerEvents = '';
    }
    if (bottom) {
      bottom.style.visibility = '';
      bottom.style.pointerEvents = '';
    }
  }
}

function ensureReviewBoardAssets() {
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

  var loadJq = window.jQuery ? Promise.resolve() : loadScript('https://code.jquery.com/jquery-3.6.0.min.js');
  var loadBoard = window.Chessboard ? Promise.resolve() : loadScript('chessboard/js/chessboard.js');
  var loadChess =
    window.Chess
      ? Promise.resolve()
      : new Promise(function(resolve) {
          var m = document.createElement('script');
          m.type = 'module';
          m.textContent = "import { Chess } from './chessboard/js/chess.js'; window.Chess = Chess;";
          document.body.appendChild(m);
          setTimeout(resolve, 140);
        });

  return loadJq.then(function() {
    return loadBoard;
  }).then(function() {
    return loadChess;
  });
}

function initReviewBoard(orientation) {
  if (!window.Chessboard) return;
  var pieceMap = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
  Chessboard('review-board', {
    draggable: false,
    position: 'start',
    orientation: orientation === 'black' ? 'black' : 'white',
    pieceTheme: function(piece) {
      if (!piece) return '';
      var color = piece[0] === 'w' ? 'white' : 'black';
      var name = pieceMap[piece[1]] || piece[1].toLowerCase();
      return 'chessboard/img/' + color + '/' + name + '.png';
    }
  });
}

function getReviewClassDefs() {
  return [
    { key: 'brilliant', label: 'Brilliant', icon: '!!', color: '#2dd4bf', penalty: 0 },
    { key: 'great', label: 'Great', icon: '!', color: '#7fb2e6', penalty: 3 },
    { key: 'best', label: 'Best', icon: String.fromCodePoint(0x2605), color: '#8bcf44', penalty: 6 },
    { key: 'excellent', label: 'Excellent', icon: String.fromCodePoint(0x1f44d) + '\uFE0E', color: '#8bc34a', penalty: 11 },
    { key: 'good', label: 'Good', icon: String.fromCodePoint(0x2714), color: '#a1c870', penalty: 18 },
    { key: 'inaccuracy', label: 'Inaccuracy', icon: '?!', color: '#f2c230', penalty: 35 },
    { key: 'mistake', label: 'Mistake', icon: '?', color: '#f4a659', penalty: 65 },
    { key: 'miss', label: 'Miss', icon: String.fromCodePoint(0x2716), color: '#f27b68', penalty: 105 },
    { key: 'blunder', label: 'Blunder', icon: '??', color: '#f04f47', penalty: 170 }
  ];
}

function createEmptyReviewResult() {
  var counts = {};
  getReviewClassDefs().forEach(function(def) {
    counts[def.key] = { w: 0, b: 0 };
  });
  return {
    accuracy: { w: 0, b: 0 },
    counts: counts,
    moveDetails: [],
    evalByPly: [0]
  };
}

function renderReviewTable(result) {
  var listEl = document.getElementById('review-class-list');
  if (!listEl) return;
  var defs = getReviewClassDefs();

  listEl.innerHTML = defs.map(function(def) {
    var entry = (result.counts && result.counts[def.key]) || { w: 0, b: 0 };
    return (
      '<div class="review-class-row">' +
        '<div class="review-class-label">' + def.label + '</div>' +
        '<div class="review-class-count review-class-count-white" style="color:' + def.color + '">' + entry.w + '</div>' +
        '<div class="review-class-icon review-class-icon-' + def.key + '" style="background:' + def.color + '">' + def.icon + '</div>' +
        '<div class="review-class-count review-class-count-black" style="color:' + def.color + '">' + entry.b + '</div>' +
      '</div>'
    );
  }).join('');

  var whiteAcc = document.getElementById('review-acc-white');
  var blackAcc = document.getElementById('review-acc-black');
  if (whiteAcc) whiteAcc.textContent = Number(result.accuracy.w || 0).toFixed(1);
  if (blackAcc) blackAcc.textContent = Number(result.accuracy.b || 0).toFixed(1);
}

async function analyzeGameForReview(gameData) {
  if (!gameData || !Array.isArray(gameData.moves) || gameData.moves.length === 0 || !window.Chess) {
    var emptyStatus = document.getElementById('review-status');
    if (emptyStatus) emptyStatus.textContent = 'No finished game found';
    return createEmptyReviewResult();
  }

  var moves = gameData.moves;
  var result = createEmptyReviewResult();
  var defs = getReviewClassDefs();
  var penalties = {};
  var classMap = {};
  defs.forEach(function(def) {
    penalties[def.key] = def.penalty;
    classMap[def.key] = def;
  });

  var game = new Chess();
  var entries = [];
  var whitePenaltyTotal = 0;
  var blackPenaltyTotal = 0;
  var whiteMoveCount = 0;
  var blackMoveCount = 0;

  try {
    for (var i = 0; i < moves.length; i++) {
      var move = moves[i];
      var mover = move && move.color === 'b' ? 'b' : 'w';
      var beforeFen = game.fen();
      var beforeMoverMaterial = getSideMaterial(game, mover);
      var legal = game.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion || 'q'
      });
      if (!legal) continue;
      var afterFen = game.fen();
      var afterMoverMaterial = getSideMaterial(game, mover);
      var materialDrop = beforeMoverMaterial - afterMoverMaterial;
      var capturedNow = !!move.captured || /x/.test(String(move.san || ''));
      entries.push({
        idx: i,
        mover: mover,
        move: move,
        beforeFen: beforeFen,
        afterFen: afterFen,
        materialDrop: materialDrop,
        capturedNow: capturedNow,
        playedUci: toUciMove(move)
      });
    }

    var jobCount = entries.length * 2;
    var hc = (typeof navigator !== 'undefined' && Number(navigator.hardwareConcurrency)) ? Number(navigator.hardwareConcurrency) : 6;
    var workerCount = Math.min(10, Math.max(3, hc - 1), Math.max(1, jobCount));
    var engines = await Promise.all(Array.from({ length: workerCount }, function() {
      return createReviewEngineWorker();
    }));
    var jobs = [];
    var rootByIdx = new Array(entries.length);
    var afterByIdx = new Array(entries.length);
    entries.forEach(function(e, idx) {
      jobs.push({ type: 'root', idx: idx, fen: e.beforeFen });
      jobs.push({ type: 'after', idx: idx, fen: e.afterFen });
    });
    var nextJob = 0;
    var completed = 0;

    async function runWorker(engine) {
      while (true) {
        var myJob = nextJob++;
        if (myJob >= jobs.length) return;
        var job = jobs[myJob];
        if (job.type === 'root') {
          rootByIdx[job.idx] = await engine.analyzeFen(job.fen, 14, 2);
        } else {
          afterByIdx[job.idx] = await engine.evalFen(job.fen, 14);
        }
        completed += 1;
        var progressEl = document.getElementById('review-status');
        if (progressEl) progressEl.textContent = 'Analyzing ' + completed + '/' + jobs.length + '...';
      }
    }

    try {
      await Promise.all(engines.map(function(engine) { return runWorker(engine); }));
    } finally {
      engines.forEach(function(engine) {
        if (engine && typeof engine.dispose === 'function') engine.dispose();
      });
    }

    for (var r = 0; r < entries.length; r++) {
      var entry = entries[r];
      var root = rootByIdx[r] || { bestCp: 0, bestMoveUci: '', secondCp: null };
      var afterEvalForSideToMove = Number(afterByIdx[r] || 0);
      var bestEval = Number(root.bestCp || 0);
      var bestMoveUci = root.bestMoveUci || '';
      var secondEval = Number.isFinite(root.secondCp) ? root.secondCp : null;
      var playedEval = -afterEvalForSideToMove;
      var delta = Math.max(0, Math.abs(bestEval - playedEval));
      var cls = classifyMove(bestEval, playedEval, {
        delta: delta,
        bestMoveUci: bestMoveUci,
        playedMoveUci: entry.playedUci,
        secondEval: secondEval,
        materialDrop: entry.materialDrop,
        san: entry.move && entry.move.san ? entry.move.san : '',
        captured: !!entry.capturedNow
      });

      result.counts[cls][entry.mover] += 1;
      var whiteEvalAfter = entry.mover === 'w' ? playedEval : -playedEval;
      result.moveDetails.push({
        ply: entry.idx + 1,
        color: entry.mover,
        classKey: cls,
        icon: classMap[cls] ? classMap[cls].icon : '!',
        colorHex: classMap[cls] ? classMap[cls].color : '#cccccc',
        captured: entry.capturedNow
      });
      result.evalByPly.push(whiteEvalAfter);

      if (entry.mover === 'w') {
        whitePenaltyTotal += penalties[cls] || 0;
        whiteMoveCount += 1;
      } else {
        blackPenaltyTotal += penalties[cls] || 0;
        blackMoveCount += 1;
      }
    }
  } catch (err) {
    throw err;
  }

  var whiteAcl = whiteMoveCount ? whitePenaltyTotal / whiteMoveCount : 0;
  var blackAcl = blackMoveCount ? blackPenaltyTotal / blackMoveCount : 0;
  result.accuracy.w = Math.max(0, Math.min(100, 100 - whiteAcl * 0.55));
  result.accuracy.b = Math.max(0, Math.min(100, 100 - blackAcl * 0.55));
  return result;
}

function classifyMove(bestEval, playedEval, meta) {
  var delta = Math.max(0, Number(meta && meta.delta) || Math.abs(bestEval - playedEval));
  var secondEval = Number(meta && meta.secondEval);
  var materialDrop = Number(meta && meta.materialDrop) || 0;
  var bestMoveUci = String((meta && meta.bestMoveUci) || '');
  var playedMoveUci = String((meta && meta.playedMoveUci) || '');
  var san = String((meta && meta.san) || '');
  var isCapture = !!(meta && meta.captured);
  var isCheckMove = san.indexOf('+') !== -1 || san.indexOf('#') !== -1;
  var isMateMove = san.indexOf('#') !== -1;
  var isBestMove = bestMoveUci && playedMoveUci && bestMoveUci === playedMoveUci;
  var isOnlyGoodMove = Number.isFinite(secondEval) && (bestEval - secondEval) >= 150;
  var swingVsSecond = Number.isFinite(secondEval) ? (bestEval - secondEval) : 0;
  var keepsEvalHigh = playedEval >= 120;
  var isSacrifice = materialDrop > 0;
  var missedWin = bestEval >= 280 && playedEval <= 60 && delta >= 140;
  var tacticalMiss = bestEval >= 180 && swingVsSecond >= 160 && !isBestMove && delta >= 120;
  var becomesLosing = playedEval <= -320 && bestEval > -100;
  var losesMaterialHard = materialDrop >= 2;
  var blunderDelta = delta >= 300;

  // Brilliant: best, hard-to-find, usually sacrifice, keeps/creates winning edge.
  if (isBestMove && isSacrifice && (isOnlyGoodMove || swingVsSecond >= 200) && (keepsEvalHigh || isMateMove)) return 'brilliant';

  // Great: top move that changes the course (clear gap from alternatives).
  if (isBestMove && (isOnlyGoodMove || swingVsSecond >= 220) && (isCheckMove || bestEval >= 200)) return 'great';

  // Best: engine's top choice.
  if (isBestMove || isMateMove) return 'best';

  // Excellent: almost as good as best.
  if (delta <= 45) return 'excellent';

  // Good: decent move but not best.
  if (delta <= 95) return 'good';

  // Miss: missed tactical punishment/opportunity.
  if (missedWin || tacticalMiss) return 'miss';

  // Blunder: very bad move that loses material/game.
  if (blunderDelta || becomesLosing || losesMaterialHard) return 'blunder';

  // Inaccuracy: weak move.
  if (delta <= 180) return 'inaccuracy';

  // Mistake: bad move that immediately worsens position.
  return 'mistake';
}

function toUciMove(move) {
  if (!move || !move.from || !move.to) return '';
  var promo = move.promotion ? String(move.promotion).toLowerCase() : '';
  return String(move.from).toLowerCase() + String(move.to).toLowerCase() + promo;
}

function getSideMaterial(game, side) {
  if (!game || typeof game.board !== 'function') return 0;
  var val = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  var total = 0;
  var board = game.board();
  for (var r = 0; r < board.length; r++) {
    for (var c = 0; c < board[r].length; c++) {
      var sq = board[r][c];
      if (!sq || sq.color !== side) continue;
      total += val[String(sq.type || '').toLowerCase()] || 0;
    }
  }
  return total;
}

function createReviewEngineWorker() {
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

    function scoreLineToCp(line) {
      var m = line.match(/score (cp|mate) (-?\d+)/);
      if (!m) return null;
      if (m[1] === 'cp') return Number(m[2] || 0);
      var mateN = Number(m[2] || 0);
      if (mateN > 0) return 10000 - Math.abs(mateN) * 100;
      return -10000 + Math.abs(mateN) * 100;
    }

    function evalFen(fen, depth) {
      return analyzeFen(fen, depth, 1).then(function(info) {
        return Number(info.bestCp) || 0;
      });
    }

    function analyzeFen(fen, depth, multiPvCount) {
      return new Promise(function(done) {
        var bestCp = 0;
        var secondCp = null;
        var bestMoveUci = '';
        var finished = false;
        var targetPv = Math.max(1, Number(multiPvCount) || 1);
        var timeoutId = setTimeout(function() {
          if (finished) return;
          finished = true;
          worker.removeEventListener('message', onMsg);
          try {
            worker.postMessage('stop');
          } catch (e) {
            // ignore
          }
          done({ bestCp: bestCp, secondCp: secondCp, bestMoveUci: bestMoveUci });
        }, 12000);

        function onMsg(ev) {
          if (finished) return;
          var line = readLine(ev);
          var infoMatch = line.match(/^info .+ score (cp|mate) (-?\d+)/);
          if (infoMatch) {
            var mvMatch = line.match(/ multipv (\d+)/);
            var pvIdx = mvMatch ? Number(mvMatch[1]) : 1;
            var cp = scoreLineToCp(line);
            if (cp !== null) {
              if (pvIdx === 1) bestCp = cp;
              else if (pvIdx === 2) secondCp = cp;
            }
            var pvMove = line.match(/ pv ([a-h][1-8][a-h][1-8][qrbn]?)/);
            if (pvIdx === 1 && pvMove && pvMove[1]) {
              bestMoveUci = String(pvMove[1]).toLowerCase();
            }
          }
          if (line.indexOf('bestmove') !== 0) return;
          var bestMoveMatch = line.match(/^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)/);
          if (bestMoveMatch && bestMoveMatch[1]) {
            bestMoveUci = String(bestMoveMatch[1]).toLowerCase();
          }
          finished = true;
          clearTimeout(timeoutId);
          worker.removeEventListener('message', onMsg);
          done({ bestCp: bestCp, secondCp: secondCp, bestMoveUci: bestMoveUci });
        }

        worker.addEventListener('message', onMsg);
        worker.postMessage('setoption name MultiPV value ' + targetPv);
        worker.postMessage('position fen ' + fen);
        worker.postMessage('go depth ' + Math.max(10, Number(depth) || 18));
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
          analyzeFen: analyzeFen,
          evalFen: evalFen,
          dispose: function() {
            try {
              worker.postMessage('quit');
            } catch (e) {
              // ignore
            }
            try {
              worker.terminate();
            } catch (e2) {
              // ignore
            }
          }
        });
      })
      .catch(function(err) {
        try {
          worker.terminate();
        } catch (e) {
          // ignore
        }
        reject(err);
      });
  });
}
