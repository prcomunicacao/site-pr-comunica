/* PR Comunica: o fio e os movimentos da página */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var temGsap = !!(window.gsap && window.ScrollTrigger);
  window.fioPronto = true;

  /* ---------- Menu ---------- */
  var topo = document.getElementById('topo');
  var abrir = topo.querySelector('.topo-abrir');
  var menuCel = document.getElementById('menu-celular');
  function fecharMenu(voltarFoco) {
    menuCel.hidden = true;
    abrir.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (voltarFoco) abrir.focus();
  }
  abrir.addEventListener('click', function () {
    if (abrir.getAttribute('aria-expanded') === 'true') { fecharMenu(false); return; }
    menuCel.hidden = false;
    abrir.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    menuCel.querySelector('a').focus();
  });
  menuCel.addEventListener('click', function (e) { if (e.target.closest('a')) fecharMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menuCel.hidden) fecharMenu(true); });
  // Toque fora do painel fecha o menu
  document.addEventListener('click', function (e) {
    if (!menuCel.hidden && !menuCel.contains(e.target) && !abrir.contains(e.target)) fecharMenu(false);
  });

  function marcarTopo() { topo.classList.toggle('rolado', window.scrollY > 24); }
  window.addEventListener('scroll', marcarTopo, { passive: true });
  marcarTopo();

  /* ---------- Modo da galeria ---------- */
  var empresa = document.getElementById('empresa');
  var trilho = empresa.querySelector('.trilho');
  function modoGaleria() {
    if (reduzido || !temGsap) return 'lista';
    var w = window.innerWidth, h = window.innerHeight;
    if (w >= 1024 && h >= 600) return 'galeria';
    return 'lista';
  }
  function aplicarModo() {
    var m = modoGaleria();
    empresa.classList.remove('modo-galeria', 'modo-deslizar', 'modo-lista');
    empresa.classList.add('modo-' + m);
    return m;
  }
  var modo = aplicarModo();

  // Linha do tempo no celular
  var linhaTempo = empresa.querySelector('.linha-tempo span');
  trilho.addEventListener('scroll', function () {
    if (modo !== 'deslizar') return;
    var max = trilho.scrollWidth - trilho.clientWidth;
    var p = max > 0 ? trilho.scrollLeft / max : 1;
    linhaTempo.style.transform = 'scaleX(' + (0.25 + 0.75 * p) + ')';
  }, { passive: true });

  if (!temGsap) { doc.classList.remove('js'); return; }

  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);

  /* ---------- Rolagem suave (só computador) ---------- */
  var lenis = null;
  if (!reduzido && window.Lenis && window.matchMedia('(pointer: fine)').matches && window.innerWidth >= 1024) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
    doc.classList.add('lenis');
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  var navegando = false, navTimer = null, deslizando = false;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    var alvo = id === '#inicio' ? document.body : document.querySelector(id);
    if (!alvo) return;
    e.preventDefault();
    navegando = true; clearTimeout(navTimer); navTimer = setTimeout(function () { navegando = false; }, 1800);
    if (lenis) lenis.scrollTo(id === '#inicio' ? 0 : alvo, { offset: id === '#empresa' && modo === 'galeria' ? 0 : -8 });
    else alvo.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth' });
    var foco = id === '#inicio' ? document.querySelector('h1') : alvo;
    if (foco) { foco.setAttribute('tabindex', '-1'); foco.focus({ preventScroll: true }); }
  });

  /* ---------- Geometria ---------- */
  function rel(el, ref) {
    var x = 0, y = 0, e = el;
    while (e && e !== ref) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight, r: x + el.offsetWidth, b: y + el.offsetHeight, cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2 };
  }
  function n(v) { return Math.round(v * 10) / 10; }
  // O fio só desce: de ponto em ponto, com curvas verticais (como no DCC)
  function descer(p) {
    var d = 'M' + n(p[0][0]) + ' ' + n(p[0][1]);
    for (var i = 1; i < p.length; i++) {
      var x0 = p[i - 1][0], y0 = p[i - 1][1], x = p[i][0], y = p[i][1];
      var m = (y - y0) * (Math.abs(x - x0) > (y - y0) * 2.5 ? 0.8 : 0.5);
      d += 'C' + n(x0) + ' ' + n(y0 + m) + ' ' + n(x) + ' ' + n(y - m) + ' ' + n(x) + ' ' + n(y);
    }
    return d;
  }
  // Laço do DCC: uma volta, a partir de (x,y), abrindo para o lado indicado (1 direita, -1 esquerda)
  function laco(u, lado) {
    var k = lado;
    return 'c0 ' + n(1.1 * u) + ' ' + n(0.5 * u * k) + ' ' + n(1.5 * u) + ' ' + n(1.1 * u * k) + ' ' + n(1.5 * u) +
      'c' + n(0.7 * u * k) + ' 0 ' + n(1.1 * u * k) + ' ' + n(-0.5 * u) + ' ' + n(1.1 * u * k) + ' ' + n(-1.1 * u) +
      'c0 ' + n(-0.7 * u) + ' ' + n(-0.5 * u * k) + ' ' + n(-1.1 * u) + ' ' + n(-1.1 * u * k) + ' ' + n(-1.1 * u) +
      'c' + n(-0.9 * u * k) + ' 0 ' + n(-1.3 * u * k) + ' ' + n(0.9 * u) + ' ' + n(-1.3 * u * k) + ' ' + n(2.2 * u);
  }
  function ajustar(svg, box) { svg.setAttribute('viewBox', '0 0 ' + box.offsetWidth + ' ' + box.offsetHeight); }
  function grande() { return window.innerWidth >= 900; }

  /* ---------- Os trechos do fio ---------- */
  var marca = document.getElementById('marca');
  var convite = document.getElementById('convite');
  var palco = empresa.querySelector('.empresa-palco');

  function tracarMarca() {
    var sec = marca, svg = sec.querySelector('.fio');
    var cab = rel(sec.querySelector('.marca-cabeca .titulo'), sec);
    var A = rel(sec.querySelector('.janela-dcc'), sec), B = rel(sec.querySelector('.janela-mar'), sec);
    var y0 = rel(sec.querySelector('.marca-cabeca'), sec).b + 1, tronco, ra = '', rb, nA, nB;
    if (grande()) {
      var topoJ = Math.min(A.y, B.y), sy = y0 + (topoJ - y0) * 0.42;
      tronco = descer([[cab.cx, y0], [cab.cx, sy]]);
      ra = descer([[cab.cx, sy], [A.cx, topoJ - 16]]);
      rb = descer([[cab.cx, sy], [B.cx, topoJ - 16]]);
      nA = [A.cx, topoJ - 16]; nB = [B.cx, topoJ - 16];
    } else {
      tronco = descer([[cab.cx, y0], [A.cx, A.y - 16]]);
      rb = descer([[A.cx, A.b + 1], [B.cx, B.y - 16]]);
      nA = [A.cx, A.y - 16]; nB = [B.cx, B.y - 16];
    }
    ajustar(svg, sec);
    sec.querySelector('.tronco').setAttribute('d', tronco);
    sec.querySelector('.ramo-dcc').setAttribute('d', ra);
    sec.querySelector('.ramo-mar').setAttribute('d', rb);
    var ca = sec.querySelector('.no-dcc'), cb = sec.querySelector('.no-mar');
    ca.setAttribute('cx', nA[0]); ca.setAttribute('cy', nA[1]);
    cb.setAttribute('cx', nB[0]); cb.setAttribute('cy', nB[1]);
  }

  function tracarEmpresa() {
    var svg = palco.querySelector('.fio'), marcos = palco.querySelector('.marcos');
    var traco = palco.querySelector('.fio-traco'), trilha = palco.querySelector('.fio-trilha');
    if (modo !== 'galeria') { traco.setAttribute('d', ''); trilha.setAttribute('d', ''); marcos.innerHTML = ''; return; }
    var W = palco.offsetWidth, H = palco.offsetHeight;
    var base = H - 42, lado = rel(empresa.querySelector('.empresa-cabeca'), palco);
    var pad = parseFloat(getComputedStyle(empresa.querySelector('.empresa-cabeca')).paddingLeft) || 40;
    var a = lado.x + pad, z = W - a;
    ajustar(svg, palco);
    var d = 'M' + n(a) + ' ' + base + 'L' + n(z) + ' ' + base;
    trilha.setAttribute('d', d); traco.setAttribute('d', d);
    for (var i = 0; i < 4; i++) {
      var ci = marcos.children[i] || marcos.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'circle'));
      ci.setAttribute('cx', n(a + (z - a) * i / 3)); ci.setAttribute('cy', base); ci.setAttribute('r', 4.5);
    }
  }

  function tracarConvite() {
    var sec = convite, svg = sec.querySelector('.fio');
    var t = rel(sec.querySelector('.convite-texto'), sec);
    var tit = rel(sec.querySelector('.convite-texto .titulo'), sec);
    var btn = rel(sec.querySelector('.botao-convite'), sec);
    // Desce reto ao lado do texto e vira com uma curva suave até o botão
    var x, fim, r = 28, dir;
    if (grande()) { x = t.x - 64; fim = [btn.x - 8, btn.cy]; dir = 1; }
    else { x = sec.offsetWidth - 14; fim = [btn.r + 8, btn.cy]; dir = -1; }
    var d = 'M' + n(x) + ' ' + n(tit.y + 8) +
      ' L' + n(x) + ' ' + n(fim[1] - r) +
      ' Q' + n(x) + ' ' + n(fim[1]) + ' ' + n(x + dir * r) + ' ' + n(fim[1]) +
      ' L' + n(fim[0]) + ' ' + n(fim[1]);
    ajustar(svg, sec);
    sec.querySelector('.fio-traco').setAttribute('d', d);
    var c = sec.querySelector('.fio-fim');
    c.setAttribute('cx', n(fim[0])); c.setAttribute('cy', n(fim[1]));
  }

  function tracarTudo() {
    try { tracarMarca(); tracarEmpresa(); tracarConvite(); }
    catch (err) { if (window.console) console.warn('fio', err); }
  }

  /* ---------- Palavras ---------- */
  function separar(el) {
    var palavras = [];
    (function andar(no) {
      [].slice.call(no.childNodes).forEach(function (nd) {
        if (nd.nodeType === 3) {
          var frag = document.createDocumentFragment();
          nd.textContent.split(/(\s+)/).forEach(function (pt) {
            if (!pt) return;
            if (/^\s+$/.test(pt)) { frag.appendChild(document.createTextNode(pt)); return; }
            var s = document.createElement('span'); s.className = 'palavra'; s.textContent = pt;
            frag.appendChild(s); palavras.push(s);
          });
          no.replaceChild(frag, nd);
        } else if (nd.nodeType === 1 && nd.tagName !== 'svg') andar(nd);
      });
    })(el);
    return palavras;
  }

  /* ---------- Preparar o traço ---------- */
  var tracos = [].slice.call(document.querySelectorAll('.fio-traco'));
  tracos.forEach(function (p) { p.style.strokeDasharray = '1 2'; p.style.strokeDashoffset = reduzido ? '0' : '1'; });
  tracarTudo();

  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }
  function depoisDeCarregar(fn) { if (document.readyState === 'complete') fn(); else window.addEventListener('load', fn); }

  if (reduzido) {
    document.querySelectorAll('.no-fio, .marcos circle').forEach(function (e) { e.classList.add('aceso'); });
    doc.classList.remove('js');
    var refazer = function () { modo = aplicarModo(); tracarTudo(); };
    window.addEventListener('resize', debounce(refazer, 200));
    depoisDeCarregar(refazer);
    return;
  }

  function desenhar(path, vars) {
    return gsap.fromTo(path, { strokeDashoffset: 1 }, Object.assign({ strokeDashoffset: 0, ease: 'none' }, vars));
  }

  /* Abertura: foto ganha nitidez, frase por palavras, depois o sublinhado */
  var hero = document.getElementById('inicio');
  var foto = hero.querySelector('.abertura-foto');
  var palavrasH1 = separar(hero.querySelector('h1'));
  gsap.set(hero.querySelectorAll('[data-entrada]'), { opacity: 1 });
  doc.classList.remove('js');
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo(foto, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out' }, 0)
    .fromTo(palavrasH1, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1, stagger: 0.07 }, 0.3)
    .fromTo(hero.querySelectorAll('.abertura-intro, .botoes'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, 0.8);

  /* Títulos por palavra, com foco */
  document.querySelectorAll('[data-palavras]').forEach(function (h) {
    if (hero.contains(h)) return;
    gsap.fromTo(separar(h), { opacity: 0, y: 14 }, {
      opacity: 1, y: 0, duration: 1.1, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: h, start: 'top 85%', once: true }
    });
  });

  /* Fotos: entram com uma leve aproximação (sem desfoque, que parece carregamento) */
  document.querySelectorAll('.moldura, .janela-imagem').forEach(function (fg) {
    if (fg === foto) return;
    gsap.fromTo(fg, { opacity: 0, scale: 0.94 }, {
      opacity: 1, scale: 1, duration: 1.3, ease: 'power2.out',
      scrollTrigger: { trigger: fg, start: 'top 88%', once: true }
    });
  });

  /* Acender: as frases chegam à cor cheia com a leitura */
  document.querySelectorAll('[data-acender]').forEach(function (p) {
    gsap.fromTo(separar(p), { opacity: 0.2 }, {
      opacity: 1, ease: 'none', stagger: 0.05,
      scrollTrigger: { trigger: p, start: 'top 82%', end: 'bottom 52%', scrub: 0.6 }
    });
  });

  /* Profundidade: fotos e curvas em velocidades um pouco diferentes */
  document.querySelectorAll('.moldura img').forEach(function (img) {
    if (img.closest('.painel')) return;
    gsap.fromTo(img, { yPercent: -4, scale: 1.1 }, {
      yPercent: 4, scale: 1.1, ease: 'none',
      scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });
  document.querySelectorAll('.curva:not(.curva-convite)').forEach(function (c) {
    gsap.fromTo(c, { yPercent: 8 }, { yPercent: -8, ease: 'none', scrollTrigger: { trigger: c.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* Para a sua marca: o fio desce do título e se abre em dois */
  var nosMarca = marca.querySelectorAll('.no-fio');
  function acender(lista, ligado) { [].forEach.call(lista, function (e) { e.classList.toggle('aceso', ligado); }); }
  var mmMarca = gsap.matchMedia();
  mmMarca.add({ grande: '(min-width: 900px)', pequeno: '(max-width: 899px)' }, function (ctx) {
    tracarMarca();
    if (ctx.conditions.grande) {
      gsap.timeline({
        scrollTrigger: {
          trigger: marca.querySelector('.janelas'), start: 'top 96%', end: 'top 52%', scrub: 0.8,
          onUpdate: function (s) { acender(nosMarca, s.progress > 0.97); }
        }
      })
        .fromTo(marca.querySelector('.tronco'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', duration: 0.4 })
        .fromTo(marca.querySelectorAll('.ramo-dcc, .ramo-mar'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', duration: 0.6 });
    } else {
      desenhar(marca.querySelector('.tronco'), { scrollTrigger: { trigger: marca.querySelector('.janela-dcc'), start: 'top 98%', end: 'top 70%', scrub: 0.8, onUpdate: function (s) { acender([nosMarca[0]], s.progress > 0.97); } } });
      desenhar(marca.querySelector('.ramo-mar'), { scrollTrigger: { trigger: marca.querySelector('.janela-mar'), start: 'top 98%', end: 'top 72%', scrub: 0.8, onUpdate: function (s) { acender([nosMarca[1]], s.progress > 0.97); } } });
    }
  });

  /* Frase final: dois traços finos do fio, acima e abaixo */
  document.querySelectorAll('.frase-linha').forEach(function (l, i) {
    gsap.fromTo(l, { scaleY: 0 }, { scaleY: 1, ease: 'none', transformOrigin: i ? '50% 0' : '50% 0', scrollTrigger: { trigger: l, start: 'top 85%', end: 'bottom 60%', scrub: 0.8 } });
  });

  /* Convite: o fio faz o laço e chega ao botão */
  var fimConvite = convite.querySelector('.fio-fim');
  gsap.timeline({ scrollTrigger: { trigger: convite.querySelector('.convite-texto'), start: 'clamp(top 85%)', end: 'clamp(bottom 85%)', scrub: 0.8 } })
    .add(desenhar(convite.querySelector('.fio-traco'), { duration: 1 }), 0)
    .fromTo(fimConvite, { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.97);

  /* Galeria: fixa no computador, deslizar no celular */
  var traco3 = palco.querySelector('.fio-traco');
  var stGaleria = null;
  gsap.matchMedia().add({ galeria: '(min-width: 1024px) and (min-height: 600px)', outro: '(max-width: 1023px), (max-height: 599px)' }, function (ctx) {
    modo = aplicarModo();
    tracarTudo();
    if (!ctx.conditions.galeria) return;
    var dist = function () { return Math.max(0, trilho.scrollWidth - window.innerWidth); };
    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: empresa, start: 'top top', end: function () { return '+=' + dist(); },
        pin: palco, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
        // Subindo: em vez de voltar card por card, desliza rápido até o começo dos serviços
        onEnterBack: function (self) {
          if (navegando || deslizando) return;
          deslizando = true;
          var fim = function () { deslizando = false; };
          if (lenis) lenis.scrollTo(self.start, { duration: 0.8, easing: function (t) { return 1 - Math.pow(1 - t, 3); }, lock: true, force: true, onComplete: fim });
          else { window.scrollTo({ top: self.start, behavior: 'smooth' }); setTimeout(fim, 900); }
        },
        onUpdate: function (self) {
          palco.querySelectorAll('.marcos circle').forEach(function (c, i) { c.classList.toggle('aceso', self.progress >= i / 3 - 0.02); });
        }
      }
    });
    stGaleria = tl.scrollTrigger;
    tl.fromTo([trilho, empresa.querySelector('.empresa-cabeca')], { x: 0 }, { x: function () { return -dist(); }, ease: 'none', duration: 1 }, 0)
      .fromTo(traco3, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', duration: 1 }, 0);
    // Tab: leva a página até o painel com foco
    var aoFocar = function (e) {
      var pn = e.target.closest('.painel');
      if (!pn || !stGaleria) return;
      // Só reposiciona quando o foco vem do teclado (Tab), nunca num clique
      try { if (!e.target.matches(':focus-visible')) return; } catch (err) {}
      var alvoX = Math.min(dist(), Math.max(0, pn.offsetLeft - window.innerWidth * 0.08));
      var y = stGaleria.start + (dist() ? alvoX / dist() : 0) * (stGaleria.end - stGaleria.start);
      navegando = true; clearTimeout(navTimer); navTimer = setTimeout(function () { navegando = false; }, 600);
      if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
      trilho.scrollLeft = 0;
    };
    trilho.addEventListener('focusin', aoFocar);
    return function () { trilho.removeEventListener('focusin', aoFocar); stGaleria = null; gsap.set(empresa.querySelector('.empresa-cabeca'), { clearProps: 'transform' }); };
  });

  /* Medidas novas quando a janela muda, as fontes chegam e as imagens carregam */
  // A galeria fixa é criada depois dos outros gatilhos: reordenar para que os de baixo contem o espaço dela
  ST.sort(); ST.refresh();
  ST.addEventListener('refresh', tracarTudo);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
  depoisDeCarregar(function () { ST.refresh(); });
  document.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
    if (!img.complete) img.addEventListener('load', debounce(function () { ST.refresh(); }, 300), { once: true });
  });
})();
