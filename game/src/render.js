// Emberwood — all canvas drawing: terrain, entities, day/night lighting, weather
// and the HUD, all in one hand-drawn art style.
var EW = window.EW || (window.EW = {});

EW.Render = (function () {
  var CFG = EW.CFG;
  var W = CFG.VIEW_W, H = CFG.VIEW_H;
  var craftButtons = [];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function darknessAt(t) {
    // t: seconds into the 240s cycle. 0 = dawn, day until 150s, night after.
    var dayEnd = CFG.DAY_SECONDS;
    var cycle = CFG.CYCLE_SECONDS;
    if (t < 12) return 0.55 * (1 - t / 12);                    // dawn fog lift
    if (t < dayEnd - CFG.DUSK_SECONDS) return 0;               // full day
    if (t < dayEnd) return 0.62 * (t - (dayEnd - CFG.DUSK_SECONDS)) / CFG.DUSK_SECONDS;
    if (t < cycle - 10) return 0.62;                           // deep night
    return 0.62 * (1 - (t - (cycle - 10)) / 10);               // pre-dawn lift
  }

  function drawWorld(ctx, cam, time) {
    var TILE = CFG.TILE, N = CFG.WORLD_TILES;
    var x0 = Math.max(0, Math.floor(cam.x / TILE));
    var y0 = Math.max(0, Math.floor(cam.y / TILE));
    var x1 = Math.min(N - 1, Math.ceil((cam.x + W) / TILE));
    var y1 = Math.min(N - 1, Math.ceil((cam.y + H) / TILE));
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        var tile = EW.World.tileAt(tx, ty);
        var shade = EW.World.grassShadeAt(tx, ty);
        var px = tx * TILE - cam.x, py = ty * TILE - cam.y;
        if (tile === 1) {
          ctx.fillStyle = '#2a6d8c';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = 'rgba(255,255,255,0.10)';
          var wob = Math.sin(time * 1.3 + tx * 1.7 + ty * 0.9) * 4;
          ctx.fillRect(px + 6, py + 12 + wob, TILE - 12, 2);
          ctx.fillRect(px + 10, py + 30 - wob, TILE - 20, 2);
        } else if (tile === 2) {
          ctx.fillStyle = 'rgb(' + (86 + shade) + ',' + (124 + shade) + ',' + (58 + shade) + ')';
          ctx.fillRect(px, py, TILE, TILE);
        } else {
          ctx.fillStyle = 'rgb(' + (58 + shade) + ',' + (104 + shade) + ',' + (44 + shade) + ')';
          ctx.fillRect(px, py, TILE, TILE);
          // grass tufts
          ctx.strokeStyle = 'rgba(20,50,20,0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          var gx = px + ((tx * 37 + ty * 53) % 40) + 4;
          var gy = py + ((tx * 11 + ty * 29) % 40) + 4;
          ctx.moveTo(gx, gy); ctx.lineTo(gx + 2, gy - 6);
          ctx.moveTo(gx + 5, gy + 1); ctx.lineTo(gx + 7, gy - 5);
          ctx.stroke();
        }
      }
    }
    // Pond shore highlight
    ctx.strokeStyle = 'rgba(220,235,200,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(EW.World.pond.cx * TILE - cam.x, EW.World.pond.cy * TILE - cam.y,
      EW.World.pond.rx * TILE, EW.World.pond.ry * TILE, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawPine(ctx, x, y, size, sway, kind) {
    ctx.save();
    ctx.translate(x, y);
    var s = size;
    if (kind === 'birch') {
      ctx.fillStyle = '#e8e2d0';
      ctx.fillRect(-3 * s, -26 * s, 6 * s, 26 * s);
      ctx.fillStyle = '#2a2a22';
      ctx.fillRect(-3 * s, -18 * s, 6 * s, 2);
      ctx.fillRect(-3 * s, -10 * s, 6 * s, 2);
      ctx.fillStyle = '#8fb04e';
      ctx.beginPath();
      ctx.arc(0, -34 * s, 16 * s, 0, Math.PI * 2);
      ctx.arc(12 * s, -26 * s, 11 * s, 0, Math.PI * 2);
      ctx.arc(-12 * s, -26 * s, 11 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8c46a';
      ctx.beginPath();
      ctx.arc(-4 * s, -38 * s, 9 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      var lean = Math.sin(sway) * 2;
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(-3 * s, -10 * s, 6 * s, 12 * s);
      ctx.fillStyle = '#1f4d24';
      for (var i = 0; i < 3; i++) {
        var wy = -12 * s - i * 13 * s;
        var ww = (26 - i * 6) * s;
        ctx.beginPath();
        ctx.moveTo(lean * (i + 1) * 0.4 + -ww / 2, wy);
        ctx.lineTo(lean * (i + 1) * 0.4, wy - 16 * s);
        ctx.lineTo(lean * (i + 1) * 0.4 + ww / 2, wy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#2f6b33';
      ctx.beginPath();
      ctx.moveTo(-6 * s, -24 * s);
      ctx.lineTo(0, -40 * s);
      ctx.lineTo(6 * s, -24 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRock(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = '#7d7f78';
    ctx.beginPath();
    ctx.moveTo(-16, 8); ctx.lineTo(-12, -8); ctx.lineTo(0, -14);
    ctx.lineTo(13, -7); ctx.lineTo(16, 8); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9a9c94';
    ctx.beginPath();
    ctx.moveTo(-12, -8); ctx.lineTo(0, -14); ctx.lineTo(6, -4); ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-16, 6, 32, 3);
    ctx.restore();
  }

  function drawBush(ctx, x, y, size, berries) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = '#2c5a26';
    ctx.beginPath();
    ctx.arc(-10, 2, 11, 0, Math.PI * 2);
    ctx.arc(10, 2, 11, 0, Math.PI * 2);
    ctx.arc(0, -6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f7a33';
    ctx.beginPath();
    ctx.arc(-4, -9, 7, 0, Math.PI * 2);
    ctx.arc(7, -4, 6, 0, Math.PI * 2);
    ctx.fill();
    if (berries > 0) {
      ctx.fillStyle = '#d23b3b';
      for (var i = 0; i < berries; i++) {
        var bx = -12 + i * 9 + (i % 2) * 4;
        var by = -8 + (i % 2) * 8;
        ctx.beginPath();
        ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff7a7a';
        ctx.beginPath();
        ctx.arc(bx - 1, by - 1, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d23b3b';
      }
    }
    ctx.restore();
  }

  function drawCampfire(ctx, x, y, flicker) {
    ctx.save();
    ctx.translate(x, y);
    // stone ring
    ctx.fillStyle = '#8a8a82';
    for (var i = 0; i < 7; i++) {
      var a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 20, Math.sin(a) * 8 + 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // logs
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(12, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, 6); ctx.lineTo(-12, -2); ctx.stroke();
    // flame
    var f = 1 + Math.sin(flicker) * 0.12 + Math.sin(flicker * 2.7) * 0.08;
    ctx.fillStyle = '#e86a1c';
    ctx.beginPath();
    ctx.moveTo(-9 * f, 4);
    ctx.quadraticCurveTo(-12 * f, -16 * f, 0, -26 * f);
    ctx.quadraticCurveTo(12 * f, -16 * f, 9 * f, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(-5 * f, 4);
    ctx.quadraticCurveTo(-7 * f, -10 * f, 0, -16 * f);
    ctx.quadraticCurveTo(7 * f, -10 * f, 5 * f, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawShelter(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6b42';
    ctx.beginPath();
    ctx.moveTo(-30, 8); ctx.lineTo(0, -34); ctx.lineTo(30, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a8845a';
    ctx.beginPath();
    ctx.moveTo(-30, 8); ctx.lineTo(0, -34); ctx.lineTo(-2, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.moveTo(-10, 8); ctx.lineTo(0, -16); ctx.lineTo(10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a3f24';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-30, 8); ctx.lineTo(0, -34); ctx.lineTo(30, 8); ctx.stroke();
    ctx.restore();
  }

  function drawPlayer(ctx, p, cam, time) {
    var x = p.x - cam.x, y = p.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    var bob = p.moving ? Math.sin(p.steps) * 2 : Math.sin(time * 2) * 0.8;
    ctx.translate(0, bob * 0.4);
    // cloak
    ctx.fillStyle = p.hurtFlash > 0 ? '#a33' : '#2e4a3f';
    ctx.beginPath();
    ctx.moveTo(-11, 12);
    ctx.quadraticCurveTo(-13, -6, -6, -10);
    ctx.lineTo(6, -10);
    ctx.quadraticCurveTo(13, -6, 11, 12);
    ctx.closePath();
    ctx.fill();
    // hood
    ctx.fillStyle = '#243d33';
    ctx.beginPath();
    ctx.arc(0, -14, 9, 0, Math.PI * 2);
    ctx.fill();
    // face shadow with eyes
    ctx.fillStyle = '#14100c';
    ctx.beginPath();
    ctx.arc(0, -13, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    var ex = Math.cos(p.facing) * 2, ey = Math.sin(p.facing) * 2;
    ctx.beginPath(); ctx.arc(-2.4 + ex, -13 + ey, 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(2.4 + ex, -13 + ey, 1.3, 0, Math.PI * 2); ctx.fill();
    // lantern in the facing hand
    var lx = Math.cos(p.facing) * 15, ly = Math.sin(p.facing) * 8 - 2;
    ctx.strokeStyle = '#3a2c18';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(6, -2); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.fillStyle = '#ffca5a';
    ctx.fillRect(lx - 3, ly - 4, 6, 8);
    ctx.strokeStyle = '#2a1f10';
    ctx.lineWidth = 1;
    ctx.strokeRect(lx - 3, ly - 4, 6, 8);
    // weapon swing
    if (p.swing > 0) {
      var prog = 1 - p.swing / CFG.SWING_SECONDS;
      var ang = p.swingAngle - 1.1 + prog * 2.2;
      var w = EW.Player.weapon();
      ctx.save();
      ctx.rotate(ang);
      if (w.name === 'spear') {
        ctx.strokeStyle = '#8a6b42';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(34, 0); ctx.stroke();
        ctx.fillStyle = '#c8ccd2';
        ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(44, -4); ctx.lineTo(44, 4); ctx.closePath(); ctx.fill();
      } else {
        ctx.strokeStyle = '#6b4423';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(24, 0); ctx.stroke();
        ctx.fillStyle = '#b9bec6';
        ctx.beginPath(); ctx.moveTo(24, -6); ctx.lineTo(32, 0); ctx.lineTo(24, 6); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawWolf(ctx, w, cam, time) {
    var x = w.x - cam.x, y = w.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    var run = w.state === 'hunt' ? Math.sin(w.phase) * 3 : 0;
    var dir = 1; // wolves face the player; mirror by movement below
    // body
    ctx.fillStyle = w.flash > 0 ? '#c8c8c8' : '#5d6066';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // head
    ctx.beginPath();
    ctx.arc(16, -6, 8, 0, Math.PI * 2);
    ctx.fill();
    // ears
    ctx.beginPath();
    ctx.moveTo(11, -12); ctx.lineTo(13, -19); ctx.lineTo(16, -12);
    ctx.moveTo(18, -13); ctx.lineTo(21, -19); ctx.lineTo(22, -11);
    ctx.fill();
    // snout
    ctx.fillStyle = '#4a4d52';
    ctx.beginPath();
    ctx.moveTo(22, -8); ctx.lineTo(29, -4); ctx.lineTo(22, -1);
    ctx.closePath();
    ctx.fill();
    // tail
    ctx.strokeStyle = '#4a4d52';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-16, -2); ctx.quadraticCurveTo(-26, -8 + run, -24, 2); ctx.stroke();
    // legs
    ctx.strokeStyle = '#4a4d52';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 6); ctx.lineTo(-10 + run, 12);
    ctx.moveTo(-4, 7); ctx.lineTo(-4 - run, 12);
    ctx.moveTo(8, 7); ctx.lineTo(8 + run, 12);
    ctx.moveTo(13, 6); ctx.lineTo(13 - run, 12);
    ctx.stroke();
    // glowing eyes — the thing you see first in the dark
    ctx.fillStyle = '#ffe14d';
    ctx.shadowColor = '#ffe14d';
    ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.arc(18, -8, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(22, -7, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawDrop(ctx, d, cam, time) {
    var x = d.x - cam.x, y = d.y - cam.y + Math.sin(time * 3 + d.x) * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#a33b2e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8e0cc';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(14, -5); ctx.stroke();
    ctx.fillStyle = '#e8e0cc';
    ctx.beginPath(); ctx.arc(15, -6, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawLighting(ctx, cam, dark, player) {
    if (dark <= 0.01 && EW.Crafting.campfires.length === 0) return;
    ctx.save();
    if (dark > 0.01) {
      ctx.fillStyle = 'rgba(7,9,34,' + dark.toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    // Warm light pools cut through the dark.
    ctx.globalCompositeOperation = 'lighter';
    function glow(wx, wy, radius, strength, r, g, b) {
      var x = wx - cam.x, y = wy - cam.y;
      if (x < -radius || x > W + radius || y < -radius || y > H + radius) return;
      var grad = ctx.createRadialGradient(x, y, 8, x, y, radius);
      grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',' + strength + ')');
      grad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    EW.Crafting.campfires.forEach(function (f) {
      var fl = 1 + Math.sin(f.flicker) * 0.06;
      glow(f.x, f.y, CFG.LIGHT_CAMPFIRE * fl, 0.55, 255, 150, 50);
      glow(f.x, f.y, 60, 0.5, 255, 200, 90);
    });
    var px = player.x, py = player.y;
    var pr = EW.Player.hasTorch() ? CFG.LIGHT_TORCH : CFG.LIGHT_PLAYER;
    glow(px, py, pr, 0.35, 255, 190, 100);
    ctx.restore();
  }

  function drawWeather(ctx, game, time) {
    var G = game;
    // drifting clouds
    ctx.save();
    ctx.fillStyle = 'rgba(235,240,245,0.09)';
    G.clouds.forEach(function (c) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    // fireflies at night
    if (G.isNight) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      G.fireflies.forEach(function (f) {
        var a = 0.25 + 0.55 * Math.abs(Math.sin(time * 1.4 + f.phase));
        ctx.fillStyle = 'rgba(190,255,120,' + a.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(f.x, f.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
    // rain streaks
    if (G.raining) {
      ctx.save();
      ctx.strokeStyle = 'rgba(180,200,230,0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      G.rainDrops.forEach(function (d) {
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 4, d.y + 16);
      });
      ctx.stroke();
      ctx.restore();
    }
    // dawn fog
    var t = G.time;
    if (t < 14 || t > CFG.CYCLE_SECONDS - 12) {
      var fog = t < 14 ? 0.10 * (1 - t / 14) : 0.10 * ((t - (CFG.CYCLE_SECONDS - 12)) / 12);
      ctx.fillStyle = 'rgba(210,220,230,' + fog.toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(16,22,14,0.78)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  function bar(ctx, x, y, w, h, frac, fill, label, text) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * clamp(frac, 0, 1)), h - 4);
    ctx.fillStyle = '#f2e6c8';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y - 10);
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w, y + h / 2);
    ctx.textAlign = 'left';
  }

  function drawHUD(ctx, game) {
    var p = EW.Player.state();
    // top-left status panel
    panel(ctx, 16, 16, 268, 112);
    bar(ctx, 30, 58, 200, 16, p.health / CFG.PLAYER_MAX_HEALTH, '#b23a2e', 'HEALTH', Math.ceil(p.health) + '');
    // heart icon
    ctx.fillStyle = '#d84a3a';
    ctx.beginPath();
    ctx.arc(24, 66, 4, 0, Math.PI * 2);
    ctx.fill();
    bar(ctx, 30, 92, 200, 16, p.hunger / CFG.PLAYER_MAX_HUNGER, '#d98a2b', 'HUNGER', Math.ceil(p.hunger) + '');
    ctx.fillStyle = '#f2e6c8';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('EMBERWOOD', 30, 32);
    if (p.hunger < 25) {
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText('Hungry — press Q to eat', 30, 122);
    }

    // top-right day dial
    panel(ctx, W - 216, 16, 200, 96);
    ctx.fillStyle = '#f2e6c8';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('DAY ' + game.day, W - 84, 40);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = game.isNight ? '#9db4e8' : '#ffd98a';
    ctx.fillText(game.isNight ? 'Night — wolves hunt' : 'Daylight — gather', W - 84, 62);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = '#c9b98a';
    ctx.fillText(game.raining ? 'Rain' : (game.isNight ? 'Dark' : 'Clear'), W - 84, 82);
    // sun/moon dial
    var cx = W - 52, cy = 64, r = 26;
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    var frac = game.time / CFG.CYCLE_SECONDS;
    var ang = -Math.PI / 2 + frac * Math.PI * 2;
    var dotX = cx + Math.cos(ang) * r, dotY = cy + Math.sin(ang) * r;
    ctx.fillStyle = game.isNight ? '#dfe8ff' : '#ffcf4d';
    ctx.beginPath(); ctx.arc(dotX, dotY, 7, 0, Math.PI * 2); ctx.fill();
    if (game.isNight) {
      ctx.fillStyle = '#7d8fb8';
      ctx.beginPath(); ctx.arc(dotX - 2, dotY - 1, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'left';

    // objective line, top centre
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    var ow = ctx.measureText(game.objective).width + 28;
    panel(ctx, (W - ow) / 2, 16, ow, 30);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(game.objective, W / 2, 32);
    ctx.textAlign = 'left';

    // bottom-left inventory chips
    var inv = p.inv;
    var chips = [
      ['Wood', inv.wood, '#a9804e'],
      ['Stone', inv.stone, '#9a9c94'],
      ['Berries', inv.berries, '#d23b3b'],
      ['Meat', inv.meat, '#a33b2e'],
      ['Cooked', inv.cooked, '#d98a2b'],
    ];
    var cxp = 16;
    ctx.font = 'bold 13px Georgia, serif';
    chips.forEach(function (c) {
      var wdt = ctx.measureText(c[0] + '  ' + c[1]).width + 22;
      panel(ctx, cxp, H - 44, wdt, 28);
      ctx.fillStyle = c[2];
      ctx.beginPath(); ctx.arc(cxp + 12, H - 30, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2e6c8';
      ctx.fillText(c[0] + '  ' + c[1], cxp + 22, H - 29);
      cxp += wdt + 8;
    });

    // bottom-centre hotbar
    var slots = [
      { key: '1', name: 'Axe', n: '∞', ok: true },
      { key: '2', name: 'Spear', n: String(inv.spear), ok: inv.spear > 0 },
      { key: '3', name: 'Torch', n: String(inv.torch), ok: inv.torch > 0 },
      { key: '4', name: 'Berries', n: String(inv.berries), ok: inv.berries > 0 },
    ];
    var slotW = 74, slotH = 56, gap = 8;
    var totalW = slots.length * slotW + (slots.length - 1) * gap;
    var sx = (W - totalW) / 2, sy = H - 76;
    slots.forEach(function (s, i) {
      var x = sx + i * (slotW + gap);
      ctx.fillStyle = p.selected === i ? 'rgba(201,164,92,0.9)' : 'rgba(16,22,14,0.78)';
      ctx.fillRect(x, sy, slotW, slotH);
      ctx.strokeStyle = p.selected === i ? '#ffe9b0' : '#c9a45c';
      ctx.lineWidth = p.selected === i ? 3 : 2;
      ctx.strokeRect(x + 1, sy + 1, slotW - 2, slotH - 2);
      ctx.fillStyle = s.ok ? '#f2e6c8' : '#6a6a5e';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.name, x + slotW / 2, sy + 19);
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText(s.n, x + slotW / 2, sy + 38);
      ctx.font = '10px Georgia, serif';
      ctx.fillStyle = '#c9b98a';
      ctx.fillText('[' + s.key + ']', x + slotW / 2, sy + 49);
      ctx.textAlign = 'left';
    });

    // bottom-right controls hint
    ctx.fillStyle = 'rgba(16,22,14,0.6)';
    ctx.fillRect(W - 268, H - 40, 252, 24);
    ctx.fillStyle = '#c9b98a';
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('WASD move · Click gather/fight · E cook · Q eat · C craft · M mute', W - 24, H - 24);
    ctx.textAlign = 'left';

    // toast
    if (game.toast && game.toast.t > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(game.toast.t, 0, 1);
      ctx.font = 'bold 16px Georgia, serif';
      ctx.textAlign = 'center';
      var tw = ctx.measureText(game.toast.text).width + 30;
      panel(ctx, (W - tw) / 2, H - 128, tw, 32);
      ctx.fillStyle = '#ffe9b0';
      ctx.fillText(game.toast.text, W / 2, H - 111);
      ctx.restore();
      ctx.textAlign = 'left';
    }

    if (game.craftOpen) drawCraftPanel(ctx, game);
    if (game.cookedFlash > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(game.cookedFlash, 0, 1) * 0.9;
      ctx.font = 'bold 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd98a';
      ctx.fillText('Meat cooked over the fire', W / 2, H - 160);
      ctx.restore();
      ctx.textAlign = 'left';
    }
  }

  function drawCraftPanel(ctx, game) {
    var p = EW.Player.state();
    var px = W - 380, py = 140, pw = 364;
    var rowH = 76;
    var ph = 44 + EW.Crafting.RECIPES.length * (rowH + 8) + 12;
    panel(ctx, px, py, pw, ph);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('Craft — C to close', px + 16, py + 28);
    craftButtons = [];
    EW.Crafting.RECIPES.forEach(function (r, i) {
      var y = py + 44 + i * (rowH + 8);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(px + 10, y, pw - 20, rowH);
      ctx.strokeStyle = '#5a6a4a';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 10, y, pw - 20, rowH);
      var afford = EW.Crafting.canAfford(r.cost, p.inv);
      ctx.fillStyle = afford ? '#f2e6c8' : '#8a8a7a';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(r.name, px + 22, y + 22);
      ctx.font = '13px Georgia, serif';
      ctx.fillStyle = '#c9b98a';
      ctx.fillText(r.desc, px + 22, y + 42);
      var costText = 'Wood ' + (r.cost.wood || 0) + '  ·  Stone ' + (r.cost.stone || 0);
      ctx.fillText(costText, px + 22, y + 60);
      // craft button
      var bx = px + pw - 96, by = y + 16, bw = 78, bh = 44;
      ctx.fillStyle = afford ? '#c9a45c' : '#4a4a40';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = afford ? '#1c1410' : '#8a8a7a';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Craft', bx + bw / 2, by + 28);
      ctx.textAlign = 'left';
      craftButtons.push({ id: r.id, x: bx, y: by, w: bw, h: bh });
    });
  }

  function drawTitle(ctx, game) {
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0d1a12');
    grad.addColorStop(0.6, '#14261a');
    grad.addColorStop(1, '#0a120c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // pine silhouettes
    ctx.fillStyle = '#0a1a10';
    for (var i = 0; i < 14; i++) {
      var x = i * 96 + 20;
      var hgt = 180 + ((i * 53) % 120);
      ctx.beginPath();
      ctx.moveTo(x - 46, H);
      ctx.lineTo(x, H - hgt);
      ctx.lineTo(x + 46, H);
      ctx.closePath();
      ctx.fill();
    }
    // ember glow
    var g2 = ctx.createRadialGradient(W / 2, H - 120, 10, W / 2, H - 120, 320);
    g2.addColorStop(0, 'rgba(255,150,50,0.35)');
    g2.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText('EMBERWOOD', W / 2, 240);
    ctx.fillStyle = '#c9a45c';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('A lone forager. A haunted pine forest. One long night.', W / 2, 290);
    ctx.fillStyle = '#f2e6c8';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('Gather wood and stone by day. Build a campfire before dark.', W / 2, 360);
    ctx.fillText('Wolves hunt at night — firelight keeps them back.', W / 2, 392);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 26px Georgia, serif';
    var pulse = 0.7 + 0.3 * Math.sin(game.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('— Click to begin —', W / 2, 480);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#c9b98a';
    ctx.font = '16px Georgia, serif';
    ctx.fillText('WASD / arrows move · Click chop, gather, fight · E cook at fire · Q eat · C craft · M mute', W / 2, 540);
    ctx.fillText('Survive as many days as you can. Hunger and wolves are both patient.', W / 2, 570);
    ctx.textAlign = 'left';
  }

  function drawGameOver(ctx, game) {
    ctx.fillStyle = 'rgba(8,8,12,0.82)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8b4a0';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('The forest claims another', W / 2, 300);
    ctx.fillStyle = '#f2e6c8';
    ctx.font = '24px Georgia, serif';
    ctx.fillText('You survived ' + game.daysSurvived + (game.daysSurvived === 1 ? ' day' : ' days') +
      ' in Emberwood.', W / 2, 360);
    ctx.fillStyle = '#c9b98a';
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Wood gathered: ' + game.stats.wood + '  ·  Wolves slain: ' + game.stats.wolvesSlain +
      '  ·  Meals cooked: ' + game.stats.cooked, W / 2, 400);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('Press R to try again', W / 2, 480);
    ctx.textAlign = 'left';
  }

  function draw(ctx, game, time) {
    var cam = game.cam;
    var p = EW.Player.state();
    ctx.clearRect(0, 0, W, H);

    if (game.mode === 'title') {
      drawTitle(ctx, game);
      return;
    }

    drawWorld(ctx, cam, time);

    // Gather drawables in view, sorted by y for depth.
    var items = [];
    function inView(x, y, m) {
      return x > cam.x - m && x < cam.x + W + m && y > cam.y - m && y < cam.y + H + m;
    }
    EW.World.trees.forEach(function (t) {
      if (inView(t.x, t.y, 60)) items.push({ y: t.y, draw: function () { drawPine(ctx, t.x - cam.x, t.y - cam.y, t.size, time + t.sway, t.kind); } });
    });
    EW.World.rocks.forEach(function (r) {
      if (inView(r.x, r.y, 40)) items.push({ y: r.y, draw: function () { drawRock(ctx, r.x - cam.x, r.y - cam.y, r.size); } });
    });
    EW.World.bushes.forEach(function (b) {
      if (inView(b.x, b.y, 40)) items.push({ y: b.y, draw: function () { drawBush(ctx, b.x - cam.x, b.y - cam.y, b.size, b.berries); } });
    });
    EW.Crafting.shelters.forEach(function (s) {
      if (inView(s.x, s.y, 60)) items.push({ y: s.y, draw: function () { drawShelter(ctx, s.x - cam.x, s.y - cam.y); } });
    });
    EW.Crafting.campfires.forEach(function (f) {
      if (inView(f.x, f.y, 60)) items.push({ y: f.y, draw: function () { drawCampfire(ctx, f.x - cam.x, f.y - cam.y, f.flicker); } });
    });
    EW.Wolves.drops.forEach(function (d) {
      if (inView(d.x, d.y, 30)) items.push({ y: d.y, draw: function () { drawDrop(ctx, d, cam, time); } });
    });
    EW.Wolves.list.forEach(function (w) {
      if (inView(w.x, w.y, 50)) items.push({ y: w.y, draw: function () { drawWolf(ctx, w, cam, time); } });
    });
    items.push({ y: p.y, draw: function () { drawPlayer(ctx, p, cam, time); } });
    items.sort(function (a, b) { return a.y - b.y; });
    items.forEach(function (it) { it.draw(); });

    var dark = darknessAt(game.time);
    drawLighting(ctx, cam, dark, p);
    drawWeather(ctx, game, time);
    drawHUD(ctx, game);

    if (game.mode === 'gameover') drawGameOver(ctx, game);
  }

  return {
    draw: draw,
    darknessAt: darknessAt,
    get craftButtons() { return craftButtons; },
  };
})();
