// Emberwood — the player: movement, health, hunger, inventory and eating.
var EW = window.EW || (window.EW = {});

EW.Player = (function () {
  var CFG = EW.CFG;

  var p = null;

  function fresh() {
    return {
      x: EW.World.spawn.x,
      y: EW.World.spawn.y,
      vx: 0, vy: 0,
      facing: -Math.PI / 2,   // aim angle, radians
      moveAngle: -Math.PI / 2,
      moving: false,
      health: CFG.PLAYER_MAX_HEALTH,
      hunger: CFG.PLAYER_MAX_HUNGER,
      inv: { wood: 0, stone: 0, berries: 0, meat: 0, cooked: 0, spear: 0, torch: 0 },
      selected: 0,            // hotbar slot: 0 axe, 1 spear, 2 torch, 3 berries
      swing: 0,               // swing animation timer (seconds left)
      swingAngle: 0,
      hurtFlash: 0,
      steps: 0,
      hasAxe: true,
    };
  }

  function reset() { p = fresh(); return p; }

  function state() { return p; }

  function hasSpear() { return p.inv.spear > 0; }
  function hasTorch() { return p.inv.torch > 0; }

  function weapon() {
    if (p.selected === 1 && hasSpear()) return { name: 'spear', damage: CFG.SPEAR_DAMAGE, reach: CFG.SPEAR_REACH };
    return { name: 'axe', damage: CFG.AXE_DAMAGE, reach: CFG.AXE_REACH };
  }

  function move(dt, input, timeScale) {
    var ix = 0, iy = 0;
    if (input.left) ix -= 1;
    if (input.right) ix += 1;
    if (input.up) iy -= 1;
    if (input.down) iy += 1;
    var len = Math.sqrt(ix * ix + iy * iy);
    p.moving = len > 0;
    if (len > 0) {
      ix /= len; iy /= len;
      p.moveAngle = Math.atan2(iy, ix);
      var speed = CFG.PLAYER_SPEED;
      var nx = p.x + ix * speed * dt;
      var ny = p.y + iy * dt * speed;
      // Slide along obstacles: try each axis separately.
      if (!EW.World.solidAt(nx, p.y, CFG.PLAYER_RADIUS)) p.x = nx;
      if (!EW.World.solidAt(p.x, ny, CFG.PLAYER_RADIUS)) p.y = ny;
      p.steps += dt * 10;
    }
    // Aim follows the mouse when the mouse has moved; otherwise movement dir.
    if (input.mouseActive) {
      p.facing = Math.atan2(input.mouseWorldY - p.y, input.mouseWorldX - p.x);
    } else if (p.moving) {
      p.facing = p.moveAngle;
    }
    if (p.swing > 0) p.swing -= dt;
    if (p.hurtFlash > 0) p.hurtFlash -= dt;
  }

  function drain(dt, isNight, raining) {
    var rate = isNight ? CFG.HUNGER_DRAIN_NIGHT : CFG.HUNGER_DRAIN_DAY;
    if (raining) rate += CFG.HUNGER_DRAIN_RAIN;
    if (p.moving) rate *= 1.25;
    p.hunger = Math.max(0, p.hunger - rate * dt);
    if (p.hunger <= 0) {
      p.health = Math.max(0, p.health - CFG.STARVE_DAMAGE * dt);
    }
  }

  function regen(dt, nearFire, nearShelter) {
    if (p.hunger > 25 && p.health < CFG.PLAYER_MAX_HEALTH) {
      var rate = 0;
      if (nearFire) rate += CFG.REGEN_NEAR_FIRE;
      if (nearShelter) rate += CFG.REGEN_NEAR_SHELTER;
      p.health = Math.min(CFG.PLAYER_MAX_HEALTH, p.health + rate * dt);
    }
  }

  function hurt(amount) {
    if (p.health <= 0) return;
    p.health = Math.max(0, p.health - amount);
    p.hurtFlash = 0.35;
  }

  function eat() {
    // Best food first: cooked meat, then berries. Raw meat is a last resort.
    if (p.inv.cooked > 0) {
      p.inv.cooked--;
      p.hunger = Math.min(CFG.PLAYER_MAX_HUNGER, p.hunger + CFG.COOKED_FOOD);
      return 'cooked';
    }
    if (p.inv.berries > 0) {
      p.inv.berries--;
      p.hunger = Math.min(CFG.PLAYER_MAX_HUNGER, p.hunger + CFG.BERRY_FOOD);
      return 'berry';
    }
    if (p.inv.meat > 0) {
      p.inv.meat--;
      p.hunger = Math.min(CFG.PLAYER_MAX_HUNGER, p.hunger + CFG.RAW_FOOD);
      p.health = Math.max(1, p.health - 4);
      return 'raw';
    }
    return null;
  }

  function add(item, n) {
    p.inv[item] = (p.inv[item] || 0) + n;
  }

  function count(item) { return p.inv[item] || 0; }

  function isDead() { return p.health <= 0; }

  return {
    reset: reset, state: state, move: move, drain: drain, regen: regen,
    hurt: hurt, eat: eat, add: add, count: count, isDead: isDead,
    weapon: weapon, hasSpear: hasSpear, hasTorch: hasTorch,
  };
})();
