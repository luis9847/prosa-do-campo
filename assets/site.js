/* Prosa do Campo: programa comum a todas as páginas. A página ativa vem de <body data-page="..."> */
var PAGE = document.body.getAttribute("data-page");
var PREVIEW = typeof window.claude !== "undefined";
var AWESOME = "https://economia.awesomeapi.com.br/json/last/USD-BRL";
var ICONS = {
  boi: '<path d="M5 8c0 5 3 7 6 7M27 8c0 5-3 7-6 7"/><rect x="10" y="12" width="12" height="14" rx="5"/><path d="M14 19h.01M18 19h.01"/>',
  leite: '<path d="M9 5h14l-2 22H11z"/><path d="M10 12h12"/>',
  grao: '<path d="M16 28V8"/><path d="M16 12c-4 0-5-3-5-5 3 0 5 2 5 5zM16 12c4 0 5-3 5-5-3 0-5 2-5 5zM16 19c-4 0-5-3-5-5 3 0 5 2 5 5zM16 19c4 0 5-3 5-5-3 0-5 2-5 5z"/>',
  cafe: '<ellipse cx="16" cy="16" rx="8" ry="12" transform="rotate(30 16 16)"/><path d="M13 7c5 4 1 9 6 18"/>',
  cesta: '<path d="M5 13h22l-2 13H7z"/><path d="M11 13l5-8 5 8"/>',
  folha: '<path d="M16 28c-6-4-9-9-9-14 5 0 9 3 9 8 0-5 4-8 9-8 0 5-3 10-9 14z"/>'
};
var TEMAS = { boi: "Boi e reposição", leite: "Leite", cafe: "Café", graos: "Grãos", mercado: "Mercado", hortifruti: "Hortifrúti", tecnologia: "Tecnologia", producao: "Produção rural", pecuaria: "Pecuária", geada: "Geada", chuva: "Chuva", calor: "Calor", seca: "Seca", geral: "Geral" };
var AREAS = { cafe: "Café", milho: "Milho", soja: "Soja", feijao: "Feijão", geral: "Geral", corte: "Gado de corte", recria: "Recria", leite: "Gado de leite" };

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function safeUrl(u) { return typeof u === "string" && u.indexOf("https://") === 0 ? u : ""; }
function safeImage(u) { return safeUrl(u) ? u : "assets/hero-sul-de-minas.jpg"; }
function link(t, u) { var s = safeUrl(u); return s ? '<a href="' + esc(s) + '" target="_blank" rel="noopener">' + esc(t) + "</a>" : esc(t); }
function $(id) { return document.getElementById(id); }
function getJson(url) {
  var u = PREVIEW ? url : url + "?t=" + Math.floor(Date.now() / 600000);
  return fetch(u).then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); });
}
function parseBR(s) { var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || ""); return m ? +m[3] * 10000 + +m[2] * 100 + +m[1] : 0; }
function byDateDesc(a, b) { return parseBR(b.data) - parseBR(a.data); }
function stampText(iso) {
  var d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  var parts = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo", hourCycle: "h23" }).formatToParts(d);
  var g = {}; parts.forEach(function (p) { g[p.type] = p.value; });
  return { text: g.day + "/" + g.month + ", " + g.hour + "h" + g.minute, ageH: (Date.now() - d.getTime()) / 36e5 };
}
function setHtml(id, html) { var e = $(id); if (e) e.innerHTML = html; }
function setText(id, t) { var e = $(id); if (e) e.textContent = t; }
function fail(id, msg) { setHtml(id, '<p class="empty">' + esc(msg) + "</p>"); }

/* Faixa de cotações */
function tickerHtml(items, dup) {
  return items.map(function (t) {
    var arrow = t.dir > 0 ? '<span class="up" aria-label="em alta">▲</span>' : t.dir < 0 ? '<span class="down" aria-label="em queda">▼</span>' : t.dir === 0 ? '<span class="d">estável</span>' : "";
    return '<div class="tk' + (dup ? " tk-dup" : "") + '"' + (dup ? ' aria-hidden="true"' : "") + '><span class="k">' + esc(t.k) + '</span><span class="v">' + esc(t.v) + '</span><span class="u">' + esc(t.u) + "</span>" + arrow + '<span class="d">' + esc(t.d) + (t.revisao ? " · a confirmar" : "") + "</span></div>";
  }).join("");
}

