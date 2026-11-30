// config.js — every tunable number for Blacktide Bounty in one place.
// The arena is the 1280x720 view: a bounded stretch of open sea.
(function (root) {
  'use strict';

  var CFG = {
    viewW: 1280,
    viewH: 720,

    // Player ship.
    playerTurn: 2.6, // radians per second
    playerAccel: 150, // px/s^2 while sailing
    playerMaxSpeed: 235,
    playerDrag: 0.55, // exponential damping per second
    playerRadius: 20,
    playerMaxHull: 100,
    playerInvuln: 0.9, // seconds of protection after a hit

    // Cannons.
    cannonCooldown: 0.45,
    cannonSpeed: 520,
    cannonRange: 460,
    cannonSpread: 0.13, // radians between the three balls of a volley
    cannonBallRadius: 5,
    enemyCannonCooldown: 1.7,
    galleonCannonCooldown: 2.3,

    // Enemies.
    sloopHp: 2,
    sloopSpeed: 130,
    sloopScore: 100,
    galleonHp: 5,
    galleonSpeed: 85,
    galleonScore: 250,
    galleonMinLevel: 3,
    enemyTurn: 1.9,
    enemyFireRange: 430,
    enemySpawnInterval: 4.2, // seconds at level 1, shrinks per level

    // Treasure.
    coinValue: 25,
    chestValue: 100,
    coinMagnetRange: 130,
    coinPickupRange: 36,
    comboWindow: 4, // seconds to keep the combo alive
    comboMax: 5,
    treasureSpawnInterval: 3.0,

    // Hazards.
    rockCount: 7,
    rockDamage: 18,
    rockMinR: 22,
    rockMaxR: 46,
    stormDamagePerSec: 7,
    stormSlow: 0.55, // speed multiplier inside a storm
    stormStrikeInterval: 2.4,
    stormStrikeDamage: 15,
    stormStrikeRadius: 70,
    stormMaxCount: 3,

    // Progression.
    scorePerLevel: 400,
    levelBannerTime: 2.2
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CFG;
  } else {
    root.PirateConfig = CFG;
  }
})(typeof window !== 'undefined' ? window : globalThis);
