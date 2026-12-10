/* MOCKUP COPY of src/ui/kai/kaiExtras.js. Moat's Kai extras: moves for what Moat does, the red cross for "off here"
   and outfits, added on top of kaiLife.js through its two hooks (Kai.proto,
   Kai.addAction). kaiLife.js stays the portfolio's copy. Shapes are in the head's own SVG
   units (1000 x 968.6, the screen is x 65..934, y 69..909), so every outfit
   moves, squashes and tilts with Kai. */
(function () {
  'use strict';
  var K = window.Kai; if (!K || !K.proto) return;
  var NS = 'http://www.w3.org/2000/svg', PI = Math.PI;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var hold = function (p, i, o) { return p < i ? ease(p / i) : p > o ? 1 - ease((p - o) / (1 - o)) : 1; };
  var bump = function (p, a, b) { return p <= a || p >= b ? 0 : Math.sin((p - a) / (b - a) * PI); };

  /* Moves for what Moat does. Like Clawd's states: one small beat per thing
     that happened, never a show. */
  // checking a page: eyes read down the screen while a light line passes
  K.addAction('scan', { dur: 1500, fn: function (p) {
    var h = hold(p, .1, .85);
    return { gy: (-55 + 110 * ease((p - .08) / .8)) * h, gx: 18 * Math.sin(p * PI * 3) * h, mood: 'focused' };
  } });
  // caught something: a quick dart of the eyes, a small pounce, then pleased
  K.addAction('catch', { dur: 1000, kick: 16, fn: function (p) {
    var dart = hold(p, .08, .32), pounce = bump(p, .3, .62), settle = bump(p, .6, .9);
    return { gx: 70 * dart, rot: 5 * dart - 3 * pounce, dy: -.05 * pounce + .01 * settle, sx: 1 - .03 * pounce + .04 * settle, sy: 1 + .05 * pounce - .05 * settle, mood: p < .32 ? 'focused' : 'happy' };
  } });
  // turned off here: a little sigh downward
  K.addAction('powerDown', { dur: 900, fn: function (p) {
    var s = hold(p, .3, .7);
    return { dy: .02 * s, sy: 1 - .04 * s, sx: 1 + .02 * s, ant: -18 * s };
  } });

  K.proto.scanPage = function () {
    var svg = this.face, id = this.id;
    if (!this._scan) {
      var defs = svg.querySelector('defs');
      var g = document.createElementNS(NS, 'linearGradient'); g.id = id + 'scanG'; g.setAttribute('x1', 0); g.setAttribute('y1', 0); g.setAttribute('x2', 0); g.setAttribute('y2', 1);
      [[0, 0], [.5, .55], [1, 0]].forEach(function (s) { var st = document.createElementNS(NS, 'stop'); st.setAttribute('offset', s[0]); st.setAttribute('stop-color', '#dfe8ff'); st.setAttribute('stop-opacity', s[1]); g.appendChild(st); });
      defs.appendChild(g);
      var wrap = document.createElementNS(NS, 'g'); wrap.setAttribute('clip-path', 'url(#' + id + 'scr)');
      var r = document.createElementNS(NS, 'rect'); r.setAttribute('x', 65); r.setAttribute('y', 20); r.setAttribute('width', 869); r.setAttribute('height', 60); r.setAttribute('fill', 'url(#' + id + 'scanG)');
      wrap.appendChild(r); svg.appendChild(wrap); this._scan = r;
    }
    this._scan.animate([{ transform: 'translateY(0)', opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { transform: 'translateY(880px)', opacity: 0 }], { duration: 1400, easing: 'cubic-bezier(.5,0,.3,1)' });
    this.do('scan');
  };

  /* Off here: the eyes and mouth fade out and a red cross comes up on the
     screen, like a display that says "not here". */
  K.proto.setOff = function (on) {
    on = !!on; if (this._off === on) return; var was = this._off; this._off = on;
    if (!this._x) {
      var svg = this.face, id = this.id;
      var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'kai-x'); g.setAttribute('filter', 'url(#' + id + 'glow)');
      [45, -45].forEach(function (a) {
        var r = document.createElementNS(NS, 'rect');
        r.setAttribute('x', 500 - 150); r.setAttribute('y', 489 - 27); r.setAttribute('width', 300); r.setAttribute('height', 54); r.setAttribute('rx', 27);
        r.setAttribute('transform', 'rotate(' + a + ' 500 489)'); g.appendChild(r);
      });
      svg.appendChild(g); this._x = g;
    }
    this.root.classList.toggle('kai-off', on);
    if (on) { this.setMood('neutral'); this.do('powerDown'); } else if (was) { this.setMood('happy', 1500); this.do('hop'); }
  };

  /* Outfits. Each returns SVG markup in head units; P is a unique id prefix. */
  var shadow = function (P, dy, sd, op) { return '<filter id="' + P + 'sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="' + dy + '" stdDeviation="' + sd + '" flood-color="#000" flood-opacity="' + op + '"/></filter>'; };
  var fluff = function (P, scale) { return '<filter id="' + P + 'fl" x="-15%" y="-25%" width="130%" height="150%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="' + scale + '" xChannelSelector="R" yChannelSelector="G"/></filter>'; };
  var OUTFITS = {
    sunglasses: function (P) {
      var lens = function (x) { return '<rect x="' + x + '" y="352" width="290" height="206" rx="70"/>'; };
      return '<defs>' + shadow(P, 16, 14, .4) +
        '<linearGradient id="' + P + 'lens" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4150"/><stop offset=".5" stop-color="#0c0e14"/><stop offset="1" stop-color="#1c2230"/></linearGradient>' +
        '<linearGradient id="' + P + 'fr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4e57"/><stop offset=".22" stop-color="#16171b"/><stop offset="1" stop-color="#040405"/></linearGradient>' +
        '<clipPath id="' + P + 'lc">' + lens(196) + lens(514) + '</clipPath></defs>' +
        '<g filter="url(#' + P + 'sh)">' +
        '<rect x="-8" y="388" width="226" height="36" rx="18" fill="url(#' + P + 'fr)"/><rect x="782" y="388" width="226" height="36" rx="18" fill="url(#' + P + 'fr)"/>' +
        '<path d="M478 404 Q500 380 522 404" fill="none" stroke="url(#' + P + 'fr)" stroke-width="30" stroke-linecap="round"/>' +
        '<g fill="url(#' + P + 'lens)" fill-opacity=".93" stroke="url(#' + P + 'fr)" stroke-width="30">' + lens(196) + lens(514) + '</g>' +
        '<g clip-path="url(#' + P + 'lc)" fill="#fff"><path d="M230 560 L330 340 L380 340 L280 560Z" opacity=".16"/><path d="M300 560 L400 340 L420 340 L320 560Z" opacity=".1"/><path d="M548 560 L648 340 L698 340 L598 560Z" opacity=".16"/><path d="M618 560 L718 340 L738 340 L638 560Z" opacity=".1"/></g>' +
        '<path d="M232 340 H448 M550 340 H766" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>' +
        '</g>';
    },
    glasses: function (P) {
      var ring = function (cx) { return '<circle cx="' + cx + '" cy="446" r="138"/>'; };
      return '<defs>' + shadow(P, 12, 10, .35) +
        '<linearGradient id="' + P + 'gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e2b0"/><stop offset=".45" stop-color="#c79a4b"/><stop offset=".7" stop-color="#8a6326"/><stop offset="1" stop-color="#e9c97f"/></linearGradient>' +
        '<clipPath id="' + P + 'lc">' + ring(343) + ring(657) + '</clipPath></defs>' +
        '<g filter="url(#' + P + 'sh)">' +
        '<g clip-path="url(#' + P + 'lc)"><rect x="190" y="300" width="620" height="300" fill="#bcd3ff" opacity=".07"/><path d="M220 560 L330 300 L370 300 L260 560Z M534 560 L644 300 L684 300 L574 560Z" fill="#fff" opacity=".14"/></g>' +
        '<g fill="none" stroke="url(#' + P + 'gold)" stroke-width="16">' + ring(343) + ring(657) + '<path d="M478 430 Q500 404 522 430"/><path d="M206 420 H-4 M794 420 H1004" stroke-linecap="round"/></g>' +
        '</g>';
    },
    beanie: function (P) {
      return '<defs>' + shadow(P, 20, 16, .35) +
        '<radialGradient id="' + P + 'wool" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#f3eee6"/><stop offset=".6" stop-color="#d9d1c3"/><stop offset="1" stop-color="#b6ab97"/></radialGradient>' +
        '<linearGradient id="' + P + 'cuff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ece6db"/><stop offset=".55" stop-color="#d5ccbc"/><stop offset="1" stop-color="#aea38e"/></linearGradient>' +
        '<pattern id="' + P + 'knit" width="34" height="26" patternUnits="userSpaceOnUse"><path d="M2 2 L17 22 L32 2" fill="none" stroke="#7d725e" stroke-opacity=".22" stroke-width="5" stroke-linecap="round"/></pattern>' +
        '<pattern id="' + P + 'rib" width="30" height="30" patternUnits="userSpaceOnUse"><rect x="0" width="12" height="30" fill="#6f6553" opacity=".16"/></pattern>' +
        '<clipPath id="' + P + 'dome"><path d="M40 200 C40 -50 230 -235 500 -235 C770 -235 960 -50 960 200Z"/></clipPath></defs>' +
        '<g filter="url(#' + P + 'sh)">' +
        '<path d="M40 200 C40 -50 230 -235 500 -235 C770 -235 960 -50 960 200Z" fill="url(#' + P + 'wool)"/>' +
        '<rect x="-20" y="-260" width="1040" height="470" fill="url(#' + P + 'knit)" clip-path="url(#' + P + 'dome)"/>' +
        '<ellipse cx="500" cy="-226" rx="30" ry="10" fill="#6f6553" opacity=".5"/>' +
        '<rect x="-14" y="96" width="1028" height="158" rx="72" fill="url(#' + P + 'cuff)"/>' +
        '<rect x="-14" y="96" width="1028" height="158" rx="72" fill="url(#' + P + 'rib)"/>' +
        '<path d="M60 112 H940" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"/>' +
        '</g>';
    },
    headphones: function (P) {
      var cup = function (x, flip) {
        return '<g transform="translate(' + x + ' 0)' + (flip ? ' scale(-1 1)' : '') + '">' +
          '<rect x="30" y="318" width="54" height="300" rx="27" fill="#2b2e36"/>' +
          '<rect x="-96" y="292" width="150" height="352" rx="72" fill="url(#' + P + 'cup)"/>' +
          '<ellipse cx="-40" cy="350" rx="34" ry="20" fill="#fff" opacity=".22"/>' +
          '<rect x="-96" y="292" width="150" height="352" rx="72" fill="none" stroke="#5a5f6a" stroke-opacity=".6" stroke-width="4"/></g>';
      };
      return '<defs>' + shadow(P, 18, 16, .4) +
        '<radialGradient id="' + P + 'cup" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#5b606b"/><stop offset=".35" stop-color="#1c1e24"/><stop offset="1" stop-color="#050506"/></radialGradient>' +
        '<linearGradient id="' + P + 'band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b505a"/><stop offset=".4" stop-color="#17191e"/><stop offset="1" stop-color="#050506"/></linearGradient></defs>' +
        '<g filter="url(#' + P + 'sh)">' +
        '<path d="M-22 400 C-22 -40 220 -190 500 -190 C780 -190 1022 -40 1022 400" fill="none" stroke="url(#' + P + 'band)" stroke-width="58" stroke-linecap="round"/>' +
        '<path d="M10 300 C30 -20 240 -165 500 -165 C760 -165 970 -20 990 300" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="7" stroke-linecap="round"/>' +
        cup(0, false) + cup(1000, true) + '</g>';
    },
    party: function (P) {
      return '<defs>' + shadow(P, 14, 12, .35) + fluff(P, 22) +
        '<pattern id="' + P + 'st" width="90" height="90" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)"><rect width="90" height="90" fill="#f5f5f3"/><rect width="44" height="90" fill="#111214"/></pattern>' +
        '<linearGradient id="' + P + 'shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient></defs>' +
        '<g filter="url(#' + P + 'sh)" transform="rotate(-16 300 80)">' +
        '<path d="M110 86 L300 -430 L490 86 Q300 140 110 86Z" fill="url(#' + P + 'st)"/>' +
        '<path d="M110 86 L300 -430 L490 86 Q300 140 110 86Z" fill="url(#' + P + 'shade)"/>' +
        '<path d="M102 82 Q300 148 498 82" fill="none" stroke="#f5f5f3" stroke-width="34" stroke-linecap="round" filter="url(#' + P + 'fl)"/>' +
        '<circle cx="300" cy="-440" r="58" fill="#fafaf8" filter="url(#' + P + 'fl)"/>' +
        '</g>';
    },
    santa: function (P) {
      return '<defs>' + shadow(P, 18, 16, .38) + fluff(P, 30) +
        '<radialGradient id="' + P + 'red" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#e2413b"/><stop offset=".55" stop-color="#b3182a"/><stop offset="1" stop-color="#7a0d1c"/></radialGradient>' +
        '<radialGradient id="' + P + 'fur" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#eeeef0"/><stop offset="1" stop-color="#c9cbd1"/></radialGradient></defs>' +
        '<g filter="url(#' + P + 'sh)">' +
        '<path d="M50 150 C60 -110 290 -262 540 -236 C760 -212 920 -60 1010 150 C1040 220 1066 270 1092 310 L1030 318 C1000 270 966 214 930 176 Z" fill="url(#' + P + 'red)"/>' +
        '<path d="M620 -210 C780 -150 900 -10 980 170" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="40" stroke-linecap="round"/>' +
        '<path d="M300 -170 C380 -220 470 -236 540 -232" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="16" stroke-linecap="round"/>' +
        '<rect x="-24" y="92" width="1048" height="164" rx="82" fill="url(#' + P + 'fur)" filter="url(#' + P + 'fl)"/>' +
        '<circle cx="1068" cy="328" r="70" fill="url(#' + P + 'fur)" filter="url(#' + P + 'fl)"/>' +
        '</g>';
    },
  };
  K.OUTFITS = Object.keys(OUTFITS);
  K.proto.wear = function (name) {
    var head = this.root.querySelector('.kai-head');
    if (this._outfit) { this._outfit.remove(); this._outfit = null; }
    if (!name || !OUTFITS[name]) return;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'kai-outfit'); svg.setAttribute('viewBox', '0 0 1000 968.6'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = OUTFITS[name](this.id + name);
    head.appendChild(svg); this._outfit = svg;
    svg.animate([{ transform: 'translateY(-14%) scale(1.06)', opacity: 0, filter: 'blur(6px)' }, { transform: 'none', opacity: 1, filter: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  };
})();
