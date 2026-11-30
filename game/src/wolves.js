// Emberwood — wolves: night hunters that chase the player but will not step
// into campfire light. Slain wolves drop meat.
var EW = window.EW || (window.EW = {});

EW.Wolves = (function () {
  var CFG = EW.CFG;
  var wolves = [];
  var drops = [];   // meat pickups lying on the ground: {x, y, kind, n}
  var spawnTimer = 0;
  var idCounter = 0;

  function reset() {
    wolves = [];
    drops = [];
    spawnTimer = 6;
    idCounter = 0;
  }

  function spawnOne(player, day) {
    var angle = Math.random() * Math.PI * 2;
    var r = CFG.WOLF_SPAWN_RADIUS + Math.random() * 160;
    var x = player.x + Math.cos(angle) * r;
    var y = player.y + Math.sin(angle) * r;
    x = Math.max(40, Math.min(CFG.WORLD_PX - 40, x));
    y = Math.max(40, Math.min(CFG.WORLD_PX - 40, y));
    if (EW.World.isWaterPx(x, y)) return;
    wolves.push({
      id: ++idCounter,
      x: x, y: y,
      hp: CFG.WOLF_HP,
      speed: CFG.WOLF_SPEED * (1 + day * 0.03),
      biteTimer: 0,
      growlTimer: 2 + Math.random() * 4,
      phase: Math.random() * Math.PI * 2,
      flash: 0,
      state: 'hunt',
    });
  }

  function update(dt, player, isNight, day) {
    var maxWolves = Math.min(CFG.WOLF_MAX_NIGHT, 1 + Math.floor(day / 1));
    if (isNight && wolves.length < maxWolves) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnOne(player, day);
        spawnTimer = 14 + Math.random() * 10;
      }
    } else if (!isNight) {
      spawnTimer = 4;
    }

    for (var i = wolves.length - 1; i >= 0; i--) {
      var w = wolves[i];
      if (w.biteTimer > 0) w.biteTimer -= dt;
      if (w.growlTimer > 0) w.growlTimer -= dt;
      if (w.flash > 0) w.flash -= dt;
      w.phase += dt * 8;

      var dx = player.x - w.x, dy = player.y - w.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var inFire = EW.Crafting.inFireLight(w.x, w.y);

      if (inFire) {
        // Firelight repels wolves: back away from the nearest campfire.
        var f = EW.Crafting.nearestFire(w.x, w.y);
        var fx = w.x - f.x, fy = w.y - f.y;
        var fd = Math.sqrt(fx * fx + fy * fy) || 1;
        w.x += (fx / fd) * w.speed * 0.9 * dt;
        w.y += (fy / fd) * w.speed * 0.9 * dt;
        w.state = 'repelled';
      } else if (d < 30) {
        w.state = 'attack';
        if (w.biteTimer <= 0) {
          EW.Player.hurt(CFG.WOLF_BITE);
          w.biteTimer = CFG.WOLF_BITE_COOLDOWN;
          EW.Audio.hurt();
          EW.Game.onPlayerBitten();
        }
      } else {
        w.state = 'hunt';
        w.x += (dx / d) * w.speed * dt;
        w.y += (dy / d) * w.speed * dt;
      }
      // Keep wolves out of the pond.
      if (EW.World.isWaterPx(w.x, w.y)) {
        w.x -= (dx / d) * w.speed * dt * 2;
        w.y -= (dy / d) * w.speed * dt * 2;
      }
    }

    // Meat pickups: walk over them to collect.
    for (var j = drops.length - 1; j >= 0; j--) {
      var drop = drops[j];
      var dd = Math.sqrt((drop.x - player.x) * (drop.x - player.x) + (drop.y - player.y) * (drop.y - player.y));
      if (dd < 30) {
        EW.Player.add(drop.kind, drop.n);
        EW.Audio.pickup();
        EW.Game.toast('Picked up ' + drop.n + ' raw meat');
        drops.splice(j, 1);
      }
    }
  }

  function hitAt(x, y, reach, angle, damage) {
    // Swing hits the nearest wolf inside the reach arc.
    var best = null, bestD = Infinity;
    for (var i = 0; i < wolves.length; i++) {
      var w = wolves[i];
      var dx = w.x - x, dy = w.y - y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > reach + 18) continue;
      var ang = Math.atan2(dy, dx);
      var diff = Math.abs(((ang - angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (diff > 1.1) continue;
      if (d < bestD) { bestD = d; best = w; }
    }
    if (!best) return null;
    best.hp -= damage;
    best.flash = 0.2;
    if (best.hp <= 0) {
      var idx = wolves.indexOf(best);
      if (idx >= 0) wolves.splice(idx, 1);
      for (var k = 0; k < CFG.WOLF_MEAT_DROP; k++) {
        drops.push({
          x: best.x + (Math.random() - 0.5) * 36,
          y: best.y + (Math.random() - 0.5) * 36,
          kind: 'meat', n: 1,
        });
      }
      EW.Game.toast('Wolf slain — it dropped meat');
      return { killed: true, wolf: best };
    }
    return { killed: false, wolf: best };
  }

  function count() { return wolves.length; }

  return {
    reset: reset, update: update, hitAt: hitAt, count: count,
    spawnOne: spawnOne,
    get list() { return wolves; },
    get drops() { return drops; },
  };
})();
