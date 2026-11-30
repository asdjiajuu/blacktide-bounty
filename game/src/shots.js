// shots.js — staged scenes for screenshots. `?shot=start|combat|treasure|storm`
// places the world into one frozen, good-looking moment, steps it a fixed
// number of frames so the sea and particles settle, then leaves the frame
// on the canvas for a headless screenshot.
(function (root) {
  'use strict';

  var World = root.PirateWorld ||
    (typeof require !== 'undefined' ? require('./world.js') : null);
  var Rng = root.PirateRng ||
    (typeof require !== 'undefined' ? require('./rng.js') : null);
  var CFG = root.PirateConfig ||
    (typeof require !== 'undefined' ? require('./config.js') : null);

  function stage(w, name) {
    var rng = w.rng;
    if (name === 'start') {
      w.state = 'menu';
      w.player.x = 640; w.player.y = 580;
      w.player.angle = -0.35; w.player.speed = 120;
      World.spawnEnemy(w);
      World.spawnEnemy(w);
      for (var i = 0; i < 5; i++) World.spawnTreasure(w, 'coin');
      return 100;
    }
    if (name === 'combat') {
      w.state = 'play';
      w.score = 350;
      w.level = 2;
      w.kills = 3;
      w.player.x = 480; w.player.y = 400;
      w.player.angle = 0.25; w.player.speed = 160;
      // Three enemy sloops ahead, one already burning.
      w.enemies = [
        { x: 830, y: 300, angle: Math.PI, speed: 130, hp: 2, maxHp: 2, kind: 'sloop', r: 18, fireCd: 1.2, wobble: 0 },
        { x: 920, y: 470, angle: Math.PI * 0.9, speed: 130, hp: 2, maxHp: 2, kind: 'sloop', r: 18, fireCd: 0.6, wobble: 1 },
        { x: 760, y: 180, angle: Math.PI * 1.1, speed: 130, hp: 2, maxHp: 2, kind: 'sloop', r: 18, fireCd: 2.0, wobble: 2 }
      ];
      // A volley mid-flight plus an explosion where a ball just landed.
      w.balls = [
        { x: 620, y: 380, vx: 500, vy: 60, life: 0.6, from: 'player', r: 5 },
        { x: 640, y: 400, vx: 505, vy: 90, life: 0.6, from: 'player', r: 5 },
        { x: 600, y: 360, vx: 495, vy: 30, life: 0.6, from: 'player', r: 5 }
      ];
      for (var b = 0; b < 16; b++) {
        var a = rng() * Math.PI * 2;
        w.particles.push({
          x: 830, y: 300, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150,
          life: 0.6, maxLife: 0.9, size: 6, kind: 'fire'
        });
      }
      for (var c = 0; c < 4; c++) World.spawnTreasure(w, 'coin');
      return 25;
    }
    if (name === 'treasure') {
      w.state = 'play';
      w.score = 100;
      w.combo = 3;
      w.comboT = 3.2;
      w.player.x = 560; w.player.y = 380;
      w.player.angle = 0.4; w.player.speed = 90;
      // A chest just ahead and a trail of coins behind it.
      w.coins = [
        { x: 700, y: 350, vx: 0, vy: 0, kind: 'chest', value: 100, bob: 0 },
        { x: 640, y: 320, vx: 0, vy: 0, kind: 'coin', value: 25, bob: 1 },
        { x: 680, y: 420, vx: 0, vy: 0, kind: 'coin', value: 25, bob: 2 },
        { x: 610, y: 440, vx: 0, vy: 0, kind: 'coin', value: 25, bob: 3 },
        { x: 740, y: 420, vx: 0, vy: 0, kind: 'coin', value: 25, bob: 4 }
      ];
      w.floats = [
        { x: 640, y: 300, vy: -34, life: 0.9, maxLife: 1.1, text: '+75 x3', color: '#ffd76a' }
      ];
      World.spawnEnemy(w);
      return 20;
    }
    if (name === 'storm') {
      w.state = 'play';
      w.score = 820;
      w.level = 4;
      w.kills = 7;
      w.player.x = 620; w.player.y = 400;
      w.player.angle = 2.4; w.player.speed = 120;
      w.player.hull = 62;
      w.storms = [
        { x: 700, y: 330, vx: -10, vy: 6, r: 130, strikeT: 1.8, flash: { x: 690, y: 360, t: 0.5 }, rainSeed: 3 },
        { x: 320, y: 520, vx: 12, vy: -8, r: 110, strikeT: 2.2, flash: null, rainSeed: 11 }
      ];
      for (var s = 0; s < 3; s++) World.spawnTreasure(w, 'coin');
      World.spawnEnemy(w);
      return 25;
    }
    return 0;
  }

  var api = { stage: stage };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PirateShots = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
