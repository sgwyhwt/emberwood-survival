// Emberwood — keyboard and mouse state, plus click events the game consumes.
var EW = window.EW || (window.EW = {});

EW.Input = (function () {
  var keys = {};
  var mouse = { x: 0, y: 0, worldX: 0, worldY: 0, active: false, down: false };
  var clickQueue = [];   // {x, y} canvas coords, consumed by main.js
  var keyQueue = [];     // single-press keys, consumed by main.js

  function key(e) {
    return (e.key || '').toLowerCase();
  }

  function attach(canvas) {
    window.addEventListener('keydown', function (e) {
      var k = key(e);
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
      if (!keys[k]) keyQueue.push(k);
      keys[k] = true;
    });
    window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      mouse.active = true;
    });
    canvas.addEventListener('mousedown', function (e) {
      mouse.down = true;
      EW.Audio.unlock();
    });
    window.addEventListener('mouseup', function () { mouse.down = false; });
    canvas.addEventListener('click', function (e) {
      var r = canvas.getBoundingClientRect();
      var x = (e.clientX - r.left) * (canvas.width / r.width);
      var y = (e.clientY - r.top) * (canvas.height / r.height);
      clickQueue.push({ x: x, y: y });
      EW.Audio.unlock();
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function state() {
    return {
      left: !!(keys['a'] || keys['arrowleft']),
      right: !!(keys['d'] || keys['arrowright']),
      up: !!(keys['w'] || keys['arrowup']),
      down: !!(keys['s'] || keys['arrowdown']),
      mouseWorldX: mouse.worldX,
      mouseWorldY: mouse.worldY,
      mouseActive: mouse.active,
      mouseDown: mouse.down,
      mouseX: mouse.x,
      mouseY: mouse.y,
    };
  }

  return {
    attach: attach,
    state: state,
    setMouseWorld: function (wx, wy) { mouse.worldX = wx; mouse.worldY = wy; },
    takeClicks: function () { var c = clickQueue; clickQueue = []; return c; },
    takeKeys: function () { var k = keyQueue; keyQueue = []; return k; },
    isDown: function (k) { return !!keys[k]; },
  };
})();