/* Quadros de cotação */
function cell(c) {
  if (typeof c === "string") c = { t: c };
  return "<td" + (c.cls ? ' class="' + esc(c.cls) + '"' : "") + ">" + esc(c.t) + (c.s ? '<span class="unit">' + esc(c.s) + "</span>" : "") + "</td>";
}
function bloco(b) {
  var h = b.titulo ? "<h4>" + esc(b.titulo) + "</h4>" : "";
  h += '<div class="scroll"><table><thead><tr>' + b.colunas.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
    b.linhas.map(function (l) { return "<tr>" + l.map(cell).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  var fs = b.fontes || [];
  var nota = fs.map(function (f) { return link(f.t, f.u); }).join(" · ");
  if (b.nota) h += '<p class="sub" style="margin:10px 0 0">' + esc(b.nota) + "</p>";
  if (nota) h += '<p class="sub" style="margin:10px 0 0">' + nota + "</p>";
  return h;
}
/* Cartão de preço da página inicial: o quê, onde, quanto e de quando */
var UNIDADES = { "R$/@": "por arroba", "R$/sc": "por saca", "R$/litro": "por litro", "R$/kg": "por kg" };
function statLabel(k) {
  if (/^Boi Minas.*prazo/i.test(k)) return "Boi gordo · média de Minas a prazo";
  if (/^Boi Minas/i.test(k)) return "Boi gordo · média de Minas";
  if (/^Caf. Guaxup/i.test(k)) return "Café arábica · Guaxupé";
  return /^Boi Sul de Minas/i.test(k) ? "Boi à vista · Sul de Minas" : k;
}
function statData(d) {
  d = String(d || "");
  var mensal = /^(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\/(\d{2}|\d{4})$/i.exec(d);
  if (mensal) {
    var meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
    var mes = meses.find(function (nome) { return nome.slice(0, 3) === mensal[1].toLowerCase(); });
    var ano = mensal[2].length === 2 ? "20" + mensal[2] : mensal[2];
    return { txt: "Referência mensal · " + mes + " de " + ano, old: false };
  }
  var m = d.match(/^(\d{2})\/(\d{2})(?:,\s*fech\.?)?$/);
  if (!m) return { txt: d ? "Referência: " + d : "Sem data", old: false };
  var now = new Date(), dt = new Date(now.getFullYear(), +m[2] - 1, +m[1]);
  if (dt.getTime() > now.getTime() + 86400000) dt.setFullYear(dt.getFullYear() - 1);
  var dias = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - dt) / 86400000);
  var data = m[1] + "/" + m[2];
  return { txt: (/fech/.test(d) ? "Fechamento em " : "Última cotação em ") + data, old: dias >= 4 };
}
/* Início: só quatro destaques (boi, leite, soja e café); as demais praças ficam em Cotações */
var ICONES = { boi: "🐂", leite: "🥛", soja: "🌱", milho: "🌽", cafe: "☕", feijao: "🫘", frango: "🍗" };
function iconeDe(k) {
  if (/^Boi/i.test(k)) return ICONES.boi; if (/^Leite/i.test(k)) return ICONES.leite; if (/^Soja/i.test(k)) return ICONES.soja;
  if (/^Milho/i.test(k)) return ICONES.milho; if (/^Caf/i.test(k)) return ICONES.cafe; if (/^Feij/i.test(k)) return ICONES.feijao; if (/^Frango/i.test(k)) return ICONES.frango; return "";
}
function destaquesHome(t) {
  var pick = [/^Boi Minas/i, /^Leite/i, /^Soja/i, /^Caf/i], out = [];
  pick.forEach(function (re) { var x = t.filter(function (y) { return re.test(y.k); })[0]; if (x && out.indexOf(x) < 0) out.push(x); });
  return out.length >= 2 ? out : t.slice(0, 4);
}
function variacaoEmReais(t) {
  var par = t.comparacao;
  if (t.revisao || !par || !par.dataAnterior) return "";
  if (!par || !t.fonte || par.fonte !== t.fonte.t || par.produto !== t.k ||
      par.unidade !== t.u || par.data !== t.d || par.atual !== t.v ||
      !Number.isFinite(par.anterior) || par.anterior <= 0) return "";
  var atual = Number(t.v.replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(atual)) return "";
  var centavos = Math.round(atual * 100) - Math.round(par.anterior * 100);
  if (!centavos) return "Sem alteração desde a cotação anterior";
  var valor = (Math.abs(centavos) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (centavos > 0 ? "+" : "−") + "R$ " + valor + " " + (UNIDADES[t.u] || t.u) + " desde a cotação anterior";
}
function statCard(t) {
  var arrow = t.dir > 0 ? '<span class="up" aria-label="em alta"> ▲</span>' : t.dir < 0 ? '<span class="down" aria-label="em queda"> ▼</span>' : "";
  var fonte = t.fonte && t.fonte.t && safeUrl(t.fonte.u)
    ? '<div class="u">Fonte: ' + link(t.fonte.t, t.fonte.u) + "</div>" : "";
  var variacao = t.revisao ? "" : variacaoEmReais(t);
  var detalhe = variacao ? '<div class="u">' + esc(variacao) + "</div>" : "";
  var dd = statData(t.d), un = UNIDADES[t.u] || t.u;
  return '<div class="stat"><div class="k"><span class="ic" aria-hidden="true">' + iconeDe(t.k) + "</span> " + esc(statLabel(t.k)) + '</div><div class="v">R$ ' + esc(t.v) + arrow + '</div><div class="u">' + esc(un) + '</div><div class="d' + (dd.old ? " old" : "") + '">' + esc(dd.txt) + (t.revisao ? " · reconfirmação pendente" : "") + "</div>" + detalhe + fonte + "</div>";
}
function painel(p) {
  var h = '<div class="panel q' + (p.wide ? " wide" : "") + '"><h3><span class="ttl"><svg class="ico" viewBox="0 0 32 32" aria-hidden="true">' + (ICONS[p.icone] || "") + "</svg>" + esc(p.titulo) + "</span>" + (p.sub ? ' <span class="sub">' + esc(p.sub) + "</span>" : "") + "</h3>";
  if (p.vazio) h += '<p class="empty">' + esc(p.vazio) + "</p>";
  var bl = p.blocos || [];
  if (p.duasColunas && bl.length) h += '<div class="cafe-grid"><div>' + bloco(bl[0]) + '</div><div class="stack">' + bl.slice(1).map(function (b) { return "<div>" + bloco(b) + "</div>"; }).join("") + "</div></div>";
  else h += bl.map(bloco).join("");
  if (p.rodape) h += '<p class="sub" style="margin:14px 0 0">' + esc(p.rodape) + "</p>";
  return h + "</div>";
}

/* Notícias: item com tema, fonte, data e por que importa */
function noticia(n) {
  var tema = TEMAS[n.tema] || n.categoria || "";
  var val = n.validade && !isNaN(Date.parse(n.validade)) ? "válido até " + new Date(n.validade).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(",", "") : "";
  var meta = [tema, n.regiao, n.fonte, n.data, n.status, val].filter(Boolean).map(esc).join(" · ");
  var why = n.impacto || n.impacto_mg;
  var wa = safeUrl(n.url) ? ' <a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(n.titulo + " " + n.url) + '" aria-label="Enviar esta notícia no WhatsApp">Enviar no WhatsApp</a>' : "";
  return '<li><div class="meta">' + meta + "</div>" + link(n.titulo, n.url) + (why ? '<span class="why"><b>Por que importa:</b> ' + esc(why) + "</span>" : "") + (wa ? '<div class="share">' + wa + "</div>" : "") + "</li>";
}
function alertaEditorial(n) {
  return n.alerta === true || /\balerta(s)?\b|\baviso(s)? meteorol[oó]gico(s)?\b/i.test(n.titulo || "");
}
function noticiaVigente(n, agora) {
  var v = n.validade ? Date.parse(n.validade) : NaN;
  if (!isNaN(v)) return v >= agora;
  return !alertaEditorial(n);
}
function recentes(items, agora) {
  var limite = new Date(agora - 15 * 86400000).toISOString().slice(0, 10).replace(/-/g, "");
  var hoje = new Date(agora).toISOString().slice(0, 10).replace(/-/g, "");
  return items.filter(function(n) { var d = parseBR(n.data); return d >= +limite && d <= +hoje; });
}
function noticiasUnicas(items) {
  var seen = {}; return items.filter(function(n) {
    var k = (n.url || n.titulo || "").trim().toLowerCase().replace(/\/$/, "");
    if (!k || seen[k]) return false; seen[k] = true; return true;
  });
}
function destaqueProduto(n) { var s = (n.titulo || "").toLowerCase(); if (/^feijão/.test(s)) return "feijao"; if (/^café/.test(s)) return "cafe"; if (/^soja/.test(s)) return "soja"; if (/^milho/.test(s)) return "milho"; if (/boi|bovino/.test(s)) return "boi"; return n.tema || "geral"; }
function selecionarDestaques(items) { var out = [], seen = {}; noticiasUnicas(items).slice().sort(function(a,b) { return (a.tipo === "boletim") - (b.tipo === "boletim"); }).forEach(function (n) { var k = destaqueProduto(n); if (out.length < 3 && !seen[k]) { seen[k] = true; out.push(n); } }); return out; }
function destaqueImagem(n) { return n.tema === "boi" || n.tema === "leite" ? "assets/hero-cotacoes.jpg" : n.tema === "tecnologia" || n.tema === "producao" ? "assets/hero-dicas.jpg" : "assets/hero-sul-de-minas.jpg"; }
function destaqueCard(n) { var tema = TEMAS[n.tema] || n.categoria || "Agro"; return '<article class="featured-card"><a href="' + esc(safeUrl(n.url) || "#") + '" target="_blank" rel="noopener"><img src="' + esc(n.imagemAutorizada === true ? safeImage(n.imagem) : destaqueImagem(n)) + '" alt="Imagem ilustrativa" loading="lazy"><div class="featured-body"><div class="meta">' + [tema, n.regiao, n.fonte, n.data].filter(Boolean).map(esc).join(" · ") + '</div><h3>' + esc(n.titulo) + '</h3>' + (n.impacto ? '<p>' + esc(n.impacto) + '</p>' : "") + '</div></a></article>'; }
function newsList(items, lead) { return items.length ? items.map(function (n, i) { var h = noticia(n); return lead && i === 0 ? h.replace("<li>", '<li class="lead">') : h; }).join("") : '<li class="sub">Nenhuma notícia neste filtro.</li>'; }

/* Dicas e artigos */
function dicaCard(d) {
  var meta = [AREAS[d.area || d.cultura] || d.area || d.cultura, d.regiao, d.epoca].filter(Boolean).map(esc).join(" · ");
  return '<article class="tip-card"><div class="meta">' + meta + "</div><h3>" + esc(d.titulo) + "</h3><p>" + esc(d.texto) + '</p><div class="src">Fonte: ' + link(d.fonte, d.url) + (d.data ? ", " + esc(d.data) : "") + "</div></article>";
}
function artigoLi(a) {
  var meta = [AREAS[a.area || a.cultura] || "", a.fonte, a.data].filter(Boolean).map(esc).join(" · ");
  return '<li><div class="meta">' + meta + "</div>" + link(a.titulo, a.url) + "</li>";
}
function dicaDoDia(dicas) {
  if (!dicas.length) return "";
  var now = new Date(), start = new Date(now.getFullYear(), 0, 0);
  var doy = Math.floor((now - start) / 864e5);
  var d = dicas[doy % dicas.length];
  var meta = [AREAS[d.area || d.cultura] || "", d.epoca].filter(Boolean).map(esc).join(" · ");
  return '<div class="tip-day"><div class="meta">Dica do dia · ' + meta + "</div><h3>" + esc(d.titulo) + "</h3><p>" + esc(d.texto) + '</p><div class="sub">Fonte: ' + link(d.fonte, d.url) + (d.data ? ", " + esc(d.data) : "") + "</div></div>";
}

/* Dólar */
var fmt3 = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
function pctTxt(p) { return (p >= 0 ? "+" : "−") + Math.abs(p).toFixed(2).replace(".", ",") + "%"; }
function showDollar(d) {
  var dir = d.variacaoPct < 0 ? "down" : d.variacaoPct > 0 ? "up" : "";
  var arrow = d.variacaoPct < 0 ? "▼ " : d.variacaoPct > 0 ? "▲ " : "";
  var v = "R$ " + fmt3.format(d.valor);
  setText("nav-v", v);
  setText("nav-pct", arrow + Math.abs(d.variacaoPct).toFixed(2).replace(".", ",") + "%");
  if ($("nav-pct")) $("nav-pct").className = dir;
  setText("nav-t", d.live ? d.hora : d.data.slice(0, 5) + " · " + d.hora);
  if ($("nav-usd")) $("nav-usd").title = "Dólar à vista às " + d.hora + " de " + d.data + ". " + (d.live ? "Atualizado ao abrir a página." : "Fonte: " + d.fonte + ".");
  if (!$("usd-val")) return;
  setText("usd-val", v);
  setText("usd-chg", arrow + pctTxt(d.variacaoPct) + " às " + d.hora);
  $("usd-chg").className = "chg " + dir;
  setText("usd-date", d.data);
  setText("usd-type", d.tipo);
  setText("usd-ptax", d.ptax || "—");
}
function renderDollarTable(d) {
  if (!$("usd-rows")) return;
  setHtml("usd-rows", d.linhas.map(function (l) {
    return "<tr><td>" + esc(l.hora) + (l.sub ? '<span class="unit">' + esc(l.sub) + "</span>" : "") + '</td><td class="val">' + esc(l.valor) + "</td><td" + (l.cls ? ' class="' + esc(l.cls) + '"' : "") + ">" + esc(l.variacao) + "</td><td>" + link(l.fonte, l.url) + "</td></tr>";
  }).join(""));
  setText("usd-note", d.nota || "");
}
function liveDollar(base) {
  fetch(AWESOME).then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); }).then(function (j) {
    var u = j.USDBRL, valor = +u.ask, pct = +u.pctChange;
    if (!isFinite(valor) || !isFinite(pct) || valor < 3 || valor > 10) throw new Error("valor");
    var m = /(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(u.create_date || "");
    if (!m) throw new Error("data");
    showDollar({ valor: valor, variacaoPct: pct, hora: m[4] + "h" + m[5], data: m[3] + "/" + m[2] + "/" + m[1], tipo: "Ao vivo, atualizado ao abrir a página", ptax: base.ptax, fonte: "AwesomeAPI", live: true });
  }).catch(function () {});
}

