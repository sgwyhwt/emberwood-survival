// Emberwood — seeded random numbers (mulberry32) so the forest is stable per load.
var EW = window.EW || (window.EW = {});

EW.RNG = (function () {
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var rng = mulberry32(EW.CFG.SEED);

  return {
    reset: function (seed) { rng = mulberry32(seed); },
    next: function () { return rng(); },
    range: function (min, max) { return min + rng() * (max - min); },
    int: function (min, max) { return Math.floor(min + rng() * (max - min + 1)); },
    pick: function (arr) { return arr[Math.floor(rng() * arr.length)]; },
    chance: function (p) { return rng() < p; },
  };
})();
