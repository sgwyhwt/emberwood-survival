// Emberwood — crafting: recipes, placed structures (campfire, shelter) and
// cooking meat at a campfire. Crafting is the answer to the night.
var EW = window.EW || (window.EW = {});

EW.Crafting = (function () {
  var CFG = EW.CFG;
  var campfires = [];  // {x, y, flicker}
  var shelters = [];   // {x, y}
  var cookedFlash = 0;

  function reset() {
    campfires = [];
    shelters = [];
    cookedFlash = 0;
  }

  var RECIPES = [
    {
      id: 'campfire', name: 'Campfire', key: '1',
      cost: CFG.COST_CAMPFIRE,
      desc: 'Light, repels wolves, cooks meat.',
    },
    {
      id: 'shelter', name: 'Shelter', key: '2',
      cost: CFG.COST_SHELTER,
      desc: 'Sleep to skip the night and heal.',
    },
    {
      id: 'spear', name: 'Spear', key: '3',
      cost: CFG.COST_SPEAR,
      desc: 'Longer reach, more damage. Hotbar 2.',
    },
    {
      id: 'torch', name: 'Torch', key: '4',
      cost: CFG.COST_TORCH,
      desc: 'Portable light that follows you.',
    },
  ];

  function canAfford(cost, inv) {
    return (inv.wood || 0) >= (cost.wood || 0) && (inv.stone || 0) >= (cost.stone || 0);
  }

  function pay(cost, inv) {
    inv.wood -= cost.wood || 0;
    inv.stone -= cost.stone || 0;
  }

  function craft(id, player) {
    var recipe = null;
    for (var i = 0; i < RECIPES.length; i++) {
      if (RECIPES[i].id === id) recipe = RECIPES[i];
    }
    if (!recipe) return { ok: false, why: 'Unknown recipe' };
    if (!canAfford(recipe.cost, player.inv)) {
      return { ok: false, why: 'Not enough wood or stone' };
    }
    var px = player.x, py = player.y;
    if (id === 'campfire') {
      if (EW.World.isWaterPx(px + 40, py)) return { ok: false, why: 'Too close to water' };
      pay(recipe.cost, player.inv);
      campfires.push({ x: px + Math.cos(player.facing) * 52, y: py + Math.sin(player.facing) * 52, flicker: Math.random() * 10 });
      return { ok: true, built: 'campfire' };
    }
    if (id === 'shelter') {
      pay(recipe.cost, player.inv);
      shelters.push({ x: px + Math.cos(player.facing) * 64, y: py + Math.sin(player.facing) * 64 });
      return { ok: true, built: 'shelter' };
    }
    if (id === 'spear') {
      pay(recipe.cost, player.inv);
      player.inv.spear = (player.inv.spear || 0) + 1;
      player.selected = 1;
      return { ok: true, built: 'spear' };
    }
    if (id === 'torch') {
      pay(recipe.cost, player.inv);
      player.inv.torch = (player.inv.torch || 0) + 1;
      return { ok: true, built: 'torch' };
    }
    return { ok: false, why: 'Unknown recipe' };
  }

  function nearestFire(x, y) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < campfires.length; i++) {
      var f = campfires[i];
      var d = Math.sqrt((f.x - x) * (f.x - x) + (f.y - y) * (f.y - y));
      if (d < bestD) { bestD = d; best = f; }
    }
    return best;
  }

  function inFireLight(x, y) {
    for (var i = 0; i < campfires.length; i++) {
      var f = campfires[i];
      var d = Math.sqrt((f.x - x) * (f.x - x) + (f.y - y) * (f.y - y));
      if (d < CFG.LIGHT_CAMPFIRE) return true;
    }
    return false;
  }

  function nearShelter(x, y) {
    for (var i = 0; i < shelters.length; i++) {
      var s = shelters[i];
      var d = Math.sqrt((s.x - x) * (s.x - x) + (s.y - y) * (s.y - y));
      if (d < 120) return true;
    }
    return false;
  }

  function nearestShelter(x, y) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < shelters.length; i++) {
      var s = shelters[i];
      var d = Math.sqrt((s.x - x) * (s.x - x) + (s.y - y) * (s.y - y));
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  // Cook all raw meat into cooked meat when standing near a campfire.
  function cook(player) {
    if (player.inv.meat <= 0) return { ok: false, why: 'No raw meat to cook' };
    var f = nearestFire(player.x, player.y);
    if (!f) return { ok: false, why: 'Need to stand near a campfire' };
    var d = Math.sqrt((f.x - player.x) * (f.x - player.x) + (f.y - player.y) * (f.y - player.y));
    if (d > CFG.LIGHT_CAMPFIRE * 0.8) return { ok: false, why: 'Move closer to the fire' };
    var n = player.inv.meat;
    player.inv.meat = 0;
    player.inv.cooked += n;
    cookedFlash = 1.2;
    return { ok: true, n: n };
  }

  function update(dt) {
    if (cookedFlash > 0) cookedFlash -= dt;
    for (var i = 0; i < campfires.length; i++) campfires[i].flicker += dt * 7;
  }

  return {
    reset: reset, craft: craft, cook: cook, update: update,
    canAfford: canAfford,
    nearestFire: nearestFire, inFireLight: inFireLight,
    nearShelter: nearShelter, nearestShelter: nearestShelter,
    RECIPES: RECIPES,
    get campfires() { return campfires; },
    get shelters() { return shelters; },
    get cookedFlash() { return cookedFlash; },
  };
})();