/* Preços (todas as páginas usam a faixa e o dólar; Início e Cotações usam mais) */
function loadCotacoes() {
  getJson("data/cotacoes.json").then(function (data) {
    setHtml("ticker", tickerHtml(data.ticker, false) + tickerHtml(data.ticker, true));
    showDollar({ valor: data.dolar.valor, variacaoPct: data.dolar.variacaoPct, hora: data.dolar.hora, data: data.dolar.data, tipo: data.dolar.tipo, ptax: data.dolar.ptax, fonte: data.dolar.fonte, live: false });
    liveDollar(data.dolar);
    var st = stampText(data.atualizadoEm), tag = $("cot-tag");
    if (tag && st) {
      if (st.ageH > 30) { tag.textContent = "Preços de " + st.text + ", podem estar desatualizados"; tag.className = "tag"; }
      else { tag.textContent = "Atualizado em " + st.text; tag.className = "tag live"; }
    }
    if (PAGE === "cotacoes") {
      setText("aviso", data.aviso || "");
      setHtml("panel-quadros", data.paineis.map(painel).join(""));
      if (window.initCotTool) window.initCotTool(data);
      renderDollarTable(data.dolar);
    }
    if (PAGE === "inicio") {
      setHtml("home-stats", destaquesHome(data.ticker).map(statCard).join(""));
    }
  }).catch(function () {
    setHtml("ticker", "");
    if ($("aviso")) setText("aviso", "Não foi possível carregar as cotações agora. Atualize a página em instantes.");
    if ($("panel-agro")) setHtml("cot-tool", '<p class="empty">Cotações indisponíveis agora.</p>');
    if ($("cot-tag")) { setText("cot-tag", "Indisponível"); $("cot-tag").className = "tag"; }
    if ($("home-stats")) fail("home-stats", "Preços indisponíveis agora.");
  });
}

/* Notícias do mercado */
function loadNoticias() {
  getJson("data/noticias.json").then(function (d) {
    var agora = Date.now();
    var itens = noticiasUnicas(recentes((d.itens || []).filter(function(n) { return noticiaVigente(n, agora); }), agora).sort(byDateDesc));
    var st = stampText(d.atualizadoEm);
    if (st) setText("news-stamp", "Atualizado em " + st.text);
    if (PAGE === "inicio") { var destaques = selecionarDestaques(itens); setHtml("home-featured-news", destaques.map(destaqueCard).join("") || '<p class="empty">Nenhum destaque disponível.</p>'); setHtml("home-news", newsList(itens.filter(function(n) { return destaques.indexOf(n) < 0; }).slice(0, 6), true)); }
    if (PAGE === "noticias") dualFilter("news-chips", "news-reg-chips", "news-list", itens);
    if (PAGE === "cotacoes") setHtml("cot-news", newsList(itens.filter(function (n) { return n.tema !== "geral"; }).slice(0, 6)));
  }).catch(function () {
    ["home-news", "news-list", "cot-news"].forEach(function (id) { if ($(id)) setHtml(id, '<li class="sub">Notícias indisponíveis agora. Atualize a página em instantes.</li>'); });
  });
}

