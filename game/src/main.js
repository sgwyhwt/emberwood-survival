// Emberwood — game loop and state machine: title / playing / game over,
// the day/night clock, weather, collisions and every interaction.
var EW = window.EW || (window.EW = {});

EW.Game = (function () {
  var CFG = EW.CFG;
  var canvas = null, ctx = null;
  var lastTs = 0;
  var elapsed = 0; // wall-clock seconds since load (drives ambient animation)

  var G = {
    mode: 'title',
    time: 30,            // seconds into the day/night cycle
    day: 1,
    isNight: false,
    raining: false,
    rainTimer: 30,
    rainDrops: [],
    clouds: [],
    fireflies: [],
    cam: { x: 0, y: 0 },
    craftOpen: false,
    demoSwing: false,
    toast: null,
    cookedFlash: 0,
    objective: 'Gather 5 wood — build a campfire before nightfall',
    daysSurvived: 0,
    stats: { wood: 0, stone: 0, berries: 0, wolvesSlain: 0, cooked: 0, crafted: 0 },
  };

  function toast(text) {
    G.toast = { text: text, t: 2.6 };
  }

  function onPlayerBitten() {
    toast('A wolf bit you!');
  }

  function updateObjective() {
    var p = EW.Player.state();
    if (EW.Crafting.campfires.length === 0) {
      G.objective = 'Gather 5 wood + 3 stone — build a campfire before nightfall';
    } else if (!EW.Player.hasSpear()) {
      G.objective = 'Craft a spear — wolves hunt at night';
    } else if (p.inv.meat > 0) {
      G.objective = 'Cook meat at the fire (E) — then rest until dawn';
    } else if (G.isNight) {
      G.objective = 'Hold the fire — wolves circle the light';
    } else {
      G.objective = 'Gather, craft, survive — night returns soon';
    }
  }

  function updateCamera() {
    var p = EW.Player.state();
    var tx = p.x - CFG.VIEW_W / 2;
    var ty = p.y - CFG.VIEW_H / 2;
    G.cam.x = Math.max(0, Math.min(CFG.WORLD_PX - CFG.VIEW_W, tx));
    G.cam.y = Math.max(0, Math.min(CFG.WORLD_PX - CFG.VIEW_H, ty));
  }

  function updateWeather(dt) {
    // rain comes and goes
    G.rainTimer -= dt;
    if (G.rainTimer <= 0) {
      G.raining = !G.raining;
      G.rainTimer = G.raining ? 10 + Math.random() * 8 : 30 + Math.random() * 40;
    }
    if (G.raining) {
      if (G.rainDrops.length < 90) {
        for (var i = 0; i < 4; i++) {
          G.rainDrops.push({ x: Math.random() * CFG.VIEW_W, y: -20, v: 420 + Math.random() * 200 });
        }
      }
    } else if (G.rainDrops.length > 0) {
      G.rainDrops.splice(0, 6);
    }
    for (var j = G.rainDrops.length - 1; j >= 0; j--) {
      var d = G.rainDrops[j];
      d.y += d.v * dt;
      d.x -= d.v * 0.08 * dt;
      if (d.y > CFG.VIEW_H + 20) G.rainDrops.splice(j, 1);
    }
    // clouds drift
    G.clouds.forEach(function (c) {
      c.x += c.vx * dt;
      if (c.x - c.rx > CFG.VIEW_W) { c.x = -c.rx; c.y = Math.random() * CFG.VIEW_H * 0.7; }
    });
    // fireflies hover near the player at night
    var p = EW.Player.state();
    G.fireflies.forEach(function (f) {
      f.x += Math.sin(elapsed * 0.7 + f.phase) * 12 * dt;
      f.y += Math.cos(elapsed * 0.9 + f.phase) * 10 * dt;
      var dx = f.x - (p.x - G.cam.x), dy = f.y - (p.y - G.cam.y);
      if (Math.abs(dx) > 700 || Math.abs(dy) > 500) {
        f.x = p.x - G.cam.x + (Math.random() - 0.5) * 900;
        f.y = p.y - G.cam.y + (Math.random() - 0.5) * 600;
      }
    });
  }

  function swing() {
    var p = EW.Player.state();
    if (p.swing > 0) return;
    var w = EW.Player.weapon();
    p.swing = CFG.SWING_SECONDS;
    p.swingAngle = p.facing;
    var ax = Math.cos(p.facing), ay = Math.sin(p.facing);
    // 1) wolves first — a threat in range takes the hit
    var hit = EW.Wolves.hitAt(p.x, p.y, w.reach, p.facing, w.damage);
    if (hit) {
      EW.Audio.chop();
      if (hit.killed) {
        G.stats.wolvesSlain++;
        EW.Audio.wolfDie();
      }
      return;
    }
    // 2) gatherables in the aim direction
    var g = EW.World.nearestGatherable(p.x, p.y, w.reach, ax, ay);
    if (!g) { EW.Audio.chop(); return; }
    if (g.kind === 'tree') {
      var t = g.e;
      t.hp -= 1;
      t.shake = 0.25;
      EW.Audio.chop();
      if (t.hp <= 0) {
        EW.World.removeEntity(EW.World.trees, t);
        EW.Player.add('wood', 3);
        G.stats.wood += 3;
        toast('Chopped a pine — +3 wood');
        EW.Audio.pickup();
      }
    } else if (g.kind === 'rock') {
      var r = g.e;
      r.hp -= 1;
      r.shake = 0.25;
      EW.Audio.rock();
      if (r.hp <= 0) {
        EW.World.removeEntity(EW.World.rocks, r);
        EW.Player.add('stone', 2);
        G.stats.stone += 2;
        toast('Cracked a rock — +2 stone');
        EW.Audio.pickup();
      }
    } else if (g.kind === 'bush') {
      var b = g.e;
      var n = Math.min(b.berries, 2);
      b.berries -= n;
      if (b.berries <= 0) b.regrow = CFG.BUSH_REGROW_SECONDS;
      EW.Player.add('berries', n);
      G.stats.berries += n;
      toast('Picked ' + n + (n === 1 ? ' berry' : ' berries') + ' — Q to eat');
      EW.Audio.pickup();
    }
  }

  function updateBushes(dt) {
    EW.World.bushes.forEach(function (b) {
      if (b.berries <= 0 && b.regrow > 0) {
        b.regrow -= dt;
        if (b.regrow <= 0) b.berries = CFG.BUSH_BERRIES;
      }
    });
  }

  function sleepAtShelter() {
    var p = EW.Player.state();
    var s = EW.Crafting.nearestShelter(p.x, p.y);
    if (!s) return false;
    var d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d > 130) return false;
    // Sleep: skip to the next dawn, heal, pay a little hunger.
    G.time = 0;
    G.day++;
    G.daysSurvived = Math.max(G.daysSurvived, G.day - 1);
    p.health = Math.min(CFG.PLAYER_MAX_HEALTH, p.health + 30);
    p.hunger = Math.max(5, p.hunger - 15);
    EW.Wolves.list.length = 0;
    toast('You slept through the night — Day ' + G.day);
    EW.Audio.dawnSting();
    return true;
  }

  function handleKeys(keys) {
    var p = EW.Player.state();
    keys.forEach(function (k) {
      if (G.mode === 'title') {
        if (k === 'enter' || k === ' ') startPlaying();
        return;
      }
      if (G.mode === 'gameover') {
        if (k === 'r') resetGame();
        return;
      }
      if (k === 'c') { G.craftOpen = !G.craftOpen; return; }
      if (k === 'm') {
        var muted = EW.Audio.toggleMute();
        toast(muted ? 'Sound muted' : 'Sound on');
        return;
      }
      if (k === 'q') {
        var ate = EW.Player.eat();
        if (ate === 'cooked') { toast('Ate cooked meat — hunger restored'); EW.Audio.eat(); }
        else if (ate === 'berry') { toast('Ate a berry'); EW.Audio.eat(); }
        else if (ate === 'raw') { toast('Raw meat… it keeps you going, barely'); EW.Audio.eat(); }
        else { toast('Nothing to eat — gather berries'); EW.Audio.denied(); }
        return;
      }
      if (k === 'e') {
        if (sleepAtShelter()) return;
        var res = EW.Crafting.cook(p);
        if (res.ok) {
          G.stats.cooked += res.n;
          G.cookedFlash = 1.2;
          toast('Cooked ' + res.n + ' meat over the fire');
          EW.Audio.craft();
        } else {
          toast(res.why);
          EW.Audio.denied();
        }
        return;
      }
      if (k === '1') p.selected = 0;
      if (k === '2') p.selected = EW.Player.hasSpear() ? 1 : p.selected;
      if (k === '3') p.selected = EW.Player.hasTorch() ? 2 : p.selected;
      if (k === '4') p.selected = 3;
      if (k === 'r' && G.craftOpen) G.craftOpen = false;
    });
  }

  function handleClicks(clicks) {
    clicks.forEach(function (c) {
      if (G.mode === 'title') { startPlaying(); return; }
      if (G.mode === 'gameover') return;
      if (G.craftOpen) {
        var btns = EW.Render.craftButtons;
        for (var i = 0; i < btns.length; i++) {
          var b = btns[i];
          if (c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h) {
            var res = EW.Crafting.craft(b.id, EW.Player.state());
            if (res.ok) {
              G.stats.crafted++;
              toast('Crafted ' + b.id + (res.built === 'campfire' ? ' — firelight keeps wolves back' : ''));
              EW.Audio.craft();
            } else {
              toast(res.why);
              EW.Audio.denied();
            }
            return;
          }
        }
        // clicked outside the panel: close it
        if (c.x < CFG.VIEW_W - 380 || c.y < 140 || c.y > 140 + 44 + 4 * 84 + 12) G.craftOpen = false;
        return;
      }
      // world click: swing toward the cursor
      var p = EW.Player.state();
      p.facing = Math.atan2(c.y + G.cam.y - p.y, c.x + G.cam.x - p.x);
      swing();
    });
  }

  function startPlaying() {
    G.mode = 'playing';
    EW.Audio.unlock();
  }

  function resetGame() {
    EW.World.generate();
    EW.Player.reset();
    EW.Wolves.reset();
    EW.Crafting.reset();
    G.time = 30;
    G.day = 1;
    G.isNight = false;
    G.raining = false;
    G.rainTimer = 30;
    G.craftOpen = false;
    G.toast = null;
    G.cookedFlash = 0;
    G.daysSurvived = 0;
    G.stats = { wood: 0, stone: 0, berries: 0, wolvesSlain: 0, cooked: 0, crafted: 0 };
    G.objective = 'Gather 5 wood — build a campfire before nightfall';
    G.mode = 'playing';
    updateCamera();
  }

  function update(dt) {
    elapsed += dt;
    if (G.mode === 'title') return;
    if (G.mode === 'gameover') return;

    var wasNight = G.isNight;
    G.time += dt;
    if (G.time >= CFG.CYCLE_SECONDS) {
      G.time -= CFG.CYCLE_SECONDS;
      G.day++;
      G.daysSurvived = Math.max(G.daysSurvived, G.day - 1);
    }
    G.isNight = G.time >= CFG.DAY_SECONDS;
    if (G.isNight && !wasNight) {
      toast('Night falls — the wolves are coming');
      EW.Audio.nightSting();
    }
    if (!G.isNight && wasNight) {
      toast('Dawn — you survived the night');
      EW.Audio.dawnSting();
    }

    var p = EW.Player.state();
    var input = EW.Input.state();
    EW.Input.setMouseWorld(input.mouseX + G.cam.x, input.mouseY + G.cam.y);
    EW.Player.move(dt, input, 1);
    if (G.demoSwing && p.swing <= 0) {
      // screenshot staging only: keep the axe visibly swinging, no gathering
      p.swing = CFG.SWING_SECONDS;
      p.swingAngle = p.facing;
    }
    EW.Player.drain(dt, G.isNight, G.raining);
    EW.Player.regen(dt,
      EW.Crafting.inFireLight(p.x, p.y),
      EW.Crafting.nearShelter(p.x, p.y));
    EW.Wolves.update(dt, p, G.isNight, G.day);
    EW.Crafting.update(dt);
    updateBushes(dt);
    updateWeather(dt);
    updateObjective();
    updateCamera();

    if (G.toast && G.toast.t > 0) G.toast.t -= dt;
    if (G.cookedFlash > 0) G.cookedFlash -= dt;
    G.cookedFlash = EW.Crafting.cookedFlash;

    if (EW.Player.isDead()) {
      G.mode = 'gameover';
      G.daysSurvived = Math.max(G.daysSurvived, G.day - 1);
    }
  }

  function loop(ts) {
    var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    handleKeys(EW.Input.takeKeys());
    handleClicks(EW.Input.takeClicks());
    update(dt);
    EW.Render.draw(ctx, G, elapsed);
    requestAnimationFrame(loop);
  }

  function init() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    EW.World.generate();
    EW.Player.reset();
    EW.Wolves.reset();
    EW.Crafting.reset();
    for (var i = 0; i < 6; i++) {
      G.clouds.push({ x: Math.random() * CFG.VIEW_W, y: Math.random() * CFG.VIEW_H * 0.6, rx: 120 + Math.random() * 160, ry: 26 + Math.random() * 22, vx: 6 + Math.random() * 10 });
    }
    for (var j = 0; j < 42; j++) {
      G.fireflies.push({ x: Math.random() * CFG.VIEW_W, y: Math.random() * CFG.VIEW_H, phase: Math.random() * Math.PI * 2 });
    }
    EW.Input.attach(canvas);
    updateCamera();

    var shot = EW.Shots.fromURL();
    if (shot) {
      EW.Shots.apply(shot, G);
      updateCamera();
    }
    requestAnimationFrame(loop);
  }

  return {
    init: init,
    toast: toast,
    onPlayerBitten: onPlayerBitten,
    get state() { return G; },
    get cam() { return G.cam; },
    get time() { return G.time; },
    get day() { return G.day; },
    get isNight() { return G.isNight; },
    get raining() { return G.raining; },
    get rainDrops() { return G.rainDrops; },
    get clouds() { return G.clouds; },
    get fireflies() { return G.fireflies; },
    get mode() { return G.mode; },
    get craftOpen() { return G.craftOpen; },
    get toastState() { return G.toast; },
    get objective() { return G.objective; },
    get daysSurvived() { return G.daysSurvived; },
    get stats() { return G.stats; },
    get cookedFlash() { return G.cookedFlash; },
  };
})();

window.addEventListener('load', function () { EW.Game.init(); });
