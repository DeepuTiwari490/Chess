window.PlayBotRuntime = window.PlayBotRuntime || (function() {
  function getLevelConfig(level) {
    var l = String(level || 'easy').toLowerCase();
    if (l === 'master') return { skill: 20, movetimeMin: 4200, movetimeMax: 6200, fallback: 'retry' };
    if (l === 'hard') return { skill: 14, movetimeMin: 1200, movetimeMax: 1700, fallback: 'random' };
    if (l === 'medium') return { skill: 8, movetimeMin: 500, movetimeMax: 1000, fallback: 'random' };
    return { skill: 3, movetimeMin: 500, movetimeMax: 600, fallback: 'random' };
  }

  function pickMoveTimeMs(cfg) {
    var min = Number(cfg && cfg.movetimeMin);
    var max = Number(cfg && cfg.movetimeMax);
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return Math.max(40, Number(cfg && cfg.movetime) || 120);
    }
    var lo = Math.max(40, Math.min(min, max));
    var hi = Math.max(lo, Math.max(min, max));
    return Math.round(lo + Math.random() * (hi - lo));
  }

  function createEngineWorker() {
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

      function getBestMove(fen, levelCfg) {
        var cfg = levelCfg || getLevelConfig('easy');
        var moveTimeMs = pickMoveTimeMs(cfg);
        return new Promise(function(done) {
          var finished = false;
          var timer = setTimeout(function() {
            if (finished) return;
            finished = true;
            worker.removeEventListener('message', onMsg);
            try { worker.postMessage('stop'); } catch (e) {}
            done('');
          }, 6000);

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
          worker.postMessage('setoption name Skill Level value ' + Math.max(0, Math.min(20, Number(cfg.skill) || 0)));
          worker.postMessage('position fen ' + fen);
          worker.postMessage('go movetime ' + moveTimeMs);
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

  function createController(opts) {
    var options = opts || {};
    var isBotGame = options.mode === 'bot';
    var playerColor = options.side === 'black' ? 'b' : 'w';
    var botColor = playerColor === 'w' ? 'b' : 'w';
    var levelCfg = getLevelConfig(options.difficulty || 'easy');
    var engine = null;
    var engineReady = null;
    var thinking = false;
    var moveDelayId = null;

    function ensureEngine() {
      if (!isBotGame) return Promise.resolve(null);
      if (engine) return Promise.resolve(engine);
      if (engineReady) return engineReady;
      engineReady = createEngineWorker()
        .then(function(e) {
          engine = e;
          window._activeBotEngine = e;
          return e;
        })
        .catch(function(err) {
          engineReady = null;
          throw err;
        });
      return engineReady;
    }

    function cleanup() {
      if (moveDelayId) {
        clearTimeout(moveDelayId);
        moveDelayId = null;
      }
      thinking = false;
      if (engine && typeof engine.dispose === 'function') {
        try { engine.dispose(); } catch (e) {}
      }
      engine = null;
      engineReady = null;
      if (window._activeBotEngine) window._activeBotEngine = null;
    }

    function parseUci(uci) {
      var text = String(uci || '').toLowerCase();
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(text)) return null;
      return {
        from: text.slice(0, 2),
        to: text.slice(2, 4),
        promotion: text.length > 4 ? text[4] : 'q'
      };
    }

    function isThinking() {
      return !!thinking;
    }

    function canPlayerMove(game, pieceColor) {
      if (!isBotGame) return true;
      if (thinking) return false;
      var turnNow = (game && typeof game.turn === 'function') ? game.turn() : 'w';
      if (turnNow !== playerColor) return false;
      if (pieceColor && String(pieceColor).toLowerCase() !== playerColor) return false;
      return true;
    }

      function maybePlay(context) {
      if (!isBotGame) return;
      var game = context && context.game;
      if (!game || thinking) return;
      if (context && typeof context.isGameOver === 'function' && context.isGameOver()) return;
      var turnNow = typeof game.turn === 'function' ? game.turn() : 'w';
      if (turnNow !== botColor) return;

      thinking = true;
      if (moveDelayId) clearTimeout(moveDelayId);
      moveDelayId = setTimeout(function() {
        moveDelayId = null;
        var fen = game.fen();
        ensureEngine()
          .then(function(e) {
            if (!e) return '';
            return e.getBestMove(fen, levelCfg);
          })
          .then(function(uci) {
            if (context && typeof context.isGameOver === 'function' && context.isGameOver()) return;
            if (!game || (typeof game.turn === 'function' && game.turn() !== botColor)) return;
            if (!context || typeof context.applyParsedMove !== 'function') return;
            var parsed = parseUci(uci);
            var moved = context.applyParsedMove(parsed);
            if (!moved && typeof context.applyRandomMove === 'function') moved = context.applyRandomMove();
            if (moved && typeof context.afterMove === 'function') context.afterMove();
          })
          .catch(function() {
            if (!context) return;
            if (typeof context.isGameOver === 'function' && context.isGameOver()) return;
            if (!game || (typeof game.turn === 'function' && game.turn() !== botColor)) return;
            var moved = false;
            if (levelCfg && levelCfg.fallback === 'retry' && typeof context.retryBestMove === 'function') {
              moved = context.retryBestMove();
            }
            if (!moved && typeof context.applyRandomMove === 'function') {
              moved = context.applyRandomMove();
            }
            if (moved && typeof context.afterMove === 'function') context.afterMove();
          })
          .finally(function() {
            thinking = false;
          });
      }, 70);
    }

    return {
      isBotGame: function() { return isBotGame; },
      playerColor: function() { return playerColor; },
      isThinking: isThinking,
      canPlayerMove: canPlayerMove,
      maybePlay: maybePlay,
      dispose: cleanup
    };
  }

  return {
    getLevelConfig: getLevelConfig,
    createController: createController
  };
})();

function loadPlayBot() {
  if (typeof loadPlayFriend === 'function') {
    loadPlayFriend();
    return;
  }
  if (typeof loadPlay === 'function') {
    loadPlay();
  }
}
