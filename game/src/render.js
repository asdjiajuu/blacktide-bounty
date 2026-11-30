// render.js — all canvas drawing for Blacktide Bounty: sea, ships,
// rocks, storms, treasure, particles, HUD and screens. Procedural art
// only: no image assets anywhere.
(function (root) {
  'use strict';

  var CFG = root.PirateConfig ||
    (typeof require !== 'undefined' ? require('./config.js') : null);

  function drawShip(ctx, x, y, angle, opts) {
    // opts: {hull, sail, flag, scale, damaged, invuln, time}
    var s = opts.scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(s, s);
    if (opts.invuln && Math.floor(opts.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    // Hull: pointed bow, rounded stern.
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.quadraticCurveTo(18, -11, -4, -11);
    ctx.quadraticCurveTo(-22, -11, -24, -4);
    ctx.lineTo(-24, 4);
    ctx.quadraticCurveTo(-22, 11, -4, 11);
    ctx.quadraticCurveTo(18, 11, 26, 0);
    ctx.closePath();
    ctx.fillStyle = opts.hull || '#7a4a21';
    ctx.fill();
    ctx.strokeStyle = '#3d2408';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Deck planks.
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-18, 0);
    ctx.strokeStyle = 'rgba(61,36,8,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Gunwale stripe.
    ctx.beginPath();
    ctx.moveTo(24, -8);
    ctx.quadraticCurveTo(0, -13, -20, -8);
    ctx.moveTo(24, 8);
    ctx.quadraticCurveTo(0, 13, -20, 8);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Mast + sail.
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -30);
    ctx.strokeStyle = '#4a2f14';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Sail: a billowing triangle.
    ctx.beginPath();
    ctx.moveTo(0, -29);
    ctx.quadraticCurveTo(15, -16, 2, -6);
    ctx.quadraticCurveTo(-11, -14, 0, -29);
    ctx.closePath();
    ctx.fillStyle = opts.sail || '#f3ead2';
    ctx.fill();
    ctx.strokeStyle = 'rgba(61,36,8,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Skull emblem on the sail.
    ctx.beginPath();
    ctx.arc(-1, -18, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#222';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-2.2, -18.6, 0.8, 0, Math.PI * 2);
    ctx.arc(0.2, -18.6, 0.8, 0, Math.PI * 2);
    ctx.fillStyle = '#f3ead2';
    ctx.fill();
    // Stern flag.
    ctx.beginPath();
    ctx.moveTo(-22, -2);
    ctx.lineTo(-32, -6);
    ctx.lineTo(-32, 2);
    ctx.closePath();
    ctx.fillStyle = opts.flag || '#1c1c1c';
    ctx.fill();
    ctx.restore();
  }

  function drawSea(ctx, w) {
    var g = ctx.createLinearGradient(0, 0, 0, CFG.viewH);
    g.addColorStop(0, '#0d3a5c');
    g.addColorStop(0.5, '#0a2f4e');
    g.addColorStop(1, '#082642');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    // Slow travelling swell lines.
    ctx.strokeStyle = 'rgba(140,200,235,0.13)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 9; i++) {
      var baseY = ((i * 97 + w.time * 14) % (CFG.viewH + 80)) - 40;
      ctx.beginPath();
      for (var x = 0; x <= CFG.viewW; x += 32) {
        var y = baseY + Math.sin(x * 0.012 + w.time * 1.3 + i * 1.7) * 7;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Arena edge: pale foam ring marking the playable sea.
    ctx.strokeStyle = 'rgba(190,225,245,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, CFG.viewW - 12, CFG.viewH - 12);
  }

  function drawRocks(ctx, w) {
    for (var i = 0; i < w.rocks.length; i++) {
      var rock = w.rocks[i];
      // Foam ring.
      ctx.beginPath();
      ctx.arc(rock.x, rock.y, rock.r + 5 + Math.sin(w.time * 2 + rock.seed * 9) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(220,240,250,0.4)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      for (var k = 0; k < rock.verts.length; k++) {
        var v = rock.verts[k];
        var px = rock.x + Math.cos(v.a) * v.d;
        var py = rock.y + Math.sin(v.a) * v.d;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#5d6066';
      ctx.fill();
      ctx.strokeStyle = '#33363b';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Snow-cap highlight on the top edge.
      ctx.beginPath();
      ctx.moveTo(rock.x - rock.r * 0.55, rock.y - rock.r * 0.45);
      ctx.lineTo(rock.x, rock.y - rock.r * 0.8);
      ctx.lineTo(rock.x + rock.r * 0.5, rock.y - rock.r * 0.4);
      ctx.strokeStyle = 'rgba(235,242,248,0.55)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  function drawStorms(ctx, w) {
    for (var i = 0; i < w.storms.length; i++) {
      var s = w.storms[i];
      // Dark cloud body.
      var g = ctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, s.r);
      g.addColorStop(0, 'rgba(18,20,32,0.88)');
      g.addColorStop(0.7, 'rgba(28,30,48,0.55)');
      g.addColorStop(1, 'rgba(28,30,48,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      // Rain streaks inside the cell.
      ctx.strokeStyle = 'rgba(170,200,230,0.5)';
      ctx.lineWidth = 1.5;
      for (var k = 0; k < 26; k++) {
        var rx = s.x + Math.sin(k * 12.9898 + s.rainSeed) * s.r * 0.8;
        var ry = s.y + (((k * 47 + w.time * 420) % (s.r * 2)) - s.r);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3, ry + 12);
        ctx.stroke();
      }
      // Telegraph + lightning bolt.
      if (s.flash) {
        var fx = s.flash.x, fy = s.flash.y;
        ctx.beginPath();
        ctx.arc(fx, fy, 26 + Math.sin(w.time * 30) * 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,240,150,0.25)';
        ctx.fill();
        if (s.flash.t < 0.16) {
          ctx.beginPath();
          ctx.moveTo(fx, fy - 90);
          ctx.lineTo(fx - 12, fy - 40);
          ctx.lineTo(fx + 8, fy - 30);
          ctx.lineTo(fx - 6, fy + 10);
          ctx.strokeStyle = '#fff7ae';
          ctx.lineWidth = 4;
          ctx.stroke();
        }
      }
    }
  }

  function drawCoins(ctx, w) {
    for (var i = 0; i < w.coins.length; i++) {
      var c = w.coins[i];
      var bob = Math.sin(c.bob) * 3;
      if (c.kind === 'chest') {
        ctx.save();
        ctx.translate(c.x, c.y + bob * 0.5);
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(-14, -10, 28, 20);
        ctx.strokeStyle = '#2e1c0b';
        ctx.lineWidth = 2;
        ctx.strokeRect(-14, -10, 28, 20);
        ctx.fillStyle = '#d9a441';
        ctx.fillRect(-14, -2, 28, 4);
        ctx.fillRect(-3, -10, 6, 20);
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffd76a';
        ctx.fill();
        ctx.restore();
      } else {
        var spin = Math.abs(Math.cos(c.bob * 0.7));
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + bob, 9 * Math.max(spin, 0.25), 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#f7c948';
        ctx.fill();
        ctx.strokeStyle = '#a67c00';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + bob, 4.5 * Math.max(spin, 0.25), 4.5, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(166,124,0,0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  function drawBalls(ctx, w) {
    for (var i = 0; i < w.balls.length; i++) {
      var b = w.balls[i];
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,180,80,0.5)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = b.from === 'player' ? '#1a1a1a' : '#4a1020';
      ctx.fill();
    }
  }

  function drawParticles(ctx, w) {
    for (var i = 0; i < w.particles.length; i++) {
      var p = w.particles[i];
      var a = Math.max(p.life / p.maxLife, 0);
      if (p.kind === 'foam' || p.kind === 'splash') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(220,240,250,' + (a * 0.7).toFixed(3) + ')';
        ctx.fill();
      } else if (p.kind === 'fire') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,' + Math.floor(120 + 100 * a) + ',40,' + a.toFixed(3) + ')';
        ctx.fill();
      } else if (p.kind === 'smoke') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(60,60,66,' + (a * 0.55).toFixed(3) + ')';
        ctx.fill();
      } else { // spark
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.5 * a + 0.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,230,120,' + a.toFixed(3) + ')';
        ctx.fill();
      }
    }
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px Georgia, serif';
    for (var j = 0; j < w.floats.length; j++) {
      var f = w.floats[j];
      ctx.globalAlpha = Math.max(f.life / f.maxLife, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawEnemies(ctx, w) {
    for (var i = 0; i < w.enemies.length; i++) {
      var e = w.enemies[i];
      var gal = e.kind === 'galleon';
      drawShip(ctx, e.x, e.y, e.angle, {
        hull: gal ? '#5a1f28' : '#8a2f2f',
        sail: gal ? '#7a1f2b' : '#b8433a',
        flag: '#7a1f2b',
        scale: gal ? 1.35 : 1.0,
        time: w.time
      });
      // HP pips above damaged enemies.
      if (e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(e.x - 18, e.y - 42, 36, 6);
        ctx.fillStyle = '#e5484d';
        ctx.fillRect(e.x - 17, e.y - 41, 34 * (e.hp / e.maxHp), 4);
      }
    }
  }

  function drawHud(ctx, w) {
    ctx.textAlign = 'left';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('SCORE  ' + w.score, 18, 34);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = '#cfe6f5';
    ctx.fillText('LEVEL ' + w.level + '    SUNK ' + w.kills, 18, 58);
    if (w.combo > 1 && w.comboT > 0) {
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillText('COMBO x' + w.combo, 18, 82);
    }
    // Hull bar, top right.
    var bw = 220, bx = CFG.viewW - bw - 18, by = 18;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(bx - 4, by - 4, bw + 8, 26);
    ctx.fillStyle = '#3a1512';
    ctx.fillRect(bx, by, bw, 18);
    var frac = Math.max(w.player.hull, 0) / CFG.playerMaxHull;
    ctx.fillStyle = frac > 0.5 ? '#57b25e' : frac > 0.25 ? '#e0a030' : '#d33';
    ctx.fillRect(bx, by, bw * frac, 18);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HULL ' + Math.ceil(Math.max(w.player.hull, 0)) + '%', bx + bw / 2, by + 14);
    ctx.textAlign = 'left';
    // Level-up banner.
    if (w.levelBannerT > 0) {
      ctx.globalAlpha = Math.min(w.levelBannerT, 1);
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillStyle = '#9fd8ff';
      ctx.fillText('LEVEL ' + w.level, CFG.viewW / 2, 130);
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillStyle = '#eaf6ff';
      ctx.fillText('The seas get rougher — more ships, more storms', CFG.viewW / 2, 158);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
  }

  function drawMenu(ctx, w) {
    ctx.fillStyle = 'rgba(4,18,32,0.55)';
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('BLACKTIDE BOUNTY', CFG.viewW / 2, 218);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillText('Sail the storm sea. Sink sloops. Hoard the gold.', CFG.viewW / 2, 256);
    ctx.font = '17px Georgia, serif';
    ctx.fillStyle = '#cfe6f5';
    var lines = [
      'W / Up — sail     A D / Left Right — steer     S / Down — slow',
      'SPACE — fire a cannon volley     P — pause     M — mute',
      'Dodge the rocks, outrun the storms, chain treasure for combos.',
      '',
      'ENTER or click to set sail'
    ];
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], CFG.viewW / 2, 316 + i * 30);
    }
    ctx.textAlign = 'left';
  }

  function drawPause(ctx, w) {
    ctx.fillStyle = 'rgba(4,18,32,0.6)';
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('BECALMED', CFG.viewW / 2, CFG.viewH / 2 - 8);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#cfe6f5';
    ctx.fillText('Press P to keep sailing', CFG.viewW / 2, CFG.viewH / 2 + 30);
    ctx.textAlign = 'left';
  }

  function drawGameOver(ctx, w) {
    ctx.fillStyle = 'rgba(10,6,10,0.62)';
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('SHIPWRECKED!', CFG.viewW / 2, 268);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('Score ' + w.score + '    ·    Sunk ' + w.kills + ' ships    ·    Level ' + w.level, CFG.viewW / 2, 318);
    if (w.score >= w.best && w.score > 0) {
      ctx.fillStyle = '#9fd8ff';
      ctx.font = 'bold 19px Georgia, serif';
      ctx.fillText('A new best bounty!', CFG.viewW / 2, 352);
    }
    ctx.fillStyle = '#cfe6f5';
    ctx.font = '17px Georgia, serif';
    ctx.fillText('Press R to sail again', CFG.viewW / 2, 396);
    ctx.textAlign = 'left';
  }

  function render(ctx, w) {
    ctx.save();
    if (w.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
    }
    drawSea(ctx, w);
    drawRocks(ctx, w);
    drawCoins(ctx, w);
    drawEnemies(ctx, w);
    if (w.state !== 'over') {
      drawShip(ctx, w.player.x, w.player.y, w.player.angle, {
        hull: '#7a4a21', sail: '#f3ead2', flag: '#1c1c1c',
        scale: 1.0, invuln: w.player.invuln > 0, time: w.time
      });
    }
    drawBalls(ctx, w);
    drawStorms(ctx, w);
    drawParticles(ctx, w);
    ctx.restore();
    if (w.state === 'play' || w.state === 'pause') drawHud(ctx, w);
    if (w.state === 'menu') drawMenu(ctx, w);
    if (w.state === 'pause') drawPause(ctx, w);
    if (w.state === 'over') drawGameOver(ctx, w);
  }

  var api = { render: render, drawShip: drawShip };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PirateRender = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