/* Notícias: filtro por tema e por região ao mesmo tempo */
function dualFilter(temaId, regId, listId, items) {
  var bt = $(temaId), br = $(regId), list = $(listId);
  if (!bt || !list) return;
  var sel = { t: "todas", r: "todas" };
  function chaves(fn) { var out = [], seen = {}; items.forEach(function (n) { var k = fn(n); if (k && !seen[k]) { seen[k] = 1; out.push(k); } }); return out; }
  function monta(box, tipo, keys, labels, rotuloTodas) {
    if (!box) return;
    if (keys.length < 2) { box.hidden = true; return; }
    box.innerHTML = ["todas"].concat(keys).map(function (k) { return '<button type="button" data-k="' + esc(k) + '" aria-pressed="false">' + esc(k === "todas" ? rotuloTodas : (labels[k] || k)) + "</button>"; }).join("");
    Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) { b.addEventListener("click", function () { sel[tipo] = b.getAttribute("data-k"); draw(); }); });
  }
  function marca(box, tipo) { if (box) Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-k") === sel[tipo] ? "true" : "false"); }); }
  function draw() {
    list.innerHTML = newsList(items.filter(function (n) { return (sel.t === "todas" || n.tema === sel.t) && (sel.r === "todas" || n.regiao === sel.r); }), sel.t === "todas" && sel.r === "todas");
    marca(bt, "t"); marca(br, "r");
  }
  var regs = chaves(function (n) { return n.regiao; }).sort(function (a, b) { return a === "Brasil" ? 1 : b === "Brasil" ? -1 : a === "Minas Gerais" ? -1 : b === "Minas Gerais" ? 1 : a.localeCompare(b); });
  monta(bt, "t", chaves(function (n) { return n.tema; }), TEMAS, "Todos os temas");
  monta(br, "r", regs, {}, "Todas as regiões");
  draw();
}

