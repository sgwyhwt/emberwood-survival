// Emberwood — synthesized sound: every effect is built with WebAudio, no files.
var EW = window.EW || (window.EW = {});

EW.Audio = (function () {
  var ctx = null;
  var muted = false;
  var master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch (e) {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    try {
      var t = ctx.currentTime;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* audio is best-effort */ }
  }

  function noise(dur, vol, lowpass) {
    if (!ctx || muted) return;
    try {
      var t = ctx.currentTime;
      var len = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var g = ctx.createGain();
      g.gain.value = vol || 0.25;
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lowpass || 1200;
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t);
    } catch (e) { /* audio is best-effort */ }
  }

  return {
    unlock: ensure,
    toggleMute: function () {
      muted = !muted;
      return muted;
    },
    isMuted: function () { return muted; },
    chop: function () { noise(0.09, 0.4, 900); tone(140, 0.12, 'triangle', 0.25, 70); },
    rock: function () { noise(0.07, 0.35, 2400); tone(320, 0.08, 'square', 0.08, 180); },
    pickup: function () { tone(660, 0.09, 'sine', 0.18, 990); },
    eat: function () { tone(420, 0.1, 'sine', 0.18, 300); tone(540, 0.12, 'sine', 0.14, 360); },
    craft: function () {
      tone(523, 0.12, 'triangle', 0.2);
      setTimeout(function () { tone(659, 0.12, 'triangle', 0.2); }, 90);
      setTimeout(function () { tone(784, 0.2, 'triangle', 0.22); }, 180);
    },
    hurt: function () { tone(160, 0.25, 'sawtooth', 0.25, 60); noise(0.15, 0.2, 500); },
    wolfDie: function () { tone(220, 0.4, 'sawtooth', 0.18, 50); },
    growl: function () { tone(70, 0.7, 'sawtooth', 0.12, 55); tone(95, 0.6, 'sawtooth', 0.08, 60); },
    nightSting: function () { tone(196, 0.5, 'sine', 0.16, 185); tone(147, 0.7, 'sine', 0.14, 138); },
    dawnSting: function () { tone(262, 0.4, 'sine', 0.16, 392); tone(330, 0.5, 'sine', 0.14, 494); },
    fire: function () { noise(0.25, 0.06, 700); },
    denied: function () { tone(180, 0.15, 'square', 0.12, 140); },
  };
})();
