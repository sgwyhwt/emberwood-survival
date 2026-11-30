// Emberwood — screenshot staging: ?shot=day|dusk|night|craft stages a rich,
// honest state of the real game (real state, real renders) for screenshots.
var EW = window.EW || (window.EW = {});

EW.Shots = (function () {
  function nearTrees(player, world, count) {
    // Stand the player next to a tree, a rock and a bush so the scene is busy.
    var best = null;
    for (var i = 0; i < world.trees.length; i++) {
      var t = world.trees[i];
      var hasRock = world.rocks.some(function (r) {
        return Math.hypot(r.x - t.x, r.y - t.y) < 260;
      });
      var hasBush = world.bushes.some(function (b) {
        return Math.hypot(b.x - t.x, b.y - t.y) < 220;
      });
      if (hasRock && hasBush) { best = t; break; }
    }
    if (!best) best = world.trees[0];
    player.x = best.x + 70;
    player.y = best.y + 40;
    player.facing = Math.atan2(best.y - player.y, best.x - player.x);
    return best;
  }

  function stock(player) {
    player.inv.wood = 14;
    player.inv.stone = 9;
    player.inv.berries = 7;
    player.inv.meat = 2;
    player.inv.cooked = 2;
    player.inv.spear = 1;
    player.inv.torch = 1;
  }

  function apply(name, game) {
    var p = EW.Player.state();
    var CFG = EW.CFG;
    if (name === 'day') {
      game.time = 42; // mid-morning
      var tree = nearTrees(p, EW.World, 1);
      stock(p);
      p.swing = CFG.SWING_SECONDS * 0.5;
      p.swingAngle = p.facing;
      p.selected = 0;
      game.demoSwing = true; // keep the axe visibly swinging for the shot
      game.objective = 'Gather 5 wood — build a campfire before nightfall';
    } else if (name === 'dusk') {
      game.time = CFG.DAY_SECONDS - 6; // sunset, last light
      nearTrees(p, EW.World, 1);
      stock(p);
      p.selected = 2; // torch in hand
      EW.Wolves.spawnOne(p, game.day);
      var w = EW.Wolves.list[0];
      if (w) { w.x = p.x + 260; w.y = p.y - 120; }
      game.objective = 'Night is coming — light the torch, reach the fire';
    } else if (name === 'night') {
      game.time = CFG.DAY_SECONDS + 30; // deep night
      nearTrees(p, EW.World, 1);
      stock(p);
      p.selected = 0;
      // campfire already built, player stands in its light
      EW.Crafting.craft('campfire', p);
      p.x = EW.Crafting.campfires[0].x - 90;
      p.y = EW.Crafting.campfires[0].y + 60;
      p.facing = Math.atan2(
        EW.Crafting.campfires[0].y - p.y, EW.Crafting.campfires[0].x - p.x);
      // two wolves pacing at the edge of the light
      EW.Wolves.spawnOne(p, game.day);
      EW.Wolves.spawnOne(p, game.day);
      var f = EW.Crafting.campfires[0];
      EW.Wolves.list.forEach(function (w, i) {
        var a = i === 0 ? -0.6 : 2.4;
        w.x = f.x + Math.cos(a) * (CFG.LIGHT_CAMPFIRE + 30);
        w.y = f.y + Math.sin(a) * (CFG.LIGHT_CAMPFIRE + 30);
      });
      game.objective = 'Hold the fire — wolves circle the light';
    } else if (name === 'craft') {
      game.time = 70; // bright day
      nearTrees(p, EW.World, 1);
      stock(p);
      p.inv.wood = 22;
      p.inv.stone = 12;
      EW.Crafting.craft('campfire', p);
      EW.Crafting.craft('shelter', p);
      var f = EW.Crafting.campfires[0];
      // stage the shelter LEFT of the fire so both structures read at a
      // glance — the craft panel covers the right side of the screen
      var sh = EW.Crafting.shelters[0];
      if (sh) { sh.x = f.x - 175; sh.y = f.y + 30; }
      p.x = f.x - 120;
      p.y = f.y + 80;
      p.facing = Math.atan2(f.y - p.y, f.x - p.x);
      p.swing = CFG.SWING_SECONDS * 0.4;
      p.swingAngle = p.facing;
      game.craftOpen = true;
      game.objective = 'Base built — craft a spear before nightfall';
    }
    game.mode = 'playing';
  }

  function fromURL() {
    try {
      var q = new URLSearchParams(window.location.search);
      return q.get('shot');
    } catch (e) {
      return null;
    }
  }

  return { apply: apply, fromURL: fromURL };
})();