/* Minas por região (data/regioes.json) */
function loadRegioes() {
  if (PAGE !== "inicio" || !$("regioes")) return;
  getJson("data/regioes.json").then(function (d) {
    if (!d || !d.linhas || !d.colunas) return;
    var barras = d.linhas.slice().sort(function (a, b) { return parseFloat(String(b[3]).replace(",", ".")) - parseFloat(String(a[3]).replace(",", ".")); }).map(function (l) { var pc = parseFloat(String(l[3]).replace("%", "").replace(",", ".")); return isFinite(pc) ? '<div class="bar-row"><span class="bar-l">' + esc(l[0]) + '</span><span class="bar-t"><span class="bar-f" style="width:' + Math.max(2, pc) + '%"></span></span><span class="bar-v">' + esc(l[3]) + "</span></div>" : ""; }).join("");
    var h = '<h3>' + esc(d.titulo) + '</h3><div class="bars" role="img" aria-label="Participação de cada região na produção de café de Minas">' + barras + '</div><div class="scroll"><table class="regt"><thead><tr>' + d.colunas.map(function (c, i) { return "<th" + (i ? ' class="num"' : "") + ">" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      d.linhas.map(function (l) { return "<tr>" + l.map(function (c, i) { return "<td" + (i ? ' class="val"' : "") + ">" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") +
      (d.total ? '<tr class="tot">' + d.total.map(function (c, i) { return "<td" + (i ? ' class="val"' : "") + ">" + esc(c) + "</td>"; }).join("") + "</tr>" : "") + "</tbody></table></div>";
    h += '<p class="sub" style="margin:10px 0 0">' + esc(d.nota || "") + (d.fonte ? " Fonte: " + link(d.fonte.t, d.fonte.u) + "." : "") + "</p>";
    setHtml("reg-panel", h);
    if (d.subtitulo) setText("reg-sub", d.subtitulo);
    $("regioes").hidden = false;
  }).catch(function () {});
}

/* Notícias do clima e links oficiais */
function loadClimaDados() {
  getJson("data/clima.json").then(function (d) {
    var agora = Date.now();
    var itens = (d.noticias || []).filter(function(n) { return noticiaVigente(n, agora); }).slice().sort(byDateDesc);
    if (PAGE === "inicio") setHtml("home-clima-news", newsList(itens.slice(0, 3)));
    if (PAGE === "clima") {
      chipFilter("clima-chips", "clima-news", itens, function (n) { return n.regiao; }, {}, newsList);
      if ($("clima-historico")) setHtml("clima-historico", newsList(noticiasUnicas((d.historico || []).concat((d.noticias || []).filter(function(n) { return !noticiaVigente(n, agora); }))).sort(byDateDesc)) || '<li class="sub">Nenhum alerta encerrado.</li>');
      setHtml("clima-links", (d.links || []).map(function (l) {
        var u = safeUrl(l.url);
        return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener"><strong>' + esc(l.nome) + "</strong><span>" + esc(l.serve_para) + "</span></a>" : "";
      }).join(""));
      var s = d.sazonal;
      if (s && s.texto) {
        setHtml("clima-sazonal", '<div class="panel outlook"><h3>Perspectiva para os próximos meses</h3><p style="margin:0 0 8px">' + esc(s.texto) + '</p><p class="sub" style="margin:0">Fonte: ' + link(s.fonte, s.url) + (s.data ? ", " + esc(s.data) : "") + "</p></div>");
      } else if ($("clima-sazonal")) $("clima-sazonal").hidden = true;
    }
  }).catch(function () {
    ["home-clima-news", "clima-news"].forEach(function (id) { if ($(id)) setHtml(id, '<li class="sub">Notícias do clima indisponíveis agora.</li>'); });
  });
}

/* Dicas e artigos técnicos */
var AREA_GRUPOS = { lavoura: ["cafe", "milho", "soja", "feijao", "geral"], pecuaria: ["corte", "recria", "leite"] };
function loadRegional() { if (PAGE !== "inicio" || !$("home-regional")) return; getJson("data/regional.json").then(function(d) { setHtml("home-regional", (d.itens || []).map(function(x) { var a = safeUrl(x.url) ? '<a class="more" href="' + esc(x.url) + '" target="_blank" rel="noopener">Ler fonte / confirmar agenda →</a>' : ""; return '<article class="regional-card"><div class="meta">' + esc(x.tipo + (x.regiao ? " · " + x.regiao : "")) + '</div><h3>' + esc(x.titulo) + '</h3><p>' + esc(x.texto) + '</p><span class="tag">' + esc(x.status) + '</span>' + a + '</article>'; }).join("") || '<p class="empty">Conteúdo regional em preparação.</p>'); }).catch(function() { setHtml("home-regional", '<p class="empty">Conteúdo regional em preparação.</p>'); }); }
function loadDicas() {
  getJson("data/dicas.json").then(function (d) {
    var dicas = d.dicas || [], artigos = (d.artigos || []);
    if (PAGE === "inicio") setHtml("home-dica", dicaDoDia(dicas) || '<p class="sub">Sem dicas no momento.</p>');
    if (PAGE === "dicas") {
      var st = stampText(d.atualizadoEm);
      if (st) setText("dicas-stamp", "Atualizado em " + st.text);
      chipFilter("dicas-chips", "dicas-list", dicas, function (x) { return x.area || x.cultura; }, AREAS, function (l) { return l.length ? l.map(dicaCard).join("") : '<p class="sub">Nenhuma dica neste filtro.</p>'; }, anuncioDicas);
      setHtml("artigos-lav", artigos.filter(function (a) { return AREA_GRUPOS.lavoura.indexOf(a.area || a.cultura) >= 0; }).map(artigoLi).join("") || '<li class="sub">Sem leituras no momento.</li>');
      setHtml("artigos-pec", artigos.filter(function (a) { return AREA_GRUPOS.pecuaria.indexOf(a.area || a.cultura) >= 0; }).map(artigoLi).join("") || '<li class="sub">Sem leituras no momento.</li>');
    }
    if (PAGE === "noticias") {
      setHtml("prod-lav", artigos.filter(function (a) { return AREA_GRUPOS.lavoura.indexOf(a.area || a.cultura) >= 0; }).slice(0, 5).map(artigoLi).join("") || '<li class="sub">Sem leituras no momento.</li>');
      setHtml("prod-pec", artigos.filter(function (a) { return AREA_GRUPOS.pecuaria.indexOf(a.area || a.cultura) >= 0; }).slice(0, 5).map(artigoLi).join("") || '<li class="sub">Sem leituras no momento.</li>');
    }
  }).catch(function () {
    ["home-dica", "dicas-list", "artigos-lav", "artigos-pec", "prod-lav", "prod-pec"].forEach(function (id) { if ($(id)) setHtml(id, '<p class="sub">Conteúdo indisponível agora. Atualize a página em instantes.</p>'); });
  });
}

/* Anúncios do Meu Gado (data/anuncios.json), sempre marcados como anúncio */
var adTopPronto = false, adSecaoPronta = false, adGadoOk = false;
function adUrl(u, placement) {
  var s = safeUrl(u); if (!s) return "";
  try {
    var x = new URL(s);
    x.searchParams.set("utm_source", "prosa-do-campo");
    x.searchParams.set("utm_medium", "anuncio");
    x.searchParams.set("utm_campaign", "meu-gado");
    x.searchParams.set("prosa_placement", placement);
    x.searchParams.set("prosa_click_id", "pc_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8));
    return x.toString();
  } catch (e) { return s; }
}
function trackAdClicks(root) {
  if (!root) return;
  Array.prototype.forEach.call(root.querySelectorAll("a[data-ad-placement]"), function (a) {
    a.addEventListener("click", function () {
      var p = { event: "meu_gado_anuncio_clique", placement: a.getAttribute("data-ad-placement"), url: a.href, source: "prosa-do-campo" };
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(p);
      if (typeof window.gtag === "function") window.gtag("event", "meu_gado_anuncio_clique", p);
    });
  });
}
function anuncioDicas(area) {
  adGadoOk = area === "corte" || area === "recria" || area === "leite";
  aplicaAnuncios();
}
function aplicaAnuncios() {
  var a = $("ad-top"), s = $("meu-gado");
  if (a && adTopPronto) a.hidden = false;
  if (s && adSecaoPronta) s.hidden = false;
}
function loadAnuncios() {
  getJson("data/anuncios.json").then(function (d) {
    var t = d.topo;
    if (t && safeUrl(t.url) && $("ad-top")) {
      setHtml("ad-top", '<a class="ad-banner wrap" data-ad-placement="topo" href="' + esc(adUrl(t.url, "topo")) + '" target="_blank" rel="sponsored noopener" aria-label="Anúncio: ' + esc(t.titulo) + '"><img class="ad-logo" src="assets/meu-gado-logo.png" width="96" height="96" alt="Meu Gado"><span class="ad-txt"><span class="ad-lab">Anúncio · Meu Gado</span><strong>' + esc(t.titulo) + "</strong><span class=\"ad-sub\">" + esc(t.texto) + '</span><span class="btn">' + esc(t.botao) + '</span></span><img class="ad-photo" src="assets/meu-gado-rebanho.jpg" width="626" height="418" alt="Rebanho nelore pastando em Minas Gerais"></a>');
      trackAdClicks($("ad-top"));
      adTopPronto = true;
      aplicaAnuncios();
    }
    var cards = (d.cards || []).filter(function (c) { return safeUrl(c.url); });
    if (!cards.length || !$("meu-gado")) return;
    setHtml("ads-cards", cards.map(function (c) {
      return '<article class="tip-card ad-card"><div class="meta">Anúncio · ' + esc(c.tag) + "</div><h3>" + esc(c.titulo) + "</h3><p>" + esc(c.texto) + '</p><a class="btn" data-ad-placement="card" href="' + esc(adUrl(c.url, "card")) + '" target="_blank" rel="sponsored noopener">' + esc(c.botao) + "</a></article>";
    }).join(""));
    var x = d.destaque;
    if (x && safeUrl(x.url)) setHtml("ads-destaque", '<div class="ad-wide"><div><div class="meta">Anúncio · ' + esc(d.marca || "Meu Gado") + "</div><h3>" + esc(x.titulo) + "</h3><p>" + esc(x.texto) + '</p></div><a class="btn" data-ad-placement="destaque" href="' + esc(adUrl(x.url, "destaque")) + '" target="_blank" rel="sponsored noopener">' + esc(x.botao) + "</a></div>");
    trackAdClicks($("meu-gado"));
    adSecaoPronta = true;
    aplicaAnuncios();
  }).catch(function () {});
}

/* Clima */
var CITIES = [
  { n: "Alfenas", lat: -21.43, lon: -45.95, g: "Sul de Minas" },
  { n: "Andradas", lat: -22.07, lon: -46.57, g: "Sul de Minas" },
  { n: "Areado", lat: -21.36, lon: -46.14, g: "Sul de Minas" },
  { n: "Boa Esperança", lat: -21.09, lon: -45.57, g: "Sul de Minas" },
  { n: "Cambuquira", lat: -21.85, lon: -45.30, g: "Sul de Minas" },
  { n: "Campanha", lat: -21.84, lon: -45.40, g: "Sul de Minas" },
  { n: "Campos Gerais", lat: -21.24, lon: -45.76, g: "Sul de Minas" },
  { n: "Carmo de Minas", lat: -22.12, lon: -45.13, g: "Sul de Minas" },
  { n: "Cássia", lat: -20.58, lon: -46.92, g: "Sul de Minas" },
  { n: "Caxambu", lat: -21.98, lon: -44.93, g: "Sul de Minas" },
  { n: "Elói Mendes", lat: -21.61, lon: -45.57, g: "Sul de Minas" },
  { n: "Extrema", lat: -22.85, lon: -46.32, g: "Sul de Minas" },
  { n: "Guaxupé", lat: -21.31, lon: -46.71, g: "Sul de Minas" },
  { n: "Itajubá", lat: -22.42, lon: -45.45, g: "Sul de Minas" },
  { n: "Lavras", lat: -21.25, lon: -45.00, g: "Sul de Minas" },
  { n: "Machado", lat: -21.68, lon: -45.92, g: "Sul de Minas" },
  { n: "Monte Santo de Minas", lat: -21.19, lon: -46.98, g: "Sul de Minas" },
  { n: "Muzambinho", lat: -21.37, lon: -46.53, g: "Sul de Minas" },
  { n: "Nepomuceno", lat: -21.23, lon: -45.23, g: "Sul de Minas" },
  { n: "Ouro Fino", lat: -22.28, lon: -46.37, g: "Sul de Minas" },
  { n: "Paraguaçu", lat: -21.55, lon: -45.74, g: "Sul de Minas" },
  { n: "Passos", lat: -20.72, lon: -46.61, g: "Sul de Minas" },
  { n: "Poços de Caldas", lat: -21.79, lon: -46.56, g: "Sul de Minas" },
  { n: "Pouso Alegre", lat: -22.23, lon: -45.94, g: "Sul de Minas" },
  { n: "Santa Rita do Sapucaí", lat: -22.25, lon: -45.71, g: "Sul de Minas" },
  { n: "São Lourenço", lat: -22.12, lon: -45.05, g: "Sul de Minas" },
  { n: "São Sebastião do Paraíso", lat: -20.92, lon: -46.99, g: "Sul de Minas" },
  { n: "Três Corações", lat: -21.69, lon: -45.25, g: "Sul de Minas" },
  { n: "Três Pontas", lat: -21.37, lon: -45.51, g: "Sul de Minas" },
  { n: "Varginha", lat: -21.55, lon: -45.43, g: "Sul de Minas" },
  { n: "Campo Belo", lat: -20.90, lon: -45.28, g: "Centro-Oeste" },
  { n: "Divinópolis", lat: -20.14, lon: -44.88, g: "Centro-Oeste" },
  { n: "Araguari", lat: -18.65, lon: -48.19, g: "Triângulo" },
  { n: "Uberaba", lat: -19.75, lon: -47.93, g: "Triângulo" },
  { n: "Uberlândia", lat: -18.92, lon: -48.28, g: "Triângulo" },
  { n: "Patos de Minas", lat: -18.58, lon: -46.52, g: "Alto Paranaíba" },
  { n: "Patrocínio", lat: -18.94, lon: -46.99, g: "Alto Paranaíba" },
  { n: "Paracatu", lat: -17.22, lon: -46.87, g: "Noroeste" },
  { n: "Unaí", lat: -16.36, lon: -46.91, g: "Noroeste" },
  { n: "Montes Claros", lat: -16.73, lon: -43.86, g: "Norte de Minas" },
  { n: "Governador Valadares", lat: -18.85, lon: -41.95, g: "Vale do Rio Doce" },
  { n: "Juiz de Fora", lat: -21.76, lon: -43.35, g: "Zona da Mata" },
  { n: "Manhuaçu", lat: -20.26, lon: -42.03, g: "Zona da Mata" },
  { n: "Araxá", lat: -19.59, lon: -46.94, g: "Alto Paranaíba" },
  { n: "Ituiutaba", lat: -18.97, lon: -49.46, g: "Triângulo" },
  { n: "Frutal", lat: -20.03, lon: -48.94, g: "Triângulo" },
  { n: "Formiga", lat: -20.46, lon: -45.43, g: "Centro-Oeste" },
  { n: "Oliveira", lat: -20.70, lon: -44.83, g: "Centro-Oeste" },
  { n: "Pará de Minas", lat: -19.86, lon: -44.61, g: "Centro-Oeste" },
  { n: "Sete Lagoas", lat: -19.46, lon: -44.25, g: "Região Central" },
  { n: "Curvelo", lat: -18.76, lon: -44.43, g: "Região Central" },
  { n: "Itabira", lat: -19.62, lon: -43.23, g: "Região Central" },
  { n: "Conselheiro Lafaiete", lat: -20.66, lon: -43.79, g: "Região Central" },
  { n: "Barbacena", lat: -21.23, lon: -43.77, g: "Campo das Vertentes" },
  { n: "Viçosa", lat: -20.75, lon: -42.88, g: "Zona da Mata" },
  { n: "Muriaé", lat: -21.13, lon: -42.37, g: "Zona da Mata" },
  { n: "Ponte Nova", lat: -20.41, lon: -42.91, g: "Zona da Mata" },
  { n: "Ipatinga", lat: -19.47, lon: -42.54, g: "Vale do Aço" },
  { n: "Pirapora", lat: -17.35, lon: -44.94, g: "Norte de Minas" },
  { n: "Janaúba", lat: -15.80, lon: -43.31, g: "Norte de Minas" },
  { n: "Diamantina", lat: -18.24, lon: -43.60, g: "Jequitinhonha e Mucuri" },
  { n: "Teófilo Otoni", lat: -17.86, lon: -41.51, g: "Jequitinhonha e Mucuri" },
  { n: "Almenara", lat: -16.18, lon: -40.69, g: "Jequitinhonha e Mucuri" },
  { n: "Belo Horizonte", lat: -19.92, lon: -43.94, g: "Região Central" }
];
var current = CITIES.filter(function (c) { return c.n === "Belo Horizonte"; })[0];
function wmoIcon(c) {
  if (c === 0) return "☀️"; if (c <= 2) return "⛅"; if (c === 3) return "☁️"; if (c === 45 || c === 48) return "🌫️";
  if (c >= 51 && c <= 57) return "🌦️"; if (c >= 61 && c <= 67) return "🌧️"; if (c >= 80 && c <= 82) return "🌦️"; if (c >= 95) return "⛈️"; return "🌤️";
}
var WMO = function (c) {
  if (c === 0) return "Céu limpo";
  if (c <= 2) return "Poucas nuvens";
  if (c === 3) return "Nublado";
  if (c === 45 || c === 48) return "Neblina";
  if (c >= 51 && c <= 57) return "Garoa";
  if (c >= 61 && c <= 67) return "Chuva";
  if (c >= 80 && c <= 82) return "Pancadas";
  if (c >= 95) return "Trovoadas";
  return "Variável";
};
function sampleWeather() {
  var t0 = new Date(), days = [], mins = [4.5, 2.5, 1.5, 6, 9], maxs = [24, 21, 19, 22, 25], rain = [0, 2, 0, 34, 12], codes = [1, 3, 0, 82, 61];
  for (var i = 0; i < 5; i++) days.push({ date: new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + i), min: mins[i], max: maxs[i], rain: rain[i], code: codes[i] });
  return { now: { temp: 21, code: 1 }, days: days, live: false };
}
function fetchWeather(c) {
  var url = "https://api.open-meteo.com/v1/forecast?latitude=" + c.lat + "&longitude=" + c.lon +
    "&current=temperature_2m,weather_code&daily=temperature_2m_min,temperature_2m_max,precipitation_sum,precipitation_probability_max,weather_code&timezone=America%2FSao_Paulo&forecast_days=5";
  return fetch(url).then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); }).then(function (j) {
    var days = j.daily.time.map(function (s, i) {
      var p = s.split("-");
      return { date: new Date(+p[0], +p[1] - 1, +p[2]), min: j.daily.temperature_2m_min[i], max: j.daily.temperature_2m_max[i], rain: j.daily.precipitation_sum[i], prob: j.daily.precipitation_probability_max ? j.daily.precipitation_probability_max[i] : null, code: j.daily.weather_code[i] };
    });
    return { now: { temp: j.current.temperature_2m, code: j.current.weather_code }, days: days, live: true };
  });
}
var fmtDay = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
function placeHtml(c) {
  return esc(c.n) + " · " + esc(c.g) + (PAGE === "inicio" ? ' <a href="clima.html">trocar cidade</a>' : "");
}
function chuvaTresDias(dias) {
  var tres = dias.slice(0, 3);
  if (tres.length !== 3 || !tres.every(function (d) { return Number.isFinite(d.rain) && d.rain >= 0; })) return "";
  var mm = tres.reduce(function (soma, dia) { return soma + dia.rain; }, 0);
  return "Chuva prevista no município, hoje e nos próximos dois dias: " +
    mm.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mm";
}
function renderWeather(c, w) {
  setText("wx-acumulado", w.live ? chuvaTresDias(w.days) : "");
  setHtml("wx-place", placeHtml(c));
  setText("wx-temp", Math.round(w.now.temp) + " °C");
  var p0 = w.days[0] && w.days[0].prob != null ? " · chance de chuva hoje: " + Math.round(w.days[0].prob) + "%" : "";
  setHtml("wx-cond", '<span class="wx-ic" aria-hidden="true">' + wmoIcon(w.now.code) + "</span> " + esc(WMO(w.now.code) + p0));
  var st = $("wx-status");
  if (st) { st.textContent = w.live ? "Previsão ao vivo" : "Exemplo da pré-visualização"; st.className = "tag" + (w.live ? " live" : ""); }
  var al = computeAlerts(w.days);
  setHtml("alerts", al.length
    ? al.map(function (a) { return '<div class="alert ' + a.k + '"><strong>' + esc(a.t) + "</strong>" + esc(a.m) + "</div>"; }).join("")
    : '<div class="alert ok"><strong>Sem alertas nos próximos 5 dias</strong>Nenhuma geada nem chuva forte prevista.</div>');
  setHtml("days", w.days.map(function (d, i) {
    var cls = "day" + (d.min <= 3 ? " frost" : "") + (d.rain >= 30 ? " heavy" : "");
    var name = i === 0 ? "Hoje" : fmtDay.format(d.date).replace(".", "");
    return '<div class="' + cls + '"><div class="dn">' + esc(name) + '</div><div class="wx-ic" aria-hidden="true">' + wmoIcon(d.code) + '</div><div class="dc">' + esc(WMO(d.code)) +
      '</div><div class="mm"><span>' + Math.round(d.min) + "°</span> / " + Math.round(d.max) + '°</div><div class="rain">' + Math.round(d.rain) + " mm" + (d.prob != null ? " · " + Math.round(d.prob) + "%" : "") + "</div></div>";
  }).join(""));
}
function weatherUnavailable(c) {
  setText("wx-acumulado", "");
  setHtml("wx-place", placeHtml(c));
  setText("wx-temp", "—");
  setText("wx-cond", "Previsão indisponível agora");
  var st = $("wx-status"); if (st) { st.textContent = "Indisponível"; st.className = "tag"; }
  setHtml("alerts", '<div class="alert warn"><strong>Não foi possível obter a previsão</strong>Atualize a página em instantes e consulte o INMET e a Defesa Civil.</div>');
  setHtml("days", "");
}
function computeAlerts(days) {
  var al = [];
  days.forEach(function (d, i) {
    var when = i === 0 ? "Hoje" : (i === 1 ? "Amanhã" : fmtDay.format(d.date));
    if (d.min <= 1) al.push({ k: "crit", t: "Geada provável · " + when, m: "Mínima prevista de " + Math.round(d.min) + " °C." });
    else if (d.min <= 3) al.push({ k: "warn", t: "Risco de geada · " + when, m: "Mínima prevista de " + Math.round(d.min) + " °C." });
    if (d.rain >= 50) al.push({ k: "crit", t: "Chuva muito forte · " + when, m: "Cerca de " + Math.round(d.rain) + " mm previstos." });
    else if (d.rain >= 30) al.push({ k: "warn", t: "Chuva forte · " + when, m: "Cerca de " + Math.round(d.rain) + " mm previstos." });
  });
  return al;
}
/* Faixa de alerta de clima no topo das páginas (cidade salva; some quando não há alerta) */
function loadBanner() {
  var box = $("wx-banner");
  if (!box || PAGE === "clima") return;
  var c = current;
  fetchWeather(c).then(function (w) {
    var al = computeAlerts(w.days);
    if (!al.length) { box.hidden = true; return; }
    al.sort(function (a, b) { return (a.k === "crit" ? 0 : 1) - (b.k === "crit" ? 0 : 1); });
    var top = al[0], mais = al.length - 1;
    box.className = "wx-banner " + top.k;
    box.innerHTML = '<div class="wrap"><span><strong>' + esc(top.t) + " em " + esc(c.n) + ".</strong> " + esc(top.m) + (mais > 0 ? " Mais " + mais + (mais === 1 ? " alerta" : " alertas") + "." : "") + ' <a href="clima.html">Ver previsão</a> · Confirme no INMET e na Defesa Civil.</span></div>';
    box.hidden = false;
  }).catch(function () { box.hidden = true; });
}
/* Instalar no celular */
var instalar = null;
function initInstall() {
  var box = $("install-box");
  try { if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(function () {}); } catch (e) {}
  if (!box) return;
  var standalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (standalone) return;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); instalar = e;
    box.innerHTML = '<button type="button" class="btn" id="bt-install">Instalar o Prosa do Campo no celular</button>';
    box.hidden = false;
    $("bt-install").addEventListener("click", function () { if (!instalar) return; instalar.prompt(); instalar.userChoice.then(function () { instalar = null; box.hidden = true; }); });
  });
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) { box.innerHTML = 'Para instalar no iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.'; box.hidden = false; }
}

