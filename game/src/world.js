// world.js — the Blacktide Bounty simulation: ships, cannons, treasure,
// rocks, storms, scoring and levels. Pure logic, no DOM, no audio calls:
// it records sound cues in world.events and the presenter plays them.
// Deterministic: everything random comes from the injected rng, so two
// runs with the same seed and the same inputs produce identical state.
(function (root) {
  'use strict';

  var CFG = root.PirateConfig ||
    (typeof require !== 'undefined' ? require('./config.js') : null);
  var Rng = root.PirateRng ||
    (typeof require !== 'undefined' ? require('./rng.js') : null);

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function angDiff(a, b) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function turnToward(angle, target, maxStep) {
    var d = angDiff(angle, target);
    if (d > maxStep) return angle + maxStep;
    if (d < -maxStep) return angle - maxStep;
    return target;
  }

  function makeShip(x, y, angle) {
    return {
      x: x, y: y, angle: angle, speed: 0,
      hull: CFG.playerMaxHull, fireCd: 0, invuln: 0, wakeT: 0
    };
  }

  function createWorld(rng, opts) {
    opts = opts || {};
    var w = {
      rng: rng,
      time: 0,
      state: 'menu', // menu | play | pause | over
      score: 0,
      best: opts.best || 0,
      combo: 1,
      comboT: 0,
      level: 1,
      kills: 0,
      coinsCollected: 0,
      chestsCollected: 0,
      levelBannerT: 0,
      shake: 0,
      events: [],
      player: makeShip(CFG.viewW / 2, CFG.viewH / 2, -Math.PI / 2),
      enemies: [],
      balls: [],
      coins: [],
      rocks: [],
      storms: [],
      particles: [],
      floats: [],
      enemySpawnT: 3.0,
      treasureSpawnT: 1.2,
      stormSpawnT: 6.0,
      attract: !!opts.attract
    };
    placeRocks(w);
    return w;
  }

  function placeRocks(w) {
    var rng = w.rng;
    var tries = 0;
    while (w.rocks.length < CFG.rockCount && tries < 300) {
      tries++;
      var x = Rng.range(rng, 90, CFG.viewW - 90);
      var y = Rng.range(rng, 90, CFG.viewH - 90);
      if (dist(x, y, CFG.viewW / 2, CFG.viewH / 2) < 190) continue;
      var ok = true;
      for (var i = 0; i < w.rocks.length; i++) {
        if (dist(x, y, w.rocks[i].x, w.rocks[i].y) < 170) { ok = false; break; }
      }
      if (!ok) continue;
      var r = Rng.range(rng, CFG.rockMinR, CFG.rockMaxR);
      var verts = [];
      var n = Rng.int(rng, 7, 10);
      for (var k = 0; k < n; k++) {
        var a = (k / n) * Math.PI * 2;
        verts.push({ a: a, d: r * Rng.range(rng, 0.72, 1.08) });
      }
      w.rocks.push({ x: x, y: y, r: r, verts: verts, seed: rng() });
    }
  }

  function resetWorld(w) {
    w.time = 0;
    w.state = 'play';
    w.score = 0;
    w.combo = 1;
    w.comboT = 0;
    w.level = 1;
    w.kills = 0;
    w.coinsCollected = 0;
    w.chestsCollected = 0;
    w.levelBannerT = 0;
    w.shake = 0;
    w.events = [];
    w.player = makeShip(CFG.viewW / 2, CFG.viewH / 2, -Math.PI / 2);
    w.enemies = [];
    w.balls = [];
    w.coins = [];
    w.storms = [];
    w.particles = [];
    w.floats = [];
    w.rocks = [];
    placeRocks(w);
    w.enemySpawnT = 3.0;
    w.treasureSpawnT = 1.0;
    w.stormSpawnT = 8.0;
    // A few coins to greet the player.
    for (var i = 0; i < 3; i++) spawnTreasure(w, 'coin');
  }

  function addFloat(w, x, y, text, color) {
    w.floats.push({ x: x, y: y, vy: -34, life: 1.1, maxLife: 1.1, text: text, color: color || '#ffd76a' });
  }

  function burst(w, x, y, kind, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = w.rng() * Math.PI * 2;
      var s = Rng.range(w.rng, speed * 0.3, speed);
      w.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: Rng.range(w.rng, 0.4, 0.9), maxLife: 0.9,
        size: Rng.range(w.rng, 3, 8), kind: kind
      });
    }
  }

  function spawnTreasure(w, kind) {
    var margin = 60;
    var x = Rng.range(w.rng, margin, CFG.viewW - margin);
    var y = Rng.range(w.rng, margin, CFG.viewH - margin);
    w.coins.push({
      x: x, y: y, vx: 0, vy: 0,
      kind: kind || (w.rng() < 0.2 ? 'chest' : 'coin'),
      value: 0, bob: w.rng() * Math.PI * 2
    });
    var c = w.coins[w.coins.length - 1];
    c.value = c.kind === 'chest' ? CFG.chestValue : CFG.coinValue;
  }

  function spawnEnemy(w) {
    var rng = w.rng;
    var edge = Rng.int(rng, 0, 3);
    var x, y;
    if (edge === 0) { x = Rng.range(rng, 40, CFG.viewW - 40); y = 36; }
    else if (edge === 1) { x = Rng.range(rng, 40, CFG.viewW - 40); y = CFG.viewH - 36; }
    else if (edge === 2) { x = 36; y = Rng.range(rng, 40, CFG.viewH - 40); }
    else { x = CFG.viewW - 36; y = Rng.range(rng, 40, CFG.viewH - 40); }
    var p = w.player;
    if (dist(x, y, p.x, p.y) < 340) return; // too close: skip this tick
    var galleon = w.level >= CFG.galleonMinLevel && rng() < 0.3;
    w.enemies.push({
      x: x, y: y,
      angle: Math.atan2(p.y - y, p.x - x),
      speed: galleon ? CFG.galleonSpeed : CFG.sloopSpeed,
      hp: galleon ? CFG.galleonHp : CFG.sloopHp,
      maxHp: galleon ? CFG.galleonHp : CFG.sloopHp,
      kind: galleon ? 'galleon' : 'sloop',
      r: galleon ? 26 : 18,
      fireCd: Rng.range(rng, 1.0, 2.0),
      wobble: rng() * Math.PI * 2
    });
  }

  function spawnStorm(w) {
    var rng = w.rng;
    var x = Rng.range(rng, 120, CFG.viewW - 120);
    var y = Rng.range(rng, 120, CFG.viewH - 120);
    w.storms.push({
      x: x, y: y,
      vx: Rng.range(rng, -14, 14), vy: Rng.range(rng, -10, 10),
      r: Rng.range(rng, 95, 135),
      strikeT: Rng.range(rng, 1.5, 2.5),
      flash: null, // {x, y, t} telegraphed strike
      rainSeed: rng() * 100
    });
  }

  function firePlayerVolley(w) {
    var p = w.player;
    for (var i = -1; i <= 1; i++) {
      var a = p.angle + i * CFG.cannonSpread;
      var bx = p.x + Math.cos(p.angle) * 26;
      var by = p.y + Math.sin(p.angle) * 26;
      w.balls.push({
        x: bx, y: by,
        vx: Math.cos(a) * CFG.cannonSpeed + Math.cos(p.angle) * p.speed * 0.4,
        vy: Math.sin(a) * CFG.cannonSpeed + Math.sin(p.angle) * p.speed * 0.4,
        life: CFG.cannonRange / CFG.cannonSpeed,
        from: 'player', r: CFG.cannonBallRadius
      });
    }
    p.fireCd = CFG.cannonCooldown;
    w.events.push({ type: 'cannon' });
    w.shake = Math.max(w.shake, 3);
  }

  function fireEnemy(w, e) {
    var p = w.player;
    var n = e.kind === 'galleon' ? 3 : 1;
    for (var i = 0; i < n; i++) {
      var off = (i - (n - 1) / 2) * 0.22;
      var a = Math.atan2(p.y - e.y, p.x - e.x) + off;
      w.balls.push({
        x: e.x + Math.cos(a) * 24, y: e.y + Math.sin(a) * 24,
        vx: Math.cos(a) * 430, vy: Math.sin(a) * 430,
        life: 1.4, from: 'enemy', r: CFG.cannonBallRadius
      });
    }
    e.fireCd = e.kind === 'galleon' ? CFG.galleonCannonCooldown : CFG.enemyCannonCooldown;
    w.events.push({ type: 'enemyCannon' });
  }

  function sinkEnemy(w, idx) {
    var e = w.enemies[idx];
    burst(w, e.x, e.y, 'fire', 22, 190);
    burst(w, e.x, e.y, 'smoke', 12, 90);
    burst(w, e.x, e.y, 'splash', 10, 150);
    w.events.push({ type: 'explosion' });
    w.shake = Math.max(w.shake, 6);
    w.score += e.kind === 'galleon' ? CFG.galleonScore : CFG.sloopScore;
    w.kills++;
    addFloat(w, e.x, e.y - 20, '+' + (e.kind === 'galleon' ? CFG.galleonScore : CFG.sloopScore), '#ffd76a');
    // Drops: a galleon always leaves a chest and two coins; a sloop
    // always leaves one coin — sinking something must always pay.
    if (e.kind === 'galleon') {
      spawnTreasure(w, 'chest');
      spawnTreasure(w, 'coin');
      spawnTreasure(w, 'coin');
    } else {
      spawnTreasure(w, 'coin');
    }
    w.enemies.splice(idx, 1);
  }

  function damagePlayer(w, amount, sx, sy) {
    var p = w.player;
    if (p.invuln > 0 || w.state !== 'play') return;
    p.hull -= amount;
    p.invuln = CFG.playerInvuln;
    w.shake = Math.max(w.shake, 7);
    burst(w, p.x, p.y, 'spark', 8, 140);
    w.events.push({ type: 'hit' });
    if (p.hull <= 0) {
      p.hull = 0;
      w.state = 'over';
      burst(w, p.x, p.y, 'fire', 34, 240);
      burst(w, p.x, p.y, 'smoke', 18, 110);
      w.events.push({ type: 'gameover' });
      if (w.score > w.best) w.best = w.score;
    }
  }

  function updatePlayer(w, input, dt) {
    var p = w.player;
    if (input.left) p.angle -= CFG.playerTurn * dt;
    if (input.right) p.angle += CFG.playerTurn * dt;
    var slow = 1;
    for (var i = 0; i < w.storms.length; i++) {
      if (dist(p.x, p.y, w.storms[i].x, w.storms[i].y) < w.storms[i].r) {
        slow = CFG.stormSlow;
        break;
      }
    }
    if (input.up) p.speed += CFG.playerAccel * slow * dt;
    if (input.down) p.speed -= CFG.playerAccel * 1.4 * dt;
    p.speed *= Math.exp(-CFG.playerDrag * dt);
    p.speed = clamp(p.speed, -70, CFG.playerMaxSpeed * slow);
    p.x += Math.cos(p.angle) * p.speed * dt;
    p.y += Math.sin(p.angle) * p.speed * dt;
    // Soft arena bounds: bounce off the edges.
    if (p.x < 26) { p.x = 26; p.speed *= 0.4; }
    if (p.x > CFG.viewW - 26) { p.x = CFG.viewW - 26; p.speed *= 0.4; }
    if (p.y < 26) { p.y = 26; p.speed *= 0.4; }
    if (p.y > CFG.viewH - 26) { p.y = CFG.viewH - 26; p.speed *= 0.4; }
    if (p.fireCd > 0) p.fireCd -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (input.fire && p.fireCd <= 0 && (w.state === 'play' || w.state === 'menu')) firePlayerVolley(w);
    // Wake foam at the stern while sailing.
    p.wakeT -= dt;
    if (Math.abs(p.speed) > 60 && p.wakeT <= 0) {
      p.wakeT = 0.06;
      var sx = p.x - Math.cos(p.angle) * 24;
      var sy = p.y - Math.sin(p.angle) * 24;
      w.particles.push({
        x: sx + Rng.range(w.rng, -6, 6), y: sy + Rng.range(w.rng, -6, 6),
        vx: -Math.cos(p.angle) * 30, vy: -Math.sin(p.angle) * 30,
        life: 0.7, maxLife: 0.7, size: Rng.range(w.rng, 3, 6), kind: 'foam'
      });
    }
  }

  function updateEnemies(w, dt) {
    var p = w.player;
    for (var i = w.enemies.length - 1; i >= 0; i--) {
      var e = w.enemies[i];
      e.wobble += dt;
      var want = Math.atan2(p.y - e.y, p.x - e.x) + Math.sin(e.wobble * 0.8) * 0.25;
      e.angle = turnToward(e.angle, want, CFG.enemyTurn * dt);
      e.x += Math.cos(e.angle) * e.speed * dt;
      e.y += Math.sin(e.angle) * e.speed * dt;
      if (e.x < 24) e.x = 24;
      if (e.x > CFG.viewW - 24) e.x = CFG.viewW - 24;
      if (e.y < 24) e.y = 24;
      if (e.y > CFG.viewH - 24) e.y = CFG.viewH - 24;
      e.fireCd -= dt;
      var d = dist(e.x, e.y, p.x, p.y);
      if (e.fireCd <= 0 && d < CFG.enemyFireRange && Math.abs(angDiff(e.angle, Math.atan2(p.y - e.y, p.x - e.x))) < 0.4) {
        fireEnemy(w, e);
      }
      // Rocks are dangerous for everyone.
      for (var r = 0; r < w.rocks.length; r++) {
        var rock = w.rocks[r];
        var rd = dist(e.x, e.y, rock.x, rock.y);
        if (rd < rock.r + e.r * 0.7) {
          e.hp -= 1;
          burst(w, e.x, e.y, 'spark', 6, 120);
          var push = Math.atan2(e.y - rock.y, e.x - rock.x);
          e.x = rock.x + Math.cos(push) * (rock.r + e.r * 0.7 + 1);
          e.y = rock.y + Math.sin(push) * (rock.r + e.r * 0.7 + 1);
          e.angle = push;
          if (e.hp <= 0) { sinkEnemy(w, i); break; }
        }
      }
    }
  }

  function updateBalls(w, dt) {
    var p = w.player;
    for (var i = w.balls.length - 1; i >= 0; i--) {
      var b = w.balls[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      var dead = b.life <= 0;
      if (!dead && (b.x < 0 || b.x > CFG.viewW || b.y < 0 || b.y > CFG.viewH)) {
        burst(w, clamp(b.x, 4, CFG.viewW - 4), clamp(b.y, 4, CFG.viewH - 4), 'splash', 5, 90);
        w.events.push({ type: 'splash' });
        dead = true;
      }
      if (!dead && b.from === 'player') {
        for (var e = w.enemies.length - 1; e >= 0; e--) {
          var en = w.enemies[e];
          if (dist(b.x, b.y, en.x, en.y) < en.r + b.r) {
            en.hp -= 1;
            burst(w, b.x, b.y, 'spark', 7, 150);
            w.events.push({ type: 'hit' });
            if (en.hp <= 0) sinkEnemy(w, e);
            dead = true;
            break;
          }
        }
        if (!dead) {
          for (var r = 0; r < w.rocks.length; r++) {
            var rock = w.rocks[r];
            if (dist(b.x, b.y, rock.x, rock.y) < rock.r) {
              burst(w, b.x, b.y, 'spark', 5, 110);
              dead = true;
              break;
            }
          }
        }
      }
      if (!dead && b.from === 'enemy') {
        if (w.state === 'play' && dist(b.x, b.y, p.x, p.y) < CFG.playerRadius + b.r) {
          damagePlayer(w, 8, b.x, b.y);
          dead = true;
        }
      }
      if (dead) w.balls.splice(i, 1);
    }
  }

  function updateCoins(w, dt) {
    var p = w.player;
    for (var i = w.coins.length - 1; i >= 0; i--) {
      var c = w.coins[i];
      c.bob += dt * 3;
      var d = dist(c.x, c.y, p.x, p.y);
      if (d < CFG.coinMagnetRange) {
        var a = Math.atan2(p.y - c.y, p.x - c.x);
        c.vx += Math.cos(a) * 500 * dt;
        c.vy += Math.sin(a) * 500 * dt;
      }
      c.vx *= Math.exp(-2.5 * dt);
      c.vy *= Math.exp(-2.5 * dt);
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (w.state === 'play' && d < CFG.coinPickupRange) {
        // The multiplier is the combo built so far; the pickup then
        // raises the combo for the next one, inside the window.
        var mult = w.combo;
        var gained = c.value * mult;
        w.score += gained;
        w.coinsCollected += c.kind === 'chest' ? 0 : 1;
        if (c.kind === 'chest') w.chestsCollected++;
        addFloat(w, c.x, c.y - 14, '+' + gained + (mult > 1 ? ' x' + mult : ''), '#ffd76a');
        w.events.push({ type: c.kind === 'chest' ? 'chest' : 'coin', combo: mult });
        w.combo = Math.min(w.combo + 1, CFG.comboMax);
        w.comboT = CFG.comboWindow;
        w.coins.splice(i, 1);
      }
    }
  }

  function updateRocks(w) {
    var p = w.player;
    for (var i = 0; i < w.rocks.length; i++) {
      var rock = w.rocks[i];
      var d = dist(p.x, p.y, rock.x, rock.y);
      if (d < rock.r + CFG.playerRadius * 0.8) {
        var push = Math.atan2(p.y - rock.y, p.x - rock.x);
        p.x = rock.x + Math.cos(push) * (rock.r + CFG.playerRadius * 0.8 + 1);
        p.y = rock.y + Math.sin(push) * (rock.r + CFG.playerRadius * 0.8 + 1);
        p.speed = -p.speed * 0.35;
        damagePlayer(w, CFG.rockDamage, rock.x, rock.y);
      }
    }
  }

  function updateStorms(w, dt) {
    var p = w.player;
    for (var i = 0; i < w.storms.length; i++) {
      var s = w.storms[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < -s.r) s.x = CFG.viewW + s.r;
      if (s.x > CFG.viewW + s.r) s.x = -s.r;
      if (s.y < -s.r) s.y = CFG.viewH + s.r;
      if (s.y > CFG.viewH + s.r) s.y = -s.r;
      var d = dist(p.x, p.y, s.x, s.y);
      if (w.state === 'play' && d < s.r) {
        p.hull -= CFG.stormDamagePerSec * dt;
        if (p.hull <= 0) {
          p.hull = 0;
          w.state = 'over';
          burst(w, p.x, p.y, 'fire', 34, 240);
          w.events.push({ type: 'gameover' });
          if (w.score > w.best) w.best = w.score;
        }
      }
      if (s.flash) {
        s.flash.t -= dt;
        if (s.flash.t <= 0) {
          // The bolt lands.
          burst(w, s.flash.x, s.flash.y, 'spark', 14, 220);
          w.events.push({ type: 'thunder' });
          w.shake = Math.max(w.shake, 4);
          if (w.state === 'play' && dist(p.x, p.y, s.flash.x, s.flash.y) < CFG.stormStrikeRadius) {
            damagePlayer(w, CFG.stormStrikeDamage, s.flash.x, s.flash.y);
          }
          s.flash = null;
          s.strikeT = CFG.stormStrikeInterval * Rng.range(w.rng, 0.8, 1.3);
        }
      } else {
        s.strikeT -= dt;
        if (s.strikeT <= 0) {
          var tx, ty;
          if (d < s.r * 1.4) {
            tx = p.x + Rng.range(w.rng, -50, 50);
            ty = p.y + Rng.range(w.rng, -50, 50);
          } else {
            tx = s.x + Rng.range(w.rng, -s.r * 0.6, s.r * 0.6);
            ty = s.y + Rng.range(w.rng, -s.r * 0.6, s.r * 0.6);
          }
          s.flash = { x: tx, y: ty, t: 0.45 };
        }
      }
    }
    var want = Math.min(1 + Math.floor((w.level - 1) / 2), CFG.stormMaxCount);
    if (w.storms.length < want) {
      w.stormSpawnT -= dt;
      if (w.stormSpawnT <= 0) {
        spawnStorm(w);
        w.stormSpawnT = 7;
      }
    }
  }

  function updateSpawns(w, dt) {
    var interval = Math.max(1.6, CFG.enemySpawnInterval * Math.pow(0.92, w.level - 1));
    w.enemySpawnT -= dt;
    if (w.enemySpawnT <= 0) {
      spawnEnemy(w);
      w.enemySpawnT = interval * Rng.range(w.rng, 0.85, 1.15);
    }
    w.treasureSpawnT -= dt;
    if (w.treasureSpawnT <= 0) {
      spawnTreasure(w);
      w.treasureSpawnT = CFG.treasureSpawnInterval * Rng.range(w.rng, 0.8, 1.2);
    }
  }

  function updateParticles(w, dt) {
    for (var i = w.particles.length - 1; i >= 0; i--) {
      var pt = w.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-1.8 * dt);
      pt.vy *= Math.exp(-1.8 * dt);
      pt.life -= dt;
      if (pt.life <= 0) w.particles.splice(i, 1);
    }
    for (var j = w.floats.length - 1; j >= 0; j--) {
      var f = w.floats[j];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) w.floats.splice(j, 1);
    }
  }

  // One fixed step. input: {up,down,left,right,fire}.
  function update(w, input, dt) {
    w.time += dt;
    w.events = [];
    if (w.comboT > 0) {
      w.comboT -= dt;
      if (w.comboT <= 0) w.combo = 1;
    }
    if (w.levelBannerT > 0) w.levelBannerT -= dt;
    if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 22);
    if (w.state === 'play') {
      updatePlayer(w, input, dt);
      updateEnemies(w, dt);
      updateBalls(w, dt);
      updateCoins(w, dt);
      updateRocks(w);
      updateStorms(w, dt);
      updateSpawns(w, dt);
      var lvl = 1 + Math.floor(w.score / CFG.scorePerLevel);
      if (lvl > w.level) {
        w.level = lvl;
        w.levelBannerT = CFG.levelBannerTime;
        w.events.push({ type: 'levelup' });
        addFloat(w, w.player.x, w.player.y - 44, 'LEVEL ' + lvl + ' — THE SEAS GET ROUGHER', '#9fd8ff');
      }
    } else if (w.state === 'menu') {
      // The attract sea keeps moving: the demo ship sails itself, coins
      // bob, storms drift, and new ships wander in.
      updatePlayer(w, input, dt);
      updateBalls(w, dt);
      updateCoins(w, dt);
      updateStorms(w, dt);
      updateSpawns(w, dt);
    }
    updateParticles(w, dt);
  }

  // Simple autopilot for the attract screen: sail toward the nearest
  // coin, fire when an enemy is roughly ahead.
  function autopilotInput(w) {
    var p = w.player;
    var input = { up: true, down: false, left: false, right: false, fire: false };
    var target = null;
    var best = Infinity;
    for (var i = 0; i < w.coins.length; i++) {
      var d = dist(p.x, p.y, w.coins[i].x, w.coins[i].y);
      if (d < best) { best = d; target = w.coins[i]; }
    }
    if (!target && w.enemies.length) target = w.enemies[0];
    if (!target) return input;
    var want = Math.atan2(target.y - p.y, target.x - p.x);
    var diff = angDiff(p.angle, want);
    if (diff > 0.12) input.right = true;
    else if (diff < -0.12) input.left = true;
    for (var e = 0; e < w.enemies.length; e++) {
      var en = w.enemies[e];
      if (dist(p.x, p.y, en.x, en.y) < 420 &&
          Math.abs(angDiff(p.angle, Math.atan2(en.y - p.y, en.x - p.x))) < 0.2) {
        input.fire = true;
      }
    }
    return input;
  }

  // Short deterministic summary for tests: same seed + same inputs must
  // produce the same string.
  function hashState(w) {
    function r(n) { return Math.round(n * 100) / 100; }
    var parts = [
      't' + r(w.time), 's' + w.score, 'l' + w.level, 'k' + w.kills,
      'h' + r(w.player.hull),
      'p' + r(w.player.x) + ',' + r(w.player.y) + ',' + r(w.player.angle) + ',' + r(w.player.speed),
      'e' + w.enemies.length, 'b' + w.balls.length,
      'c' + w.coins.length, 'st' + w.storms.length
    ];
    for (var i = 0; i < w.enemies.length; i++) {
      var e = w.enemies[i];
      parts.push('E' + r(e.x) + ',' + r(e.y) + ',' + e.hp);
    }
    return parts.join('|');
  }

  var api = {
    createWorld: createWorld,
    resetWorld: resetWorld,
    update: update,
    autopilotInput: autopilotInput,
    hashState: hashState,
    spawnEnemy: spawnEnemy,
    spawnTreasure: spawnTreasure,
    spawnStorm: spawnStorm,
    damagePlayer: damagePlayer,
    CFG: CFG
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PirateWorld = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
