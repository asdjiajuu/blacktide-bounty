// logic.test.mjs — headless tests for the Blacktide Bounty simulation.
// Run: node --test tests/logic.test.mjs
// No browser, no DOM: the world module is pure logic with an injected rng.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const World = require('../game/src/world.js');
const Rng = require('../game/src/rng.js');
const CFG = require('../game/src/config.js');

const STEP = 1 / 60;
const IDLE = { up: false, down: false, left: false, right: false, fire: false };

function freshWorld(seed) {
  const w = World.createWorld(Rng.mulberry32(seed));
  World.resetWorld(w);
  return w;
}

function step(w, input, n) {
  for (let i = 0; i < n; i++) World.update(w, input, STEP);
}

test('player sails forward and turns', () => {
  const w = freshWorld(7);
  const x0 = w.player.x;
  const y0 = w.player.y;
  step(w, { ...IDLE, up: true }, 60);
  assert.ok(w.player.speed > 100, 'ship picks up speed, got ' + w.player.speed);
  assert.ok(w.player.y < y0 - 50, 'ship moved forward (up), y ' + y0 + ' -> ' + w.player.y);
  const a0 = w.player.angle;
  step(w, { ...IDLE, left: true }, 30);
  assert.ok(Math.abs(w.player.angle - a0) > 0.5, 'ship turns left');
  assert.ok(Math.abs(w.player.x - x0) < 400, 'ship stays in the arena');
});

test('cannon volley damages an enemy ahead', () => {
  const w = freshWorld(11);
  // Park an enemy straight ahead of the player, in range.
  w.player.angle = 0;
  w.enemies = [{
    x: w.player.x + 200, y: w.player.y, angle: Math.PI, speed: 0,
    hp: 2, maxHp: 2, kind: 'sloop', r: 18, fireCd: 99, wobble: 0
  }];
  step(w, { ...IDLE, fire: true }, 45);
  assert.ok(w.enemies.length === 0 || w.enemies[0].hp < 2,
    'volley hit the enemy (hp ' + (w.enemies[0] ? w.enemies[0].hp : 'sunk') + ')');
  assert.ok(w.balls.length > 0 || w.score > 0, 'cannonballs were fired');
});

test('sinking an enemy scores and drops treasure', () => {
  const w = freshWorld(13);
  w.player.angle = 0;
  w.enemies = [{
    x: w.player.x + 120, y: w.player.y, angle: Math.PI, speed: 0,
    hp: 1, maxHp: 1, kind: 'sloop', r: 18, fireCd: 99, wobble: 0
  }];
  const coinsBefore = w.coins.length;
  const scoreBefore = w.score;
  step(w, { ...IDLE, fire: true }, 45);
  assert.equal(w.enemies.length, 0, 'one-hp sloop sank');
  assert.equal(w.score, scoreBefore + CFG.sloopScore, 'score rose by sloop value');
  assert.equal(w.kills, 1, 'kill counted');
  assert.ok(w.coins.length > coinsBefore, 'a drop appeared');
});

test('treasure pickup scores with the combo multiplier', () => {
  const w = freshWorld(17);
  w.coins = [{ x: w.player.x, y: w.player.y, vx: 0, vy: 0, kind: 'coin', value: 25, bob: 0 }];
  step(w, IDLE, 2);
  assert.equal(w.score, 25, 'first coin is worth 25');
  assert.equal(w.coinsCollected, 1, 'coin counted');
  w.coins = [{ x: w.player.x, y: w.player.y, vx: 0, vy: 0, kind: 'coin', value: 25, bob: 0 }];
  step(w, IDLE, 2);
  assert.equal(w.score, 75, 'second coin inside the window pays 25 x combo 2');
  assert.equal(w.combo, 3, 'combo climbs toward the cap');
});

test('a rock hit damages the hull and bounces the ship', () => {
  const w = freshWorld(19);
  const rock = w.rocks[0];
  w.player.x = rock.x;
  w.player.y = rock.y - rock.r - 10;
  w.player.speed = 150;
  const hullBefore = w.player.hull;
  step(w, { ...IDLE, up: true }, 5);
  assert.ok(w.player.hull < hullBefore, 'hull dropped after the rock hit');
  assert.ok(w.player.hull === hullBefore - CFG.rockDamage, 'rock damage is exactly ' + CFG.rockDamage);
});

test('a storm drains the hull over time', () => {
  const w = freshWorld(23);
  World.spawnStorm(w);
  const s = w.storms[0];
  w.player.x = s.x;
  w.player.y = s.y;
  const hullBefore = w.player.hull;
  step(w, IDLE, 60);
  assert.ok(w.player.hull < hullBefore - 4, 'hull drained inside the storm (' + hullBefore + ' -> ' + w.player.hull + ')');
});

test('reaching 400 score raises the level', () => {
  const w = freshWorld(29);
  w.score = 399;
  w.coins = [{ x: w.player.x, y: w.player.y, vx: 0, vy: 0, kind: 'coin', value: 25, bob: 0 }];
  step(w, IDLE, 2);
  assert.equal(w.level, 2, 'level 2 at 400+ score');
  assert.ok(w.levelBannerT > 0, 'level-up banner shows');
});

test('lethal damage ends the game', () => {
  const w = freshWorld(31);
  World.damagePlayer(w, 200, w.player.x, w.player.y);
  assert.equal(w.state, 'over', 'state flips to over at 0 hull');
  assert.equal(w.player.hull, 0, 'hull clamps at 0');
});

test('same seed and same inputs give identical state', () => {
  const script = [];
  for (let i = 0; i < 300; i++) {
    script.push({
      up: i % 3 !== 0,
      down: false,
      left: i % 7 === 0,
      right: i % 5 === 0,
      fire: i % 29 === 0
    });
  }
  function run() {
    const w = freshWorld(42);
    for (const inp of script) World.update(w, inp, STEP);
    return World.hashState(w);
  }
  assert.equal(run(), run(), 'deterministic replay');
});

test('an enemy shot can damage the player', () => {
  const w = freshWorld(37);
  w.balls = [{
    x: w.player.x + 30, y: w.player.y, vx: -430, vy: 0,
    life: 1.4, from: 'enemy', r: 5
  }];
  const hullBefore = w.player.hull;
  step(w, IDLE, 10);
  assert.ok(w.player.hull < hullBefore, 'enemy ball hurt the player');
  assert.equal(w.balls.length, 0, 'the ball is spent');
});
