/*
 * Hiving (hiving.me) — même bannière de consentement que hivingfood.fr
 * (copie du consent.js de hivingweb/hivingfood-fr, 09/12/2026).
 *
 * IMPORTANT : sur hiving.me, AUCUN outil de mesure n'est installé pour l'instant.
 * GTM_ID, GA4_ID et META_PIXEL_ID restent vides : la bannière s'affiche mais ne
 * charge rien. Les remplir seulement avec l'accord de Maxime (CLAUDE.md §7), avec
 * les identifiants propres à hiving.me (pas ceux de Hiving Food), en ajoutant
 * googletagmanager.com et connect.facebook.net à la CSP de vercel.json et en
 * mettant à jour la politique de confidentialité.
 *
 * - Google Consent Mode v2 : tout est refusé par défaut.
 * - Google Tag Manager, GA4 et le pixel Meta ne sont chargés qu'après accord.
 * - Choix mémorisé 6 mois (localStorage, avec repli sur un cookie premier parti).
 * - Rouvrir la bannière : tout élément portant l'attribut data-hf-consent-open
 *   (lien « Gérer mes cookies » du pied de page) ou window.hfConsent.open().
 *
 * À charger tout en haut du <head>, avant tout autre script.
 */
(function () {
  'use strict';

  var GTM_ID = '';        // vide : aucun outil de mesure sans l'accord de Maxime
  var GA4_ID = '';        // vide
  var META_PIXEL_ID = ''; // vide
  var STORAGE_KEY = 'hv_consent';
  var VERSION = 1;
  var MAX_AGE_MS = 183 * 24 * 60 * 60 * 1000; // environ 6 mois
  var PRIVACY_URL = '/confidentialite.html';

  // ---- Consent Mode v2 : valeurs par défaut, avant tout chargement Google ----
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    wait_for_update: 500
  });

  // ---- Mémorisation du choix ----
  function readChoice() {
    var raw = null;
    try { raw = window.localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    if (!raw) {
      var m = document.cookie.match(new RegExp('(?:^|; )' + STORAGE_KEY + '=([^;]*)'));
      if (m) { try { raw = decodeURIComponent(m[1]); } catch (e) { raw = null; } }
    }
    if (!raw) return null;
    try {
      var c = JSON.parse(raw);
      if (!c || c.v !== VERSION || typeof c.ts !== 'number') return null;
      if (Date.now() - c.ts > MAX_AGE_MS) return null; // expiré : on redemande
      return { analytics: !!c.analytics, ads: !!c.ads, ts: c.ts };
    } catch (e) { return null; }
  }

  function saveChoice(choice) {
    var data = JSON.stringify({ v: VERSION, analytics: !!choice.analytics, ads: !!choice.ads, ts: Date.now() });
    var stored = false;
    try { window.localStorage.setItem(STORAGE_KEY, data); stored = true; } catch (e) { stored = false; }
    if (!stored) {
      try {
        document.cookie = STORAGE_KEY + '=' + encodeURIComponent(data) +
          '; max-age=' + Math.floor(MAX_AGE_MS / 1000) + '; path=/; SameSite=Lax' +
          (location.protocol === 'https:' ? '; Secure' : '');
      } catch (e) { /* rien */ }
    }
  }

  // ---- Chargement des traceurs (uniquement après accord) ----
  var loaded = { gtm: false, ga4: false, pixel: false };

  function addScript(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    var first = document.getElementsByTagName('script')[0];
    if (first && first.parentNode) first.parentNode.insertBefore(s, first);
    else document.head.appendChild(s);
    return s;
  }

  function loadGTM() {
    if (loaded.gtm || !GTM_ID) return;
    loaded.gtm = true;
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    addScript('https://www.googletagmanager.com/gtm.js?id=' + GTM_ID);
  }

  function loadGA4() {
    if (loaded.ga4 || !GA4_ID) return;
    loaded.ga4 = true;
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID);
    addScript('https://www.googletagmanager.com/gtag/js?id=' + GA4_ID);
  }

  function loadMetaPixel() {
    if (loaded.pixel || !META_PIXEL_ID) return;
    loaded.pixel = true;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  function applyChoice(choice) {
    window.gtag('consent', 'update', {
      analytics_storage: choice.analytics ? 'granted' : 'denied',
      ad_storage: choice.ads ? 'granted' : 'denied',
      ad_user_data: choice.ads ? 'granted' : 'denied',
      ad_personalization: choice.ads ? 'granted' : 'denied'
    });
    if (choice.analytics || choice.ads) loadGTM();
    if (choice.analytics) loadGA4();
    if (choice.ads) loadMetaPixel();
  }

  // Retrait d'un accord déjà donné : on efface les cookies posés et on recharge
  // la page pour que les scripts déjà chargés ne tournent plus.
  function clearTrackerCookies() {
    var names = document.cookie.split(';').map(function (c) { return c.split('=')[0].trim(); });
    var host = location.hostname;
    var domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    names.forEach(function (n) {
      if (!/^(_ga|_gid|_gat|_gcl|_fbp|_fbc)/.test(n)) return;
      domains.forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  var current = readChoice();

  function decide(choice) {
    var before = current;
    current = { analytics: !!choice.analytics, ads: !!choice.ads };
    saveChoice(current);
    hideBanner();
    var withdrew = before && ((before.analytics && !current.analytics) || (before.ads && !current.ads));
    var anyLoaded = loaded.gtm || loaded.ga4 || loaded.pixel;
    if (withdrew && anyLoaded) {
      window.gtag('consent', 'update', {
        analytics_storage: current.analytics ? 'granted' : 'denied',
        ad_storage: current.ads ? 'granted' : 'denied',
        ad_user_data: current.ads ? 'granted' : 'denied',
        ad_personalization: current.ads ? 'granted' : 'denied'
      });
      if (!current.ads && typeof window.fbq === 'function') { try { window.fbq('consent', 'revoke'); } catch (e) { /* rien */ } }
      clearTrackerCookies();
      window.location.reload();
      return;
    }
    if (withdrew) clearTrackerCookies();
    applyChoice(current);
  }

  if (current) applyChoice(current);

  // ---- Bannière ----
  // Palette : reprend les variables de style.css (:root) ; les valeurs de repli
  // sont les mêmes, pour les pages qui ne chargent pas style.css.
  var CSS = '' +
    '.hfc{--hfc-bg:#fff;--hfc-fg:#00363E;--hfc-muted:#5A6383;--hfc-line:rgba(0,54,62,.14);--hfc-accent:#C6EE8B;--hfc-ink:#00363E;position:fixed;left:50%;right:auto;bottom:16px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px 16px;width:max-content;max-width:calc(100vw - 28px);margin:0;box-sizing:border-box;background:var(--hfc-bg);color:var(--hfc-fg);border:1px solid var(--hfc-line);border-radius:999px;padding:10px 22px 10px 12px;font-family:Poppins,Helvetica,Arial,sans-serif;font-size:11.5px;line-height:1.4;text-align:center;box-shadow:0 8px 24px rgba(0,30,35,.13);cursor:auto}' +
    'html.nuit .hfc{--hfc-bg:#14243D;--hfc-fg:#fff;--hfc-ink:#0B1626;--hfc-muted:#A9B8D0;--hfc-line:rgba(255,255,255,.16);box-shadow:0 8px 24px rgba(0,0,0,.4)}' +
    '.hfc[hidden],.hfc [hidden]{display:none}' +
    '.hfc *{box-sizing:border-box;cursor:auto}' +
    '.hfc h2{display:flex;align-items:center;gap:8px;margin:0;font-size:12.5px;font-weight:800;line-height:1.2;color:var(--hfc-fg);font-family:inherit;letter-spacing:-.01em;text-transform:none;white-space:nowrap}' +
    '.hfc h2::before{content:"";flex:none;width:26px;height:26px;border-radius:50%;background:var(--hfc-accent) url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2300363E%27 stroke-width=%271.8%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M12 3a9 9 0 1 0 9 9a3.5 3.5 0 0 1-4-3.5a3.5 3.5 0 0 1-4.5-4.5A1.2 1.2 0 0 1 12 3z%27/%3E%3Cpath d=%27M8.5 9.5h.01M14.5 15.5h.01M9 15h.01M12 12h.01M16.5 12.5h.01%27/%3E%3C/svg%3E") center/16px no-repeat}' +
    '.hfc p{margin:0;color:var(--hfc-muted)}' +
    '.hfc a{color:var(--hfc-fg);white-space:nowrap;text-decoration:underline;text-decoration-color:var(--hfc-accent);text-decoration-thickness:2px;text-underline-offset:3px}' +
    '.hfc a,.hfc button,.hfc label,.hfc input{cursor:pointer}' +
    '.hfc-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}' +
    '.hfc-btn{min-height:32px;padding:6px 14px;border-radius:999px;font:inherit;font-weight:800;font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;text-align:center;white-space:nowrap;background:transparent;color:var(--hfc-fg);border:1.5px solid var(--hfc-fg);transition:background .2s,border-color .2s,color .2s}' +
    '.hfc-btn:hover{background:var(--hfc-accent);border-color:var(--hfc-accent);color:var(--hfc-ink)}' +
    '.hfc-link{background:none;border:0;padding:4px 0;margin:0;font:inherit;font-size:11px;font-weight:600;white-space:nowrap;color:var(--hfc-fg);text-decoration:underline;text-decoration-color:var(--hfc-accent);text-decoration-thickness:2px;text-underline-offset:3px}' +
    '.hfc button:focus-visible,.hfc a:focus-visible,.hfc input:focus-visible{outline:3px solid var(--hfc-accent);outline-offset:2px}' +
    '.hfc-panel{flex:1 1 100%;margin:4px 0 2px;padding:0;border:0;min-width:0;text-align:left}' +
    '.hfc-panel legend{padding:0;margin:0 0 6px;font-weight:700}' +
    '.hfc-opt{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid var(--hfc-line)}' +
    '.hfc-opt input{width:16px;height:16px;margin:2px 0 0;flex:none;accent-color:var(--hfc-accent)}' +
    '.hfc-opt small{display:block;color:var(--hfc-muted);font-size:10.5px}' +
    '.hfc-opt-fixed{color:var(--hfc-muted)}' +
    '.hfc:has(.hfc-panel:not([hidden])){width:min(360px,calc(100vw - 28px));border-radius:22px;padding:18px 20px 14px}' +
    '.hfc:has(.hfc-panel:not([hidden])) p{max-width:none}' +
    '@media (max-width:760px){.hfc{bottom:10px;width:calc(100vw - 20px);max-width:none;border-radius:22px;padding:16px 18px 12px;gap:8px 14px}.hfc h2{flex:1 1 100%;justify-content:center}.hfc p{flex:1 1 100%}.hfc-actions{flex:1 1 100%}.hfc-btn{flex:1 1 0}.hfc-btn[data-hfc="save"]{flex-basis:100%}}';

  var root = null;
  var panelOpen = false;

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text) e.textContent = text;
    return e;
  }

  function build() {
    if (root) return root;
    var style = el('style', { id: 'hfc-style' });
    style.textContent = CSS;
    document.head.appendChild(style);

    root = el('div', { 'class': 'hfc', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'hfc-title', 'aria-describedby': 'hfc-desc', id: 'hf-consent' });
    root.hidden = true;

    root.appendChild(el('h2', { id: 'hfc-title' }, 'Un cookie avec ça ?'));

    var p = el('p', { id: 'hfc-desc' });
    p.appendChild(document.createTextNode("Mesure d'audience et publicités, rien sans votre accord. "));
    var a = el('a', { href: PRIVACY_URL }, 'En savoir plus');
    p.appendChild(a);
    root.appendChild(p);

    // Panneau « Personnaliser »
    var panel = el('fieldset', { 'class': 'hfc-panel', id: 'hfc-panel' });
    panel.hidden = true;
    panel.appendChild(el('legend', null, 'Vos choix'));

    var fixed = el('div', { 'class': 'hfc-opt hfc-opt-fixed' });
    var fixedText = el('span');
    fixedText.appendChild(document.createTextNode('Fonctionnement du site (toujours actif)'));
    fixedText.appendChild(el('small', null, 'Mémorise seulement votre choix sur les cookies.'));
    fixed.appendChild(fixedText);
    panel.appendChild(fixed);

    function option(id, label, help) {
      var row = el('label', { 'class': 'hfc-opt', 'for': id });
      var input = el('input', { type: 'checkbox', id: id });
      var span = el('span');
      span.appendChild(document.createTextNode(label));
      span.appendChild(el('small', null, help));
      row.appendChild(input);
      row.appendChild(span);
      panel.appendChild(row);
      return input;
    }
    var cbAnalytics = option('hfc-analytics', "Mesure d'audience", 'Google Tag Manager et Google Analytics : pages vues, parcours sur le site.');
    var cbAds = option('hfc-ads', 'Publicité', 'Pixel Meta (Facebook, Instagram) : mesure de nos campagnes publicitaires.');
    root.appendChild(panel);

    var actions = el('div', { 'class': 'hfc-actions' });
    var btnRefuse = el('button', { type: 'button', 'class': 'hfc-btn', 'data-hfc': 'refuse' }, 'Tout refuser');
    var btnAccept = el('button', { type: 'button', 'class': 'hfc-btn', 'data-hfc': 'accept' }, 'Tout accepter');
    var btnSave = el('button', { type: 'button', 'class': 'hfc-btn', 'data-hfc': 'save' }, 'Enregistrer mes choix');
    btnSave.hidden = true;
    actions.appendChild(btnRefuse);
    actions.appendChild(btnAccept);
    actions.appendChild(btnSave);
    root.appendChild(actions);

    var btnCustom = el('button', { type: 'button', 'class': 'hfc-link', 'aria-expanded': 'false', 'aria-controls': 'hfc-panel' }, 'Personnaliser');
    root.appendChild(btnCustom);

    btnRefuse.addEventListener('click', function () { decide({ analytics: false, ads: false }); });
    btnAccept.addEventListener('click', function () { decide({ analytics: true, ads: true }); });
    btnSave.addEventListener('click', function () { decide({ analytics: cbAnalytics.checked, ads: cbAds.checked }); });
    btnCustom.addEventListener('click', function () { setPanel(!panelOpen); if (panelOpen) cbAnalytics.focus(); });

    root.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && panelOpen) { setPanel(false); btnCustom.focus(); }
    });

    root._refs = { panel: panel, btnSave: btnSave, btnCustom: btnCustom, cbAnalytics: cbAnalytics, cbAds: cbAds, btnRefuse: btnRefuse };

    // En début de <body> : premier élément atteint au clavier.
    document.body.insertBefore(root, document.body.firstChild);
    return root;
  }

  function setPanel(open) {
    var r = root._refs;
    panelOpen = open;
    r.panel.hidden = !open;
    r.btnSave.hidden = !open;
    r.btnCustom.setAttribute('aria-expanded', open ? 'true' : 'false');
    r.btnCustom.textContent = open ? 'Masquer les options' : 'Personnaliser';
  }

  function showBanner(fromUser) {
    build();
    var r = root._refs;
    r.cbAnalytics.checked = !!(current && current.analytics);
    r.cbAds.checked = !!(current && current.ads);
    setPanel(!!fromUser && !!current);
    root.hidden = false;
    if (fromUser) { try { (panelOpen ? r.cbAnalytics : r.btnRefuse).focus(); } catch (e) { /* rien */ } }
  }

  function hideBanner() {
    if (root) root.hidden = true;
  }

  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  onReady(function () {
    if (!current) showBanner(false);
    // Lien « Gérer mes cookies » (y compris dans les pieds de page React).
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-hf-consent-open]') : null;
      if (!t) return;
      e.preventDefault();
      showBanner(true);
    });
  });

  window.hfConsent = {
    open: function () { onReady(function () { showBanner(true); }); },
    get: function () { return current ? { analytics: current.analytics, ads: current.ads } : null; }
  };
})();
