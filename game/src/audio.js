// audio.js — synthesized WebAudio sound effects. No audio files: every
// sound is built from oscillators and filtered noise, so the game ships
// with zero assets. The context is created lazily on the first user
// gesture (browsers block audio before interaction).
(function (root) {
  'use strict';

  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // Two seconds of white noise, reused by every noise-based sound.
    var len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function noise(dur, filterType, freq, gainVal, when) {
    if (!ensure()) return;
    var t0 = ctx.currentTime + (when || 0);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var filt = ctx.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  function tone(freq0, freq1, dur, type, gainVal, when) {
    if (!ensure()) return;
    var t0 = ctx.currentTime + (when || 0);
    var osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq0, t0);
    if (freq1 !== freq0) osc.frequency.exponentialRampToValueAtTime(freq1, t0 + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  var SFX = {
    unlock: function () { ensure(); },
    isMuted: function () { return muted; },
    setMuted: function (m) {
      muted = !!m;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    // Deep boom: low sine thump plus a burst of lowpassed noise.
    cannon: function () {
      tone(120, 38, 0.28, 'sine', 0.9);
      noise(0.22, 'lowpass', 500, 0.7);
    },
    enemyCannon: function () {
      tone(100, 34, 0.24, 'sine', 0.5);
      noise(0.18, 'lowpass', 420, 0.4);
    },
    splash: function () {
      noise(0.35, 'bandpass', 900, 0.35);
    },
    coin: function (combo) {
      var base = 880 + Math.min(combo, 5) * 60;
      tone(base, base, 0.09, 'sine', 0.35);
      tone(base * 1.5, base * 1.5, 0.14, 'sine', 0.3, 0.08);
    },
    chest: function () {
      tone(523, 523, 0.12, 'triangle', 0.4);
      tone(659, 659, 0.12, 'triangle', 0.4, 0.1);
      tone(784, 784, 0.22, 'triangle', 0.45, 0.2);
    },
    explosion: function () {
      noise(0.6, 'lowpass', 900, 0.9);
      tone(90, 28, 0.5, 'sine', 0.8);
    },
    hit: function () {
      tone(220, 160, 0.12, 'square', 0.25);
      noise(0.08, 'highpass', 2500, 0.2);
    },
    thunder: function () {
      noise(1.4, 'lowpass', 160, 0.8);
      tone(60, 30, 1.1, 'sine', 0.5);
    },
    levelup: function () {
      tone(392, 392, 0.12, 'triangle', 0.4);
      tone(523, 523, 0.12, 'triangle', 0.4, 0.11);
      tone(659, 659, 0.2, 'triangle', 0.45, 0.22);
    },
    gameover: function () {
      tone(330, 330, 0.25, 'triangle', 0.4);
      tone(262, 262, 0.25, 'triangle', 0.4, 0.22);
      tone(196, 130, 0.6, 'triangle', 0.45, 0.44);
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SFX;
  } else {
    root.PirateSfx = SFX;
  }
})(typeof window !== 'undefined' ? window : globalThis);
