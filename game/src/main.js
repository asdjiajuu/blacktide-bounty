// main.js — wiring: keyboard input, the frame loop, screens (menu with
// attract mode, play, pause, game over), sound triggers, and the `?shot=`
// screenshot mode (stage a scene, step it, freeze the frame).
(function () {
  'use strict';

  var CFG = window.PirateConfig;
  var World = window.PirateWorld;
  var Render = window.PirateRender;
  var Sfx = window.PirateSfx;
  var Shots = window.PirateShots;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  canvas.width = CFG.viewW;
  canvas.height = CFG.viewH;

  var params = new URLSearchParams(window.location.search);
  var seedParam = parseInt(params.get('seed') || '20261130', 10);
  var rng = window.PirateRng.mulberry32(isNaN(seedParam) ? 20261130 : seedParam);

  var best = 0;
  try { best = parseInt(window.localStorage.getItem('blacktide-best') || '0', 10) || 0; } catch (e) { best = 0; }

  var world = World.createWorld(rng, { best: best, attract: true });
  var shotName = params.get('shot');

  var keys = {};
  var input = { up: false, down: false, left: false, right: false, fire: false };

  function readKeys() {
    input.up = !!(keys['ArrowUp'] || keys['KeyW']);
    input.down = !!(keys['ArrowDown'] || keys['KeyS']);
    input.left = !!(keys['ArrowLeft'] || keys['KeyA']);
    input.right = !!(keys['ArrowRight'] || keys['KeyD']);
    input.fire = !!keys['Space'];
  }

  function playEvents(events) {
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (ev.type === 'cannon') Sfx.cannon();
      else if (ev.type === 'enemyCannon') Sfx.enemyCannon();
      else if (ev.type === 'splash') Sfx.splash();
      else if (ev.type === 'coin') Sfx.coin(ev.combo || 1);
      else if (ev.type === 'chest') Sfx.chest();
      else if (ev.type === 'explosion') Sfx.explosion();
      else if (ev.type === 'hit') Sfx.hit();
      else if (ev.type === 'thunder') Sfx.thunder();
      else if (ev.type === 'levelup') Sfx.levelup();
      else if (ev.type === 'gameover') Sfx.gameover();
    }
  }

  function saveBest() {
    try {
      if (world.score > best) {
        best = world.score;
        window.localStorage.setItem('blacktide-best', String(best));
      }
    } catch (e) { /* storage unavailable: ignore */ }
  }

  function startGame() {
    Sfx.unlock();
    World.resetWorld(world);
    world.best = best;
  }

  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys[e.code] = true;
    Sfx.unlock();
    if (e.code === 'Enter' || e.code === 'Space') {
      if (world.state === 'menu' || world.state === 'over') startGame();
    }
    if (e.code === 'KeyR' && world.state === 'over') startGame();
    if (e.code === 'KeyP' && (world.state === 'play' || world.state === 'pause')) {
      world.state = world.state === 'play' ? 'pause' : 'play';
    }
    if (e.code === 'KeyM') Sfx.setMuted(!Sfx.isMuted());
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  canvas.addEventListener('mousedown', function () {
    Sfx.unlock();
    if (world.state === 'menu' || world.state === 'over') startGame();
  });

  var STEP = 1 / 60;
  var acc = 0;
  var last = performance.now();
  var frozen = false;

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!frozen) {
      acc += dt;
      var steps = 0;
      while (acc >= STEP && steps < 5) {
        readKeys();
        var inp = world.state === 'menu'
          ? World.autopilotInput(world)
          : (world.state === 'play' ? input : { up: false, down: false, left: false, right: false, fire: false });
        World.update(world, inp, STEP);
        playEvents(world.events);
        if (world.state === 'over') saveBest();
        acc -= STEP;
        steps++;
      }
      if (acc > STEP * 5) acc = 0;
    }
    Render.render(ctx, world);
    if (!frozen) requestAnimationFrame(frame);
  }

  if (shotName) {
    // Screenshot mode: stage the scene, step it a fixed number of frames
    // so waves, coins and particles settle, render once and stop.
    var steps = Shots.stage(world, shotName);
    for (var s = 0; s < steps; s++) {
      World.update(world, { up: false, down: false, left: false, right: false, fire: false }, STEP);
    }
    Render.render(ctx, world);
    frozen = true;
    document.title = 'Blacktide Bounty — shot ' + shotName;
  } else {
    requestAnimationFrame(frame);
  }
})();
