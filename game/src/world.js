// Emberwood — world generation: a 64x64 tile pine forest with a pond, clearings,
// trees to chop, rocks to mine and berry bushes to pick. Seeded, so every load
// grows the same forest.
var EW = window.EW || (window.EW = {});

EW.World = (function () {
  var CFG = EW.CFG;
  var TILE = CFG.TILE;
  var N = CFG.WORLD_TILES;
  var WORLD_PX = CFG.WORLD_PX;

  var tiles = [];      // 0 grass, 1 water, 2 clearing (lighter grass)
  var grassShade = []; // per-tile brightness jitter, precomputed
  var trees = [];
  var rocks = [];
  var bushes = [];
  var pond = { cx: 0, cy: 0, rx: 0, ry: 0 };
  var clearings = [];
  var spawn = { x: WORLD_PX / 2, y: WORLD_PX / 2 };

  function tileIndex(tx, ty) { return ty * N + tx; }
  function inBounds(tx, ty) { return tx >= 0 && ty >= 0 && tx < N && ty < N; }

  function dist2(ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return dx * dx + dy * dy;
  }

  function generate() {
    EW.RNG.reset(EW.CFG.SEED);
    var R = EW.RNG;
    tiles = new Array(N * N).fill(0);
    grassShade = new Array(N * N);
    trees = []; rocks = []; bushes = []; clearings = [];

    // Pond: an ellipse of water in the north-west quarter.
    pond = { cx: N * 0.30, cy: N * 0.28, rx: N * 0.11, ry: N * 0.085 };
    for (var ty = 0; ty < N; ty++) {
      for (var tx = 0; tx < N; tx++) {
        var ex = (tx - pond.cx) / pond.rx, ey = (ty - pond.cy) / pond.ry;
        if (ex * ex + ey * ey < 1) tiles[tileIndex(tx, ty)] = 1;
        grassShade[tileIndex(tx, ty)] = R.range(-7, 8);
      }
    }

    // Clearings: soft lighter-grass patches where the player spawns and gathers.
    var clearingDefs = [
      { cx: 0.50, cy: 0.52, r: 0.075 },
      { cx: 0.72, cy: 0.30, r: 0.06 },
      { cx: 0.24, cy: 0.66, r: 0.065 },
      { cx: 0.68, cy: 0.74, r: 0.055 },
    ];
    clearingDefs.forEach(function (c) {
      var ccx = c.cx * N, ccy = c.cy * N, cr = c.r * N;
      clearings.push({ tx: ccx, ty: ccy, r: cr });
      for (var ty = 0; ty < N; ty++) {
        for (var tx = 0; tx < N; tx++) {
          if (dist2(tx, ty, ccx, ccy) < cr * cr) tiles[tileIndex(tx, ty)] = 2;
        }
      }
    });

    spawn = { x: 0.50 * WORLD_PX, y: 0.52 * WORLD_PX };

    function farFromPond(tx, ty) {
      var ex = (tx - pond.cx) / pond.rx, ey = (ty - pond.cy) / pond.ry;
      return ex * ex + ey * ey > 1.35;
    }
    function farFromSpawn(tx, ty, minTiles) {
      return dist2(tx, ty, spawn.x / TILE, spawn.y / TILE) > minTiles * minTiles;
    }
    function freeTile(tx, ty) {
      return inBounds(tx, ty) && tiles[tileIndex(tx, ty)] !== 1;
    }

    // Pine trees, denser away from clearings.
    var placed = 0, guard = 0;
    while (placed < 260 && guard < 4000) {
      guard++;
      var tx = R.int(1, N - 2), ty = R.int(1, N - 2);
      if (!freeTile(tx, ty) || !farFromPond(tx, ty)) continue;
      if (!farFromSpawn(tx, ty, 2)) continue;
      var x = tx * TILE + R.range(8, TILE - 8);
      var y = ty * TILE + R.range(8, TILE - 8);
      var clash = trees.some(function (t) { return dist2(t.x, t.y, x, y) < 34 * 34; });
      if (clash) continue;
      trees.push({
        x: x, y: y, hp: CFG.TREE_HP, maxHp: CFG.TREE_HP,
        size: R.range(0.85, 1.25), sway: R.range(0, Math.PI * 2),
        shake: 0, kind: R.pick(['pine', 'pine', 'pine', 'birch']),
      });
      placed++;
    }

    // Rocks, clustered near the pond shore and scattered elsewhere.
    placed = 0; guard = 0;
    while (placed < 64 && guard < 3000) {
      guard++;
      var rx = R.int(1, N - 2), ry = R.int(1, N - 2);
      if (!freeTile(rx, ry) || !farFromSpawn(rx, ry, 3)) continue;
      var x = rx * TILE + R.range(10, TILE - 10);
      var y = ry * TILE + R.range(10, TILE - 10);
      var clash = rocks.some(function (r) { return dist2(r.x, r.y, x, y) < 44 * 44; }) ||
        trees.some(function (t) { return dist2(t.x, t.y, x, y) < 40 * 40; });
      if (clash) continue;
      rocks.push({ x: x, y: y, hp: CFG.ROCK_HP, maxHp: CFG.ROCK_HP, size: R.range(0.8, 1.3), shake: 0 });
      placed++;
    }

    // Berry bushes, mostly at clearing edges.
    placed = 0; guard = 0;
    while (placed < 52 && guard < 3000) {
      guard++;
      var bx = R.int(1, N - 2), by = R.int(1, N - 2);
      if (!freeTile(bx, by) || !farFromPond(bx, by) || !farFromSpawn(bx, by, 2)) continue;
      var x = bx * TILE + R.range(10, TILE - 10);
      var y = by * TILE + R.range(10, TILE - 10);
      var clash = bushes.some(function (b) { return dist2(b.x, b.y, x, y) < 52 * 52; }) ||
        trees.some(function (t) { return dist2(t.x, t.y, x, y) < 38 * 38; });
      if (clash) continue;
      bushes.push({ x: x, y: y, berries: CFG.BUSH_BERRIES, regrow: 0, size: R.range(0.9, 1.2) });
      placed++;
    }
  }

  function tileAtPx(x, y) {
    var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (!inBounds(tx, ty)) return 1; // outside the forest is impassable water
    return tiles[tileIndex(tx, ty)];
  }

  function isWaterPx(x, y) { return tileAtPx(x, y) === 1; }

  function solidAt(x, y, radius) {
    // Water and the world edge block movement; trees and rocks are soft
    // obstacles handled by the caller (they only block the tile centre).
    if (x < radius || y < radius || x > WORLD_PX - radius || y > WORLD_PX - radius) return true;
    return isWaterPx(x, y);
  }

  // Nearest gatherable of a kind within maxDist of (x, y), preferring the one
  // most aligned with the aim direction (ax, ay) when given.
  function nearest(list, x, y, maxDist, ax, ay) {
    var best = null, bestScore = Infinity;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      var d = Math.sqrt(dist2(e.x, e.y, x, y));
      if (d > maxDist) continue;
      var score = d;
      if (ax !== undefined) {
        var dot = ((e.x - x) * ax + (e.y - y) * ay) / (d || 1);
        score = d - dot * 40; // reward entities in the aim direction
      }
      if (score < bestScore) { bestScore = score; best = e; }
    }
    return best;
  }

  function nearestGatherable(x, y, reach, ax, ay) {
    var t = nearest(trees, x, y, reach + 26, ax, ay);
    var r = nearest(rocks, x, y, reach + 24, ax, ay);
    var b = nearest(bushes.filter(function (bb) { return bb.berries > 0; }), x, y, reach + 24, ax, ay);
    var cands = [];
    if (t) cands.push({ kind: 'tree', e: t, d: Math.sqrt(dist2(t.x, t.y, x, y)) });
    if (r) cands.push({ kind: 'rock', e: r, d: Math.sqrt(dist2(r.x, r.y, x, y)) });
    if (b) cands.push({ kind: 'bush', e: b, d: Math.sqrt(dist2(b.x, b.y, x, y)) });
    if (!cands.length) return null;
    cands.sort(function (a, b2) { return a.d - b2.d; });
    return cands[0];
  }

  function removeEntity(list, e) {
    var i = list.indexOf(e);
    if (i >= 0) list.splice(i, 1);
  }

  return {
    generate: generate,
    tileAtPx: tileAtPx,
    isWaterPx: isWaterPx,
    solidAt: solidAt,
    nearestGatherable: nearestGatherable,
    removeEntity: removeEntity,
    get trees() { return trees; },
    get rocks() { return rocks; },
    get bushes() { return bushes; },
    get spawn() { return spawn; },
    get pond() { return pond; },
    get clearings() { return clearings; },
    grassShadeAt: function (tx, ty) {
      if (!inBounds(tx, ty)) return 0;
      return grassShade[tileIndex(tx, ty)];
    },
    tileAt: function (tx, ty) {
      if (!inBounds(tx, ty)) return 1;
      return tiles[tileIndex(tx, ty)];
    },
  };
})();