function saveCity() { try { localStorage.setItem("prosa-cidade", JSON.stringify(current)); } catch (e) {} }
function loadWeather() {
  var c = current;
  fetchWeather(c).then(function (w) { if (current === c) renderWeather(c, w); })
    .catch(function () { if (current !== c) return; if (PREVIEW) renderWeather(c, sampleWeather()); else weatherUnavailable(c); });
}
function restoreCity() {
  try {
    var saved = JSON.parse(localStorage.getItem("prosa-cidade") || "null");
    if (saved && typeof saved.n === "string" && isFinite(saved.lat) && isFinite(saved.lon) && saved.lat < -14 && saved.lat > -23.5 && saved.lon > -52 && saved.lon < -39) {
      var known = CITIES.filter(function (c) { return c.n === saved.n; })[0];
      current = known || { n: saved.n.slice(0, 60), lat: +saved.lat, lon: +saved.lon, g: "Minas Gerais" };
    }
  } catch (e) {}
}
function buildCitySelect() {
  var sel = $("city"), groups = [], byGroup = {};
  CITIES.forEach(function (c, i) { if (!byGroup[c.g]) { byGroup[c.g] = []; groups.push(c.g); } byGroup[c.g].push(i); });
  var html = "";
  groups.forEach(function (g) {
    html += '<optgroup label="' + esc(g) + '">' + byGroup[g].map(function (i) { return '<option value="' + i + '">' + esc(CITIES[i].n) + "</option>"; }).join("") + "</optgroup>";
  });
  html += '<optgroup label="Cidade buscada" id="custom-group" hidden><option value="custom" id="custom-opt"></option></optgroup>';
  sel.innerHTML = html;
}
function syncSelect() {
  var idx = CITIES.indexOf(current);
  if (idx >= 0) { $("city").value = String(idx); $("custom-group").hidden = true; return; }
  $("custom-opt").textContent = current.n;
  $("custom-group").hidden = false;
  $("city").value = "custom";
}
function chooseCity(c) { current = c; saveCity(); syncSelect(); loadWeather(); }
function inMinas(x) {
  return x && x.admin1 === "Minas Gerais" && isFinite(x.latitude) && isFinite(x.longitude) && x.latitude < -14 && x.latitude > -23.5 && x.longitude > -52 && x.longitude < -39;
}
function searchCity(q) {
  var url = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(q) + "&count=20&language=pt&format=json&countryCode=BR";
  return fetch(url).then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); }).then(function (j) {
    var seen = {}, out = [];
    (j.results || []).filter(inMinas).forEach(function (x) {
      var k = x.name + "|" + x.latitude.toFixed(1) + "|" + x.longitude.toFixed(1);
      if (!seen[k]) { seen[k] = 1; out.push({ n: x.name, lat: +x.latitude, lon: +x.longitude, g: "Minas Gerais" }); }
    });
    return out;
  });
}
function showResults(list, msg) {
  var box = $("city-results");
  box.hidden = false;
  if (msg) { box.innerHTML = '<span class="sub">' + esc(msg) + "</span>"; return; }
  box.innerHTML = list.map(function (c, i) { return '<button type="button" data-i="' + i + '">' + esc(c.n) + "</button>"; }).join("");
  Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) {
    b.addEventListener("click", function () { box.hidden = true; $("city-q").value = ""; chooseCity(list[+b.getAttribute("data-i")]); });
  });
}
function initCityControls() {
  buildCitySelect();
  syncSelect();
  $("city").addEventListener("change", function () {
    var v = $("city").value;
    if (v === "custom") return;
    chooseCity(CITIES[+v]);
  });
  $("city-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var q = $("city-q").value.trim();
    if (q.length < 2) { showResults([], "Digite pelo menos 2 letras do nome da cidade."); return; }
    showResults([], "Buscando…");
    searchCity(q).then(function (list) {
      if (!list.length) showResults([], "Nenhuma cidade de Minas Gerais encontrada com esse nome.");
      else showResults(list);
    }).catch(function () { showResults([], "Não foi possível buscar agora. Escolha uma cidade da lista."); });
  });
}

