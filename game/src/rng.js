// rng.js — small seeded random generator (mulberry32) so a game can be
// replayed exactly. Used by the world simulation and by the tests.
// Dual-mode: works as a classic browser script and under Node require().
(function (root) {
  'use strict';

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Random helpers bound to a rng function.
  function range(rng, min, max) {
    return min + rng() * (max - min);
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function int(rng, min, max) {
    return Math.floor(range(rng, min, max + 1));
  }

  var api = { mulberry32: mulberry32, range: range, pick: pick, int: int };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PirateRng = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
