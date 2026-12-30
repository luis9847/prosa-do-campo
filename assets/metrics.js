/* Métricas opcionais: coleta somente após escolha afirmativa; publicidade sem perfil. */
(function () {
  "use strict";
  var id = (window.ProsaMetricsConfig || {}).measurementId || "";
  var valid = /^G-[A-Z0-9]{4,20}$/.test(id), key = "prosa-metrics-choice-v1";
  var active = false, loaded = false, pageSent = false, observer, seen = new WeakSet();
  var page = document.body.getAttribute("data-page") || "desconhecida";
  function readChoice() { try { return localStorage.getItem(key); } catch (_) { return null; } }
  function save(choice) { try { localStorage.setItem(key, choice); } catch (_) {} }
  function path() {
    var canonical = document.querySelector('link[rel="canonical"]');
    var target = new URL(canonical ? canonical.href : location.href);
    target.search = ""; target.hash = "";
    if (page === "materia") {
      var article = new URLSearchParams(location.search).get("id");
      if (/^[a-z0-9-]{1,110}$/.test(article || "")) target.searchParams.set("id", article);
    }
    return target.href;
  }
  function safeReferrer() { try { return document.referrer ? new URL(document.referrer).origin + "/" : ""; } catch (_) { return ""; } }
  function track(name, details) {
    if (!active || typeof window.gtag !== "function") return false;
    var data = Object.assign({page_type: page}, details || {});
    window.gtag("event", name, data);
    return true;
  }
  function observeAds(root) {
    if (!active || !("IntersectionObserver" in window)) return;
    if (!observer) observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && entry.intersectionRatio >= .5 && !seen.has(entry.target)) {
          seen.add(entry.target); observer.unobserve(entry.target);
          track("meu_gado_anuncio_visualizacao", {placement: entry.target.dataset.adPlacement});
        }
      });
    }, {threshold: [.5]});
    (root || document).querySelectorAll("a[data-ad-placement]").forEach(function (a) {
      if (!seen.has(a)) observer.observe(a);
    });
  }
  function activate() {
    if (!valid || active) return;
    active = true;
    window["ga-disable-" + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied"});
    window.gtag("consent", "update", {analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied"});
    window.gtag("js", new Date());
    window.gtag("config", id, {send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: path(), page_referrer: safeReferrer(), cookie_prefix: "prosa_campo", cookie_path: "/prosa-do-campo/"});
    if (!loaded) {
      var js = document.createElement("script"); js.async = true;
      js.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
      js.referrerPolicy = "strict-origin"; document.head.appendChild(js); loaded = true;
    }
    if (!pageSent) {
      // Query de busca e parâmetros arbitrários não são registrados.
      track("page_view", {page_location: path(), page_title: page === "materia" ? "Matéria do dia" : document.title, page_referrer: safeReferrer()});
      pageSent = true;
    }
    observeAds(document);
  }
  function removeAnalyticsCookies() {
    var host = location.hostname;
    document.cookie.split(";").forEach(function (part) {
      var n = part.split("=")[0].trim();
      if (!/^prosa_campo_/.test(n)) return;
      ["/prosa-do-campo/"].forEach(function (p) {
        document.cookie = n + "=; Max-Age=0; path=" + p;
        document.cookie = n + "=; Max-Age=0; path=" + p + "; domain=" + host;
      });
    });
  }
  function status() {
    var el = document.getElementById("metrics-status");
    if (el) el.textContent = !valid ? "Métricas centralizadas ainda não conectadas." : active ? "Métricas opcionais permitidas." : "Métricas opcionais desativadas.";
    document.querySelectorAll("[data-metrics-settings]").forEach(function (b) { b.hidden = !valid; });
  }
  function show() {
    if (!valid || document.getElementById("metrics-choice")) return;
    var panel = document.createElement("aside");
    panel.className = "metrics-choice"; panel.id = "metrics-choice";
    panel.setAttribute("aria-label", "Preferência de métricas");
    panel.innerHTML = '<div><strong>Métricas opcionais</strong><p>Permita estatísticas de leitura e cliques para ajudar a melhorar o portal. Você pode recusar sem perder recursos. <a href="privacidade.html">Saiba mais</a>.</p></div><div class="metrics-actions"><button type="button" data-metrics-choice="denied">Recusar</button><button type="button" data-metrics-choice="granted">Permitir</button></div>';
    document.body.appendChild(panel);
  }
  function change(choice) {
    save(choice);
    var panel = document.getElementById("metrics-choice"); if (panel) panel.remove();
    if (choice === "granted") { activate(); status(); return; }
    if (active) {
      active = false; window["ga-disable-" + id] = true;
      if (observer) observer.disconnect();
      removeAnalyticsCookies(); location.reload();
    }
    status();
  }
  document.addEventListener("click", function (event) {
    var target = event.target.closest && event.target.closest("button, a");
    if (!target) return;
    if (target.matches("[data-metrics-settings]")) { show(); return; }
    if (target.matches("[data-metrics-choice]")) { change(target.dataset.metricsChoice); return; }
    if (!active) return;
    if (target.matches("a[data-ad-placement]")) {
      // A identificação aleatória só é criada para cliques consentidos; sem nomes/e-mails.
      try { var u = new URL(target.href); if (u.hostname === "www.sistemameugado.com.br" || u.hostname === "sistemameugado.com.br") {
        u.searchParams.set("prosa_click_id", "pc_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10)); target.href = u.href;
      }} catch (_) {}
      track("meu_gado_anuncio_clique", {placement: target.dataset.adPlacement});
    } else if (target.matches(".article-actions a[href^='https://wa.me/']")) track("materia_compartilhamento", {channel: "whatsapp"});
    else if (target.matches(".article-copy")) track("materia_copiar_link");
    else if (target.matches("[data-commercial-link]")) track("anuncie_interesse", {placement: page});
  });
  window.ProsaMetrics = {track:track, observeAds:observeAds};
  if (valid) { if (readChoice() === "granted") activate(); else if (readChoice() !== "denied") show(); }
  status();
})();