/* Abas das Cotações: Mercado físico, Ceasas, Histórico e Dólar. Endereços: #fisico, #ceasas, #historico, #dolar */
function initTabs() {
  var tabs = [["tab-agro", "panel-agro", "fisico"], ["tab-ceasa", "panel-ceasa", "ceasas"], ["tab-hist", "panel-hist", "historico"], ["tab-usd", "panel-usd", "dolar"]];
  function select(id) {
    tabs.forEach(function (o) {
      var on = o[0] === id;
      $(o[0]).setAttribute("aria-selected", on ? "true" : "false");
      $(o[1]).hidden = !on;
    });
  }
  function daHash() { var h = location.hash.replace("#", ""); var t = tabs.filter(function (o) { return o[2] === h; })[0]; return t ? t[0] : "tab-agro"; }
  tabs.forEach(function (t) { $(t[0]).addEventListener("click", function () { select(t[0]); try { history.replaceState(null, "", t[2] === "fisico" ? location.pathname : "#" + t[2]); } catch (e) {} }); });
  select(daHash());
  window.addEventListener("hashchange", function () { select(daHash()); });
}

/* Aba Ceasas (data/ceasa.json) */
function loadCeasa() {
  if (PAGE !== "cotacoes" || !$("ceasa-box")) return;
  function n2(v) { return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  getJson("data/ceasa.json").then(function (d) {
    if (!d || !d.itens || !d.itens.length) throw new Error("vazio");
    var h = "<h3>" + esc(d.titulo) + '</h3><p class="sub">Semana de ' + esc(d.semanaAtual) + ", comparada com a semana de " + esc(d.semanaAnterior) + ".</p>";
    h += '<div class="scroll"><table class="cot"><thead><tr><th>Produto</th><th class="num">Semana atual (' + esc(d.unidade) + ')</th><th class="num">Semana anterior</th><th class="num">Variação</th></tr></thead><tbody>';
    d.itens.forEach(function (x) {
      var cls = x.var > 0 ? "up" : x.var < 0 ? "down" : "", sinal = x.var > 0 ? "▲ +" : x.var < 0 ? "▼ −" : "";
      h += "<tr><td>" + esc(x.produto) + '</td><td class="val"><strong>' + esc(n2(x.atual)) + '</strong></td><td class="val">' + esc(n2(x.anterior)) + '</td><td class="val"><span class="' + cls + '">' + (x.var === 0 ? "estável" : sinal + esc(n2(Math.abs(x.var))) + "%") + "</span></td></tr>";
    });
    h += "</tbody></table></div>";
    if (d.resumo) h += '<p style="margin:14px 0 0"><strong>O que aconteceu:</strong> ' + esc(d.resumo) + "</p>";
    h += '<p class="sub" style="margin:10px 0 0">' + esc(d.nota || "") + (d.fonte ? " Fonte: " + link(d.fonte.t, d.fonte.u) + "." : "") + "</p>";
    if (d.links && d.links.length) h += '<p class="sub" style="margin:6px 0 0">Ver também: ' + d.links.map(function (l) { return link(l.t, l.u); }).join(" · ") + "</p>";
    setHtml("ceasa-box", h);
  }).catch(function () { setHtml("ceasa-box", '<p class="empty">Os preços das Ceasas não puderam ser carregados agora. Tente de novo mais tarde.</p>'); });
}

(function init() {
  setText("today", new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()));
  loadCotacoes();
  if (PAGE === "inicio" || PAGE === "noticias" || PAGE === "cotacoes") loadNoticias();
  if (PAGE === "inicio" || PAGE === "clima") loadClimaDados();
  if (PAGE === "inicio" || PAGE === "dicas" || PAGE === "noticias") loadDicas();
  loadRegional();
  loadAnuncios();
  loadRegioes();
  restoreCity(); loadBanner(); initInstall();
  loadCeasa();
  if (PAGE === "inicio" || PAGE === "clima") { restoreCity(); if (PAGE === "clima") initCityControls(); loadWeather(); }
  if (PAGE === "cotacoes") initTabs();
})();
