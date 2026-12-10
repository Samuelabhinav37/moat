/* Kai's costumes, picked on the welcome page and worn everywhere Kai is
   (popup, Home). Each draws in Kai's head units
   (viewBox 0 0 1000 968.6: eyes centred at x 343 / 655, y 443; mouth at y 664).
   P is a unique id prefix so gradients don't clash between Kais on one page. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var sh = function (P) { return '<filter id="' + P + 'sh" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#000" flood-opacity=".4"/></filter>'; };
  var grad = function (id, a, b, c) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient>'; };
  var star = function (x, y, r, f) { var p = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p.push((x + Math.cos(a) * rr).toFixed(0) + ' ' + (y + Math.sin(a) * rr).toFixed(0)); } return '<path d="M' + p.join(' L') + 'Z" fill="' + f + '"/>'; };
  var C = {
    pirate: function (P) {
      return '<defs>' + sh(P) + grad(P + 'h', '#3a3a40', '#151518', '#050506') + '</defs><g filter="url(#' + P + 'sh)">' +
        '<path d="M170 170 C180 -150 820 -150 830 170Z" fill="url(#' + P + 'h)"/>' +
        '<path d="M-90 60 Q120 240 500 150 Q880 240 1090 60 Q1040 280 500 250 Q-40 280 -90 60Z" fill="url(#' + P + 'h)"/>' +
        '<path d="M-90 60 Q120 240 500 150 Q880 240 1090 60" fill="none" stroke="#d4a73a" stroke-width="18" stroke-linecap="round"/>' +
        '<g transform="translate(500 20)"><path d="M-60 40 L60 -40 M-60 -40 L60 40" stroke="#f2efe6" stroke-width="22" stroke-linecap="round"/><circle cy="-10" r="52" fill="#f2efe6"/><rect x="-30" y="22" width="60" height="34" rx="8" fill="#f2efe6"/><circle cx="-20" cy="-12" r="14" fill="#111"/><circle cx="20" cy="-12" r="14" fill="#111"/></g>' +
        '<path d="M-20 250 L1020 640" stroke="#111" stroke-width="24" stroke-linecap="round"/>' +
        '<ellipse cx="655" cy="452" rx="138" ry="124" fill="#0c0c0e"/><ellipse cx="620" cy="410" rx="50" ry="26" fill="#fff" opacity=".1"/>' +
        '</g>';
    },
    king: function (P) {
      return '<defs>' + sh(P) + '<linearGradient id="' + P + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a8"/><stop offset=".45" stop-color="#e0b04a"/><stop offset=".75" stop-color="#a87821"/><stop offset="1" stop-color="#f1cf72"/></linearGradient></defs><g filter="url(#' + P + 'sh)">' +
        '<path d="M150 190 L100 -180 L320 20 L500 -260 L680 20 L900 -180 L850 190Z" fill="#7a1022"/>' +
        '<path d="M150 190 L100 -180 L320 20 L500 -260 L680 20 L900 -180 L850 190Z" fill="none" stroke="url(#' + P + 'g)" stroke-width="40" stroke-linejoin="round"/>' +
        '<rect x="110" y="110" width="780" height="120" rx="24" fill="url(#' + P + 'g)"/>' +
        '<circle cx="100" cy="-190" r="34" fill="url(#' + P + 'g)"/><circle cx="500" cy="-272" r="38" fill="url(#' + P + 'g)"/><circle cx="900" cy="-190" r="34" fill="url(#' + P + 'g)"/>' +
        '<ellipse cx="300" cy="170" rx="34" ry="30" fill="#2a6de0"/><ellipse cx="500" cy="170" rx="40" ry="34" fill="#d61f3c"/><ellipse cx="700" cy="170" rx="34" ry="30" fill="#18a05a"/>' +
        '<path d="M140 132 H860" stroke="#fff" stroke-opacity=".45" stroke-width="8" stroke-linecap="round"/>' +
        '</g>';
    },
    detective: function (P) {
      return '<defs>' + sh(P) + '<pattern id="' + P + 'ck" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#94754d"/><rect width="60" height="16" fill="#6e5434" opacity=".6"/><rect width="16" height="60" fill="#6e5434" opacity=".6"/></pattern></defs><g filter="url(#' + P + 'sh)">' +
        '<path d="M70 190 C70 -170 930 -170 930 190Z" fill="url(#' + P + 'ck)"/>' +
        '<path d="M500 -140 V190" stroke="#4e3a22" stroke-width="10" opacity=".5"/>' +
        '<path d="M60 170 Q500 250 940 170 Q980 240 500 290 Q20 240 60 170Z" fill="#5e4528"/>' +
        '<path d="M440 -150 Q500 -210 560 -150 Q500 -130 440 -150Z" fill="#5e4528"/><circle cx="500" cy="-150" r="22" fill="#4e3a22"/>' +
        '<g transform="rotate(-30 960 760)"><rect x="935" y="870" width="54" height="210" rx="26" fill="#4a2f1c"/><circle cx="962" cy="760" r="120" fill="#cfe3ff" fill-opacity=".22" stroke="#c99a46" stroke-width="28"/><path d="M905 720 Q930 680 975 672" stroke="#fff" stroke-opacity=".6" stroke-width="12" fill="none" stroke-linecap="round"/></g>' +
        '</g>';
    },
    chef: function (P) {
      return '<defs>' + sh(P) + '<radialGradient id="' + P + 'w" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#eeeef0"/><stop offset="1" stop-color="#c8cad0"/></radialGradient></defs><g filter="url(#' + P + 'sh)">' +
        '<circle cx="290" cy="-110" r="170" fill="url(#' + P + 'w)"/><circle cx="710" cy="-110" r="170" fill="url(#' + P + 'w)"/><circle cx="500" cy="-200" r="210" fill="url(#' + P + 'w)"/>' +
        '<rect x="200" y="-60" width="600" height="250" rx="36" fill="url(#' + P + 'w)"/>' +
        '<path d="M330 -30 V170 M500 -30 V170 M670 -30 V170" stroke="#b9bcc4" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="M500 610 C440 560 340 560 300 620 C280 650 240 660 220 630 C250 700 380 700 500 640 C620 700 750 700 780 630 C760 660 720 650 700 620 C660 560 560 560 500 610Z" fill="#3b2a1e"/>' +
        '</g>';
    },
    wizard: function (P) {
      return '<defs>' + sh(P) + grad(P + 'p', '#7a64d8', '#4b3a9a', '#2c2160') + '</defs><g filter="url(#' + P + 'sh)">' +
        '<path d="M150 170 Q330 -200 520 -560 Q600 -600 640 -540 Q560 -500 600 -300 Q680 -60 850 170Z" fill="url(#' + P + 'p)"/>' +
        '<ellipse cx="500" cy="180" rx="560" ry="80" fill="#3b2c80"/>' +
        star(400, -80, 50, '#ffe27a') + star(580, -280, 36, '#ffe27a') + star(330, 70, 28, '#ffe27a') + star(660, 40, 40, '#ffe27a') +
        '<path d="M250 110 Q500 160 750 110" stroke="#ffe27a" stroke-width="16" fill="none" stroke-linecap="round" opacity=".8"/>' +
        '</g>';
    },
    cowboy: function (P) {
      return '<defs>' + sh(P) + grad(P + 'b', '#b07a44', '#8b5a2b', '#5a3816') + '</defs><g filter="url(#' + P + 'sh)">' +
        '<path d="M210 150 C200 -230 390 -130 500 -190 C610 -130 800 -230 790 150Z" fill="url(#' + P + 'b)"/>' +
        '<path d="M500 -180 Q470 -60 500 40" stroke="#5a3816" stroke-width="14" fill="none" opacity=".6"/>' +
        '<rect x="205" y="70" width="590" height="70" fill="#2e1d0d"/>' +
        '<path d="M-150 40 Q-110 220 500 200 Q1110 220 1150 40 Q1120 290 500 290 Q-120 290 -150 40Z" fill="url(#' + P + 'b)"/>' +
        star(500, 105, 26, '#e0b04a') +
        '</g>';
    },
    astronaut: function (P) {
      return '<defs>' + sh(P) + '<radialGradient id="' + P + 'gl" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#bcd8ff" stop-opacity=".08"/><stop offset="1" stop-color="#9cc0f0" stop-opacity=".2"/></radialGradient></defs>' +
        '<circle cx="500" cy="470" r="700" fill="url(#' + P + 'gl)" stroke="#e8ecf2" stroke-width="34"/>' +
        '<path d="M-60 180 A620 620 0 0 1 260 -150" stroke="#fff" stroke-opacity=".55" stroke-width="26" fill="none" stroke-linecap="round"/>' +
        '<g filter="url(#' + P + 'sh)"><path d="M-120 1010 Q500 1180 1120 1010 L1100 1130 Q500 1280 -100 1130Z" fill="#dfe3ea"/><rect x="420" y="1090" width="160" height="70" rx="14" fill="#2a6de0"/><rect x="250" y="1080" width="60" height="60" rx="10" fill="#d61f3c"/></g>';
    },
    ninja: function (P) {
      return '<defs>' + sh(P) + grad(P + 'm', '#e6eaef', '#9aa3ad', '#5d656f') + '</defs><g filter="url(#' + P + 'sh)">' +
        '<path d="M1000 170 C1120 160 1180 260 1260 240 C1200 330 1110 260 1010 260 Z" fill="#141416"/><path d="M1000 210 C1110 260 1140 380 1230 400 C1150 450 1090 340 1000 280Z" fill="#141416"/>' +
        '<rect x="-30" y="130" width="1060" height="150" rx="40" fill="#141416"/>' +
        '<rect x="370" y="140" width="260" height="130" rx="18" fill="url(#' + P + 'm)"/>' +
        '<path d="M440 205 H560 M500 160 V250" stroke="#3a4048" stroke-width="14" stroke-linecap="round"/>' +
        '</g>';
    },
    hero: function (P) {
      return '<defs>' + sh(P) + grad(P + 'r', '#ff5a52', '#d9322e', '#9c1a1a') + '</defs><g filter="url(#' + P + 'sh)">' +
        '<path fill-rule="evenodd" fill="url(#' + P + 'r)" d="M-40 360 Q120 280 340 300 Q500 330 660 300 Q880 280 1040 360 Q1030 520 900 590 Q760 640 650 590 Q560 540 500 600 Q440 540 350 590 Q240 640 100 590 Q-30 520 -40 360Z M250 445 a95 92 0 1 0 190 0 a95 92 0 1 0 -190 0Z M560 445 a95 92 0 1 0 190 0 a95 92 0 1 0 -190 0Z"/>' +
        '<path d="M1040 380 Q1160 420 1210 520 Q1120 480 1030 470Z" fill="#9c1a1a"/>' +
        '</g>';
    },
    captain: function (P) {
      return '<defs>' + sh(P) + grad(P + 'w', '#ffffff', '#eceef2', '#c3c7cf') + '</defs><g filter="url(#' + P + 'sh)">' +
        '<path d="M60 120 C80 -150 920 -150 940 120Z" fill="url(#' + P + 'w)"/>' +
        '<rect x="110" y="70" width="780" height="110" rx="20" fill="#14182a"/>' +
        '<path d="M140 170 Q500 300 860 170 Q500 240 140 170Z" fill="#0d1020"/>' +
        '<circle cx="500" cy="60" r="62" fill="#e0b04a"/><path d="M500 25 V100 M470 50 H530 M455 80 Q500 120 545 80" stroke="#14182a" stroke-width="12" fill="none" stroke-linecap="round"/>' +
        '<path d="M150 110 Q500 60 850 110" stroke="#e0b04a" stroke-width="12" fill="none"/>' +
        '</g>';
    },
    viking: function (P) {
      return '<defs>' + sh(P) + grad(P + 'm', '#d4d9df', '#8c939c', '#525861') + grad(P + 'h', '#fbf4e2', '#e9dcbc', '#b9a77d') + '</defs><g filter="url(#' + P + 'sh)">' +
        '<path d="M130 60 C40 40 -60 -60 -90 -260 C-20 -150 90 -110 200 -60Z" fill="url(#' + P + 'h)"/>' +
        '<path d="M870 60 C960 40 1060 -60 1090 -260 C1020 -150 910 -110 800 -60Z" fill="url(#' + P + 'h)"/>' +
        '<path d="M70 200 C70 -170 930 -170 930 200Z" fill="url(#' + P + 'm)"/>' +
        '<path d="M500 -150 V200" stroke="#6b727c" stroke-width="40"/>' +
        '<rect x="50" y="140" width="900" height="80" rx="30" fill="#6b727c"/>' +
        '<g fill="#d4d9df">' + [140, 300, 460, 620, 780, 900].map(function (x) { return '<circle cx="' + (x === 460 ? 500 : x) + '" cy="180" r="14"/>'; }).join('') + '</g>' +
        '</g>';
    },
  };
  window.KAI_COSTUMES = Object.keys(C);
  window.dressKai = function (kai, name) {
    var head = kai.root.querySelector('.kai-head');
    if (kai._costume) { kai._costume.remove(); kai._costume = null; }
    // a hat covers the antenna; the mask and the helmet leave it out
    kai.root.classList.toggle('kai-hatted', !!C[name] && name !== 'hero' && name !== 'astronaut');
    if (!name || !C[name]) return;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'kai-outfit'); svg.setAttribute('viewBox', '0 0 1000 968.6'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = C[name](kai.id + name);
    head.appendChild(svg); kai._costume = svg;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) svg.animate([{ transform: 'translateY(-12%) scale(1.06)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  };
})();
