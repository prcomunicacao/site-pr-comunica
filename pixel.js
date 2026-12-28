/* Pixel da Meta com consentimento: nada é carregado da Meta antes do "Aceitar".
   Fora do endereço oficial (prévia no computador), os eventos não são enviados. */
(function () {
  var ID = '1166750819597516';
  var CHAVE = 'pr-cookies';
  var oficial = /^(www\.)?prcomunica\.com\.br$/.test(location.hostname);
  var ligado = false, aviso = null, escolhaDaSessao = null;

  function ler() { try { return localStorage.getItem(CHAVE) || escolhaDaSessao; } catch (e) { return escolhaDaSessao; } }
  function guardar(v) { escolhaDaSessao = v; try { localStorage.setItem(CHAVE, v); } catch (e) {} }

  function ligar() {
    if (ligado) return;
    ligado = true;
    if (!window.fbq) {
      var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!window._fbq) window._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      if (oficial) {
        var s = document.createElement('script');
        s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
        document.head.appendChild(s);
      }
    }
    // Só os eventos definidos aqui; sem coleta automática de botões e conteúdo da página
    window.fbq('set', 'autoConfig', false, ID);
    window.fbq('init', ID);
    window.fbq('track', 'PageView');
  }

  function apagarCookies() {
    ['_fbp', '_fbc'].forEach(function (c) {
      ['', ';domain=.prcomunica.com.br'].forEach(function (d) {
        document.cookie = c + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/' + d;
      });
    });
  }

  function escolher(v) {
    guardar(v);
    if (aviso) { aviso.remove(); aviso = null; }
    if (v === 'sim') { ligar(); return; }
    apagarCookies();
    if (ligado) location.reload(); // tira o pixel da página que já estava aberta
  }

  function mostrarAviso() {
    if (aviso) return;
    if (!document.getElementById('aviso-estilo')) {
      var st = document.createElement('style');
      st.id = 'aviso-estilo';
      st.textContent =
        '.aviso-cookies{position:fixed;z-index:60;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:430px;padding:14px 16px;background:#F8F4EC;color:#003440;border:1px solid rgba(201,168,120,.7);border-radius:20px;box-shadow:0 12px 34px rgba(0,52,64,.18);font:500 15px/1.4 Quicksand,"Segoe UI",system-ui,sans-serif}' +
        '.aviso-cookies p{margin:0 0 10px;font-size:15px;line-height:1.4;max-width:none}' +
        '.aviso-cookies a{color:inherit;text-decoration:underline;text-decoration-color:#C9A878;text-underline-offset:3px}' +
        '.aviso-botoes{display:flex;gap:10px}' +
        '.aviso-botoes button{flex:1;min-height:44px;border-radius:999px;border:1.5px solid #003440;background:transparent;color:#003440;font:700 15px/1.2 Quicksand,"Segoe UI",system-ui,sans-serif;cursor:pointer}' +
        '.aviso-botoes button:hover{background:#003440;color:#F8F4EC}' +
        '.aviso-cookies :focus-visible{outline:2px solid #003440;outline-offset:3px}' +
        '@media(min-width:900px){.aviso-cookies{left:auto;right:24px;bottom:24px;width:400px}}';
      document.head.appendChild(st);
    }
    aviso = document.createElement('div');
    aviso.className = 'aviso-cookies';
    aviso.setAttribute('role', 'region');
    aviso.setAttribute('aria-label', 'Aviso de cookies');
    aviso.innerHTML = '<p>Este site usa cookies. Você&nbsp;aceita? <a href="/privacidade.html">Saiba&nbsp;mais</a></p>' +
      '<div class="aviso-botoes"><button type="button" data-v="nao">Recusar</button><button type="button" data-v="sim">Aceitar</button></div>';
    aviso.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) escolher(b.getAttribute('data-v'));
    });
    document.body.appendChild(aviso);
  }

  function registrar(a) {
    if (a.hostname === 'wa.me') window.fbq('track', 'Contact');
    else if (a.hostname === 'dcc.prcomunica.com.br') window.fbq('trackCustom', 'CliqueDCC');
    else if (a.hostname === 'mar.prcomunica.com.br') window.fbq('trackCustom', 'CliqueMAR');
    else return false;
    return true;
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-cookies]')) { mostrarAviso(); return; }
    var a = e.target.closest('a[href]');
    if (!ligado || !a || !registrar(a)) return;
    // Link que abre na mesma aba: espera um instante para o registro sair
    if (a.target === '_blank' || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setTimeout(function () { location.href = a.href; }, 200);
  });

  var v = ler();
  if (v === 'sim') ligar();
  else if (v !== 'nao') mostrarAviso();
})();
