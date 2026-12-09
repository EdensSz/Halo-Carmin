/* Boutique : panier, tiroirs, galerie, passage au paiement. Aucune bibliothèque. */
(function () {
  'use strict';
  var SHOP = window.SHOP || { produits: [], port: 0 };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var parId = {}; SHOP.produits.forEach(function (p) { parId[p.id] = p; });
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var euro = function (n) { return (Math.round(n * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'; };
  var mem = function (store, k, v) { try { if (v === undefined) return store.getItem(k); if (v === null) store.removeItem(k); else store.setItem(k, v); } catch (e) { return null; } };

  function suivre() { /* site statique : aucune mesure d'audience interne */ }

  /* ---------- balise Google, uniquement après accord ---------- */
  function gtag() { window.dataLayer.push(arguments); }
  function chargerGoogle() {
    if (!SHOP.gtag || window.dataLayer) return;
    window.dataLayer = [];
    gtag('js', new Date()); gtag('config', SHOP.gtag);
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(SHOP.gtag); document.head.appendChild(s);
  }
  var panneauCookies = $('[data-cookie-panel]');
  var choix = mem(localStorage, 'cookies');
  if (SHOP.gtag && choix === 'oui') chargerGoogle();
  if (SHOP.gtag && !choix && panneauCookies) panneauCookies.hidden = false;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cookie]');
    if (b) { var v = b.getAttribute('data-cookie'); if (v !== 'vu') mem(localStorage, 'cookies', v); if (v === 'oui') chargerGoogle(); panneauCookies.hidden = true; }
    if (e.target.closest('[data-cookies]') && panneauCookies) panneauCookies.hidden = false;
  });

  /* ---------- panier (enregistré dans le navigateur) ---------- */
  function lire() {
    var l; try { l = JSON.parse(mem(localStorage, 'panier') || '[]'); } catch (e) { l = []; }
    return (Array.isArray(l) ? l : []).filter(function (x) { return parId[x.id] && parId[x.id].s > 0; }).map(function (x) { return { id: x.id, q: Math.max(1, Math.min(10, parId[x.id].s, parseInt(x.q, 10) || 1)) }; });
  }
  function ecrire(l) { mem(localStorage, 'panier', JSON.stringify(l)); rendre(); }
  function ajouter(id, q) {
    if (!parId[id]) return;
    var l = lire(); var x = l.filter(function (y) { return y.id === id; })[0];
    if (x) x.q = Math.min(10, parId[id].s, x.q + q); else l.push({ id: id, q: Math.min(q, parId[id].s) });
    ecrire(l); suivre('ajout_panier', id);
    if (window.dataLayer) gtag('event', 'add_to_cart', { currency: 'EUR', value: parId[id].p * q, items: [{ item_id: id, item_name: parId[id].t, price: parId[id].p, quantity: q }] });
  }
  function totaux(l) { var s = l.reduce(function (a, x) { return a + parId[x.id].p * x.q; }, 0); return { sous: s, total: s + (l.length ? SHOP.port : 0), n: l.reduce(function (a, x) { return a + x.q; }, 0) }; }
  function suggestions(l) {
    var dans = {}; l.forEach(function (x) { dans[x.id] = 1; });
    var vus = {}; var out = [];
    l.forEach(function (x) { (parId[x.id].u || []).forEach(function (id) { var p = parId[id]; if (p && p.s > 0 && !dans[id] && !vus[id] && p.p < parId[x.id].p) { vus[id] = 1; out.push(p); } }); });
    return out.slice(0, 2);
  }
  function lignesHtml(l, modifiable) {
    return '<ul class="lignes">' + l.map(function (x) {
      var p = parId[x.id];
      return '<li><a href="/produit/' + esc(p.slug) + '"><img src="' + esc(p.i) + '" alt="" width="72" height="72"></a><div class="ligne-txt"><a href="/produit/' + esc(p.slug) + '">' + esc(p.c) + '</a>' +
        (modifiable ? '<div class="ligne-bas"><span class="qte petit-qte"><button type="button" data-moins="' + x.id + '" aria-label="Retirer un exemplaire">−</button><b>' + x.q + '</b><button type="button" data-plus="' + x.id + '" aria-label="Ajouter un exemplaire">+</button></span><button type="button" class="lien" data-suppr="' + x.id + '">Supprimer</button></div>' : '<span class="petit">Quantité : ' + x.q + '</span>') +
        '</div><b class="ligne-prix">' + euro(p.p * x.q) + '</b></li>';
    }).join('') + '</ul>';
  }
  function totalHtml(l) {
    var t = totaux(l);
    return '<dl class="totaux"><div><dt>Sous-total</dt><dd>' + euro(t.sous) + '</dd></div><div><dt>Livraison</dt><dd>' + (SHOP.port ? euro(SHOP.port) : 'Offerte') + '</dd></div><div class="total"><dt>Total TTC</dt><dd>' + euro(t.total) + '</dd></div></dl>';
  }
  function suggestionsHtml(l) {
    var s = suggestions(l); if (!s.length) return '';
    return '<div class="complete"><h2>Complétez votre séance</h2>' + s.map(function (p) {
      return '<div class="complete-l"><a href="/produit/' + esc(p.slug) + '"><img src="' + esc(p.i) + '" alt="" width="64" height="64"></a><div><a href="/produit/' + esc(p.slug) + '">' + esc(p.c) + '</a><span>' + euro(p.p) + '</span></div><button type="button" class="btn btn-clair btn-petit" data-add="' + p.id + '" data-silence>Ajouter</button></div>';
    }).join('') + '</div>';
  }
  function rendre() {
    var l = lire(); var t = totaux(l);
    $$('[data-cart-count]').forEach(function (b) { b.textContent = t.n; b.hidden = !t.n; });
    var vide = '<p class="vide">Votre panier est vide.</p><p><a class="btn" href="/boutique">Voir les appareils</a></p>';
    var corps = $('[data-cart-body]');
    if (corps) corps.innerHTML = l.length ? lignesHtml(l, true) + suggestionsHtml(l) + '<div class="panier-pied">' + totalHtml(l) + '<a class="btn btn-large" href="/commande">Commander</a><p class="petit centre">Paiement sécurisé par carte. Retour possible après réception.</p></div>' : vide;
    var page = $('[data-cart-page]');
    if (page) page.innerHTML = l.length ? lignesHtml(l, true) + suggestionsHtml(l) + totalHtml(l) + '<p><a class="btn btn-large" href="/commande">Commander</a></p><p class="centre"><a href="/boutique">Continuer mes achats</a></p>' : vide;
    var recap = $('[data-cart-recap]');
    if (recap) recap.innerHTML = lignesHtml(l, false) + totalHtml(l);
    var champ = $('[data-cart-field]'); if (champ) champ.value = JSON.stringify(l);
    var payer = $('[data-payer]'); if (payer && l.length) payer.textContent = 'Commander avec obligation de paiement – ' + euro(t.total);
  }

  /* ---------- tiroirs (menu, panier) ---------- */
  var voile = $('[data-voile]'); var ouvert = null; var retourFocus = null;
  function ouvrir(el) {
    if (!el) return; fermer(); ouvert = el; retourFocus = document.activeElement;
    el.hidden = false; voile.hidden = false; document.documentElement.classList.add('bloque');
    requestAnimationFrame(function () { el.classList.add('on'); voile.classList.add('on'); });
    var b = $('[data-close]', el); if (b) b.focus();
    var burger = $('[data-menu]'); if (burger && el.id === 'menu') burger.setAttribute('aria-expanded', 'true');
  }
  function fermer() {
    if (!ouvert) return; var el = ouvert; ouvert = null;
    el.classList.remove('on'); voile.classList.remove('on'); document.documentElement.classList.remove('bloque');
    setTimeout(function () { if (ouvert !== el) el.hidden = true; if (!ouvert) voile.hidden = true; }, 220);
    var burger = $('[data-menu]'); if (burger) burger.setAttribute('aria-expanded', 'false');
    if (retourFocus && retourFocus.focus) retourFocus.focus();
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-menu]')) return ouvrir($('#menu'));
    if (t.closest('[data-cart-open]')) return ouvrir($('#panier'));
    if (t.closest('[data-close]') || t === voile) return fermer();
    var a = t.closest('[data-add]');
    if (a) {
      var q = 1; if (a.hasAttribute('data-avec-qte')) { var i = $('[data-qte]'); q = Math.max(1, parseInt(i && i.value, 10) || 1); }
      ajouter(a.getAttribute('data-add'), q);
      if (!a.hasAttribute('data-silence') && !$('[data-cart-page]')) ouvrir($('#panier'));
      return;
    }
    var l = lire(); var id; var x;
    if ((id = t.getAttribute && t.getAttribute('data-plus'))) { x = l.filter(function (y) { return y.id === id; })[0]; if (x) x.q = Math.min(10, parId[id].s, x.q + 1); return ecrire(l); }
    if ((id = t.getAttribute && t.getAttribute('data-moins'))) { x = l.filter(function (y) { return y.id === id; })[0]; if (x) x.q -= 1; return ecrire(l.filter(function (y) { return y.q > 0; })); }
    if ((id = t.getAttribute && t.getAttribute('data-suppr'))) return ecrire(l.filter(function (y) { return y.id !== id; }));
    var bq = t.closest('[data-q]');
    if (bq) { var inp = $('[data-qte]'); var max = parseInt(inp.max, 10) || 10; inp.value = Math.max(1, Math.min(max, (parseInt(inp.value, 10) || 1) + parseInt(bq.getAttribute('data-q'), 10))); }
  });

  /* ---------- galerie de la fiche produit ---------- */
  var gal = $('[data-galerie]');
  if (gal) {
    var piste = $('.galerie-piste', gal); var pts = $$('.galerie-pts i', gal); var vigs = $$('[data-vig]', gal);
    var marquer = function () { var i = Math.round(piste.scrollLeft / piste.clientWidth); pts.concat(vigs).forEach(function (el) { el.classList.remove('on'); }); if (pts[i]) pts[i].classList.add('on'); if (vigs[i]) vigs[i].classList.add('on'); };
    var attente; piste.addEventListener('scroll', function () { clearTimeout(attente); attente = setTimeout(marquer, 60); }, { passive: true });
    vigs.forEach(function (v) { v.addEventListener('click', function () { piste.scrollTo({ left: piste.clientWidth * Number(v.getAttribute('data-vig')), behavior: 'smooth' }); }); });
  }

  /* ---------- barre d'achat fixe sur mobile : visible quand le bouton principal sort de l'écran ---------- */
  var barre = $('[data-barre]'); var principal = $('.acheter');
  if (barre && principal && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { var e = es[0]; barre.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0); }).observe(principal);
  }

  /* ---------- page commande : envoi du panier à la fonction de paiement ---------- */
  var form = $('[data-commande]');
  if (form) {
    if (!lire().length) { location.replace('/panier'); return; }
    if (!mem(sessionStorage, 'debut')) { mem(sessionStorage, 'debut', '1'); if (window.dataLayer) gtag('event', 'begin_checkout', { currency: 'EUR', value: totaux(lire()).total }); }
    var bouton = $('[data-payer]'); var texteBouton = bouton.textContent; var erreur = $('[data-erreur]');
    var echec = function () { bouton.disabled = false; bouton.textContent = texteBouton; erreur.textContent = 'Le paiement est momentanément indisponible. Réessayez dans un instant ou écrivez-nous.'; erreur.hidden = false; };
    form.addEventListener('submit', function (e) {
      e.preventDefault(); erreur.hidden = true;
      if (!SHOP.pay) { location.href = '/commande/merci?test=1'; return; }
      bouton.disabled = true; bouton.textContent = 'Redirection vers le paiement…';
      fetch(SHOP.pay, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: lire() }) })
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.url) location.href = d.url; else echec(); })
        .catch(echec);
    });
    window.addEventListener('pageshow', function () { bouton.disabled = false; bouton.textContent = texteBouton; rendre(); });
  }
  var merci = $('[data-vider-panier]');
  if (merci) {
    var q = new URLSearchParams(location.search); var n = q.get('session_id');
    if (q.get('test')) { var t = $('[data-test]'); if (t) t.hidden = false; }
    if (window.dataLayer && n && !mem(sessionStorage, 'achat-' + n)) { gtag('event', 'purchase', { transaction_id: n, currency: 'EUR', value: totaux(lire()).total }); mem(sessionStorage, 'achat-' + n, '1'); }
    mem(localStorage, 'panier', null); mem(sessionStorage, 'debut', null);
  }

  rendre();
  window.addEventListener('storage', rendre);
})();
