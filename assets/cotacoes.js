/* Página Cotações: filtros, tabela por data, agrupar por produto, histórico, favoritos e tutorial. */
(function () {
  var rows = [], hist = { series: {} }, aba = "lista", favs = [];
  var CUL_ORDEM = ["Boi gordo", "Café", "Soja", "Milho", "Feijão", "Leite", "Frango", "Suíno vivo", "Algodão em pluma", "Banana prata", "Hortifrúti"];
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function safe(u) { return typeof u === "string" && u.indexOf("https://") === 0 ? u : ""; }
  function br(isoStr) { var m = String(isoStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3] + "/" + m[2] + "/" + m[1] : ""; }
  function brCurto(isoStr) { var m = String(isoStr || "").match(/^\d{4}-(\d{2})-(\d{2})$/); return m ? m[2] + "/" + m[1] : ""; }
  function money(v) { return v == null ? "" : v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 3 }); }
  function load() { try { favs = JSON.parse(localStorage.getItem("prosa-favs") || "[]"); if (!Array.isArray(favs)) favs = []; } catch (e) { favs = []; } }
  function save() { try { localStorage.setItem("prosa-favs", JSON.stringify(favs)); } catch (e) {} }
  function culOrder(c) { var i = CUL_ORDEM.indexOf(c); return i < 0 ? 99 : i; }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }


  /* Caixa de seleção com busca (cultura, produto, estado e praça) */
  var abertos = [];
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function fechaTodos(exc) { abertos.forEach(function (c) { if (c !== exc) c.close(); }); }
  document.addEventListener("click", function (e) { abertos.forEach(function (c) { if (!c.root.contains(e.target)) c.close(); }); });
  function Combo(id, rotulo, busca, onChange) {
    var root = $(id), self = this, opts = [], first = "", value = "", q = "", limite = 8, ativo = -1;
    self.root = root;
    root.classList.add("cb");
    root.innerHTML = '<button type="button" class="cb-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="' + esc(rotulo) + '"><span class="cb-val"></span><span class="cb-chev" aria-hidden="true">⌄</span></button>' +
      '<div class="cb-pop" hidden><div class="cb-search"><input type="search" autocomplete="off" placeholder="' + esc(busca) + '" aria-label="' + esc(busca) + '"></div><ul class="cb-list" role="listbox"></ul></div>';
    var btn = root.querySelector(".cb-btn"), pop = root.querySelector(".cb-pop"), inp = root.querySelector("input"), ul = root.querySelector(".cb-list");
    function rotuloAtual() { var o = opts.filter(function (x) { return x.v === value; })[0]; return o ? o.t : first; }
    function pinta() { root.querySelector(".cb-val").textContent = rotuloAtual(); }
    function item(o, v) { return '<li role="option" class="cb-op' + (o.v === value ? " sel" : "") + '" data-v="' + esc(o.v) + '" aria-selected="' + (o.v === value) + '"><span>' + esc(o.t) + (o.s ? ' <em>(' + esc(o.s) + ")</em>" : "") + "</span>" + (o.v === value ? '<b aria-hidden="true">✓</b>' : "") + "</li>"; }
    function lista() {
      var todos = [{ v: "", t: first }], h = "", mais = 0;
      var nq = norm(q.trim());
      var base = opts.filter(function (o) { return !nq || norm(o.t + " " + (o.s || "")).indexOf(nq) >= 0; });
      if (!nq) h += item(todos[0]);
      if (!nq && base.some(function (o) { return o.pop; })) h += '<li class="cb-gr" role="presentation">Mais procurados</li>' + base.filter(function (o) { return o.pop; }).map(item).join("") + '<li class="cb-gr" role="presentation">Todos</li>';
      var rest = base;
      var mostrar = rest.slice(0, limite); mais = rest.length - mostrar.length;
      h += mostrar.map(item).join("");
      if (mais > 0) h += '<li class="cb-mais" role="presentation"><button type="button">Ver mais (' + mais + " restantes)</button></li>";
      if (!base.length) h += '<li class="cb-vazio" role="presentation">Nenhum resultado para “' + esc(q) + "”</li>";
      ul.innerHTML = h; ativo = -1;
    }
    function ops() { return ul.querySelectorAll(".cb-op"); }
    function foco(i) { var o = ops(); if (!o.length) return; ativo = (i + o.length) % o.length; for (var k = 0; k < o.length; k++) o[k].classList.toggle("on", k === ativo); o[ativo].scrollIntoView({ block: "nearest" }); }
    self.open = function () { fechaTodos(self); q = ""; inp.value = ""; limite = 8; lista(); pop.hidden = false; btn.setAttribute("aria-expanded", "true"); if (opts.length > 6) inp.focus({ preventScroll: true }); abertos.indexOf(self) < 0 && abertos.push(self); };
    self.close = function () { if (pop.hidden) return; pop.hidden = true; btn.setAttribute("aria-expanded", "false"); };
    self.get = function () { return value; };
    self.set = function (v) { value = v; pinta(); };
    self.setOptions = function (list, firstLabel, cur) { opts = list; first = firstLabel; value = list.some(function (o) { return o.v === cur; }) ? cur : ""; pinta(); root.classList.toggle("sem-busca", list.length <= 6); };
    function escolhe(v) { value = v; pinta(); self.close(); btn.focus(); onChange(v); }
    btn.addEventListener("click", function () { if (pop.hidden) self.open(); else self.close(); });
    inp.addEventListener("input", function () { q = inp.value; limite = q ? 30 : 8; lista(); });
    ul.addEventListener("click", function (e) {
      var li = e.target.closest && e.target.closest(".cb-op"), m = e.target.closest && e.target.closest(".cb-mais button");
      if (li) escolhe(li.getAttribute("data-v"));
      else if (m) { limite = 9999; lista(); }
    });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { if (!pop.hidden) { self.close(); btn.focus(); e.stopPropagation(); } }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (pop.hidden) self.open(); foco(ativo + (e.key === "ArrowDown" ? 1 : -1)); }
      else if (e.key === "Enter" && !pop.hidden && ativo >= 0) { e.preventDefault(); escolhe(ops()[ativo].getAttribute("data-v")); }
    });
    pinta();
  }
  var C = {};

  function shell() {
    $("cot-tool").innerHTML =
      '<div class="cot-bar"><div class="cot-tabs" role="tablist" aria-label="Lista ou favoritos">' +
      '<button type="button" id="cab-lista" role="tab" aria-selected="true">Lista</button>' +
      '<button type="button" id="cab-favs" role="tab" aria-selected="false">★ Favoritos <span id="favs-n"></span></button></div>' +
      '<div class="cot-acts"><button type="button" class="ghost" id="bt-como">? Como usar</button>' +
      '<a class="ghost" id="bt-wa" target="_blank" rel="noopener">WhatsApp</a>' +
      '<button type="button" class="ghost" id="bt-share">Compartilhar</button></div></div>' +
      '<div class="cot-filters" id="cot-filters">' +
      '<fieldset id="f-prod"><legend>Cultura e produto</legend><div id="f-cultura"></div><div id="f-produto"></div></fieldset>' +
      '<fieldset id="f-local"><legend>Estado e cidade</legend><div id="f-estado"></div><div id="f-praca"></div></fieldset>' +
      '<fieldset id="f-per"><legend>Período</legend><label>De <input type="date" id="f-de"></label><label>Até <input type="date" id="f-ate"></label></fieldset>' +
      '<label class="switch" id="f-group"><input type="checkbox" id="f-agrupar"><span class="sw"></span> Agrupar por produto</label></div>' +
      '<div id="cot-table"></div><p class="sub cot-fontes" id="cot-fontes"></p>';
  }

  var CUL_POP = ["Boi gordo", "Café", "Soja", "Milho", "Feijão", "Leite"];
  var PROD_POP = ["Soja", "Milho", "Boi à vista", "Arábica tipo 6, bebida dura (bica corrida)", "Feijão", "Boi gordo (média de Minas)", "Frango"];
  function fill() {
    var cul = C.cultura.get(), prod = C.produto.get(), est = C.estado.get(), pr = C.praca.get();
    var culs = uniq(rows.map(function (r) { return r.cultura; })).sort(function (a, b) { return culOrder(a) - culOrder(b) || a.localeCompare(b); });
    C.cultura.setOptions(culs.map(function (c) { return { v: c, t: c, pop: CUL_POP.indexOf(c) >= 0 }; }), "Todas as culturas", cul);
    var rc = rows.filter(function (r) { return !cul || r.cultura === cul; });
    var prods = uniq(rc.map(function (r) { return r.produto; }));
    var info = {}; rc.forEach(function (r) { info[r.produto] = r.cultura; });
    C.produto.setOptions(prods.map(function (p) { return { v: p, t: p, s: !cul && info[p] !== p ? info[p] : "", pop: !cul && PROD_POP.indexOf(p) >= 0 }; }), cul ? "Todos de " + cul : "Todos os produtos", prod);
    C.estado.setOptions([{ v: "MG", t: "Minas Gerais" }, { v: "BR", t: "Referências de fora de Minas" }], "Todos os estados", est);
    var rp = rc.filter(function (r) { return (!C.estado.get() || r.uf === C.estado.get()) && (!C.produto.get() || r.produto === C.produto.get()); });
    var pracas = uniq(rp.map(function (r) { return r.praca; })).sort();
    C.praca.setOptions(pracas.map(function (p) { return { v: p, t: p }; }), "Todas as praças", pr);
  }
  function filtered() {
    var cul = C.cultura.get(), prod = C.produto.get(), est = C.estado.get(), pr = C.praca.get(), de = $("f-de").value, ate = $("f-ate").value;
    return rows.filter(function (r) {
      if (aba === "favs") return favs.indexOf(r.id) >= 0;
      if (cul && r.cultura !== cul) return false;
      if (prod && r.produto !== prod) return false;
      if (est && r.uf !== est) return false;
      if (pr && r.praca !== pr) return false;
      if (r.iso) { if (de && r.iso < de) return false; if (ate && r.iso > ate) return false; }
      return true;
    }).sort(function (a, b) {
      return (b.iso || "0") < (a.iso || "0") ? -1 : (b.iso || "0") > (a.iso || "0") ? 1 : culOrder(a.cultura) - culOrder(b.cultura) || a.produto.localeCompare(b.produto) || a.praca.localeCompare(b.praca);
    });
  }
  function varHtml(v) { return v && v.t ? '<span class="' + (v.k === "up" ? "up" : v.k === "down" ? "down" : "") + '">' + esc(v.t) + "</span>" : '<span class="dt">—</span>'; }
  function precoHtml(r) { return '<strong>' + esc(r.precoTxt || "—") + "</strong>"; }
  function btns(r) {
    var on = favs.indexOf(r.id) >= 0, ver = hist.series[r.id] && hist.series[r.id].p.length;
    return '<td class="c-star"><button type="button" class="star' + (on ? " on" : "") + '" data-fav="' + esc(r.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? "Tirar dos favoritos: " : "Marcar como favorito: ") + esc(r.produto + ", " + r.praca) + '">' + (on ? "★" : "☆") + "</button></td>";
  }
  function verBtn(r) { return '<td class="c-ver"><button type="button" class="hbtn" data-hist="' + esc(r.id) + '">Histórico</button></td>'; }
  function lista(rs) {
    if (!rs.length) return '<p class="empty">' + (aba === "favs" ? "Você ainda não marcou nenhum favorito. Toque na estrela de uma cotação para guardá-la aqui." : "Nenhuma cotação com esses filtros. Tente ampliar o período ou limpar a cultura.") + "</p>";
    var h = '<div class="scroll"><table class="cot"><thead><tr><th class="c-star"></th><th>Produto</th><th>Praça</th><th class="num">Preço</th><th class="num">Variação</th><th>Atualização</th><th class="ver">Ver</th></tr></thead><tbody>', last = "__";
    rs.forEach(function (r) {
      var g = r.iso ? br(r.iso) : "Referências mensais e semanais";
      if (g !== last) { h += '<tr class="grp"><td colspan="7">' + esc(g) + "</td></tr>"; last = g; }
      h += "<tr>" + btns(r) + '<td class="c-prod">' + esc(r.produto) + '<span class="unit">' + esc(r.unidade) + "</span></td><td>" + esc(r.praca) + "</td><td class=\"val\">" + precoHtml(r) + "</td><td class=\"vr\">" + varHtml(r.vari) + "</td><td class=\"dt\">" + esc(r.revisao ? r.dataTxt : r.iso ? brCurto(r.iso) : r.dataTxt) + "</td>" + verBtn(r) + "</tr>";
    });
    return h + "</tbody></table></div>";
  }
  function agrupado(rs) {
    if (!rs.length) return lista(rs);
    var porProd = {}, ordem = [];
    rs.forEach(function (r) { var k = r.cultura + "|" + r.produto; if (!porProd[k]) { porProd[k] = []; ordem.push(k); } porProd[k].push(r); });
    return ordem.map(function (k) {
      var lst = porProd[k].slice().sort(function (a, b) { return a.praca.localeCompare(b.praca); });
      var datas = [];
      lst.forEach(function (r) { var s = hist.series[r.id]; if (s) s.p.forEach(function (x) { if (datas.indexOf(x[0]) < 0) datas.push(x[0]); }); });
      datas.sort().reverse(); datas = datas.slice(0, 5);
      var semHist = !datas.length;
      var h = '<h3 class="grp-t">' + esc(lst[0].produto) + (lst[0].cultura !== lst[0].produto ? ' <span class="sub">' + esc(lst[0].cultura) + "</span>" : "") + '<span class="unit"> ' + esc(lst[0].unidade) + '</span></h3><div class="scroll"><table class="cot"><thead><tr><th class="c-star"></th><th>Praça</th>';
      h += semHist ? "<th class=\"num\">Preço</th><th>Atualização</th>" : datas.map(function (d) { return "<th class=\"num\">" + esc(brCurto(d)) + "</th>"; }).join("");
      h += "<th class=\"ver\">Ver</th></tr></thead><tbody>";
      lst.forEach(function (r) {
        var s = hist.series[r.id], mapa = {}; if (s) s.p.forEach(function (x) { mapa[x[0]] = x[1]; });
        h += "<tr>" + btns(r) + "<td>" + esc(r.praca) + "</td>";
        if (semHist) h += '<td class="val"><strong>' + esc(r.precoTxt) + '</strong></td><td class="dt">' + esc(r.revisao ? r.dataTxt : r.iso ? brCurto(r.iso) : r.dataTxt) + "</td>";
        else h += datas.map(function (d) { return '<td class="val">' + (mapa[d] != null ? esc(money(mapa[d])) : '<span class="dt">—</span>') + "</td>"; }).join("");
        h += verBtn(r) + "</tr>";
      });
      return h + "</tbody></table></div>";
    }).join("");
  }
  function render() {
    fill();
    var rs = filtered();
    $("cot-table").innerHTML = $("f-agrupar").checked && aba === "lista" ? agrupado(rs) : lista(rs);
    var fs = [], seen = {};
    rs.forEach(function (r) { r.fontes.forEach(function (f) { var u = safe(f.u); if (u && !seen[u]) { seen[u] = 1; fs.push('<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(f.t) + "</a>"); } }); });
    $("cot-fontes").innerHTML = fs.join(" · ");
    $("favs-n").textContent = favs.length ? "(" + favs.length + ")" : "";
    $("cab-lista").setAttribute("aria-selected", aba === "lista"); $("cab-favs").setAttribute("aria-selected", aba === "favs");
    $("cot-filters").hidden = aba === "favs";
  }

  /* Histórico */
  function fechar() { var m = $("hist-modal"); if (m) m.remove(); document.removeEventListener("keydown", escKey); }
  function escKey(e) { if (e.key === "Escape") fechar(); }
  function grafico(p) {
    var W = 560, H = 200, L = 52, R = 12, T = 14, B = 28;
    var vs = p.map(function (x) { return x[1]; }), mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs);
    if (mn === mx) { mn -= 1; mx += 1; }
    var pad = (mx - mn) * 0.15; mn -= pad; mx += pad;
    function X(i) { return L + (p.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (p.length - 1)); }
    function Y(v) { return T + (mx - v) / (mx - mn) * (H - T - B); }
    var pts = p.map(function (x, i) { return X(i).toFixed(1) + "," + Y(x[1]).toFixed(1); }).join(" ");
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="hchart" role="img" aria-label="Gráfico do histórico de preços">';
    [0, 0.5, 1].forEach(function (f) { var v = mn + (mx - mn) * f, y = Y(v); s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" class="gl"/><text x="' + (L - 6) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" class="gt">' + esc(money(Math.round(v * 100) / 100)) + "</text>"; });
    if (p.length > 1) s += '<polyline points="' + pts + '" class="gline"/>';
    p.forEach(function (x, i) { s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(x[1]).toFixed(1) + '" r="3.5" class="gdot"/>'; });
    s += '<text x="' + L + '" y="' + (H - 8) + '" class="gt">' + esc(brCurto(p[0][0])) + '</text><text x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end" class="gt">' + esc(brCurto(p[p.length - 1][0])) + "</text></svg>";
    return s;
  }
  function abrirHist(id) {
    fechar();
    var r = rows.filter(function (x) { return x.id === id; })[0], s = hist.series[id];
    if (!r) return;
    var p = s ? s.p : [], desde = null;
    Object.keys(hist.series).forEach(function (k) { hist.series[k].p.forEach(function (x) { if (!desde || x[0] < desde) desde = x[0]; }); });
    var corpo = p.length ? grafico(p) + '<div class="scroll"><table class="cot"><thead><tr><th>Data</th><th>Preço (' + esc(r.unidade) + ')</th></tr></thead><tbody>' + p.slice().reverse().map(function (x) { return "<tr><td>" + esc(br(x[0])) + '</td><td class="val"><strong>' + esc(money(x[1])) + "</strong></td></tr>"; }).join("") + "</tbody></table></div>"
      : '<p class="empty">Este preço ainda não tem data exata, como os valores mensais ou semanais. Quando houver registros diários, o histórico aparece aqui.</p>';
    var d = document.createElement("div");
    d.id = "hist-modal"; d.className = "modal-ov"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Histórico de preços");
    d.innerHTML = '<div class="modal"><button type="button" class="x" aria-label="Fechar">×</button><h3>' + esc(r.produto) + '</h3><p class="sub">' + esc(r.praca) + " · " + esc(r.unidade) + "</p>" + corpo + '<p class="sub">Histórico guardado pelo Prosa do Campo a cada atualização' + (desde ? ', desde ' + esc(br(desde)) : '') + '. Não é uma série oficial.</p></div>';
    d.addEventListener("click", function (e) { if (e.target === d || e.target.className === "x") fechar(); });
    document.body.appendChild(d); document.addEventListener("keydown", escKey);
    d.querySelector(".x").focus();
  }

  /* Aba Histórico: todos os preços que já têm registro, com mini-gráfico */
  function spark(p) {
    var vs = p.map(function (x) { return x[1]; }), mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs), W = 90, H = 28;
    if (p.length < 2) return '<span class="dt">—</span>';
    var pts = p.map(function (x, i) { return (i * W / (p.length - 1)).toFixed(1) + "," + (mx === mn ? H / 2 : 3 + (mx - x[1]) / (mx - mn) * (H - 6)).toFixed(1); }).join(" ");
    return '<svg class="spark" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  }
  function histTab() {
    var box = $("hist-tab"); if (!box) return;
    var ids = Object.keys(hist.series).filter(function (k) { return hist.series[k].p && hist.series[k].p.length; });
    if (!ids.length) { box.innerHTML = '<p class="empty">Ainda não há registros. O histórico começa a ser guardado a cada atualização.</p>'; return; }
    ids.sort(function (a, b) { return hist.series[b].p.length - hist.series[a].p.length || hist.series[a].nome.localeCompare(hist.series[b].nome); });
    var desde = null; ids.forEach(function (k) { hist.series[k].p.forEach(function (x) { if (!desde || x[0] < desde) desde = x[0]; }); });
    var h = "<h3>Histórico de preços</h3><p class=\"sub\">Preços que o Prosa do Campo registrou a cada atualização" + (desde ? ", desde " + esc(br(desde)) : "") + ". Não é uma série oficial. Quanto mais dias registrados, mais útil fica o gráfico.</p>";
    h += '<div class="scroll"><table class="cot"><thead><tr><th>Produto e praça</th><th class="num">Último preço</th><th class="num">Desde o 1º registro</th><th>Tendência</th><th></th></tr></thead><tbody>';
    ids.forEach(function (k) {
      var s = hist.series[k], p = s.p, ult = p[p.length - 1], pri = p[0], v = null;
      if (p.length > 1 && pri[1]) v = (ult[1] - pri[1]) / pri[1] * 100;
      var vt = v == null ? '<span class="dt">—</span>' : '<span class="' + (v > 0.005 ? "up" : v < -0.005 ? "down" : "") + '">' + (v > 0.005 ? "▲ +" : v < -0.005 ? "▼ −" : "") + esc(Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })) + "%</span>";
      var existe = rows.some(function (r) { return r.id === k; });
      h += "<tr><td>" + esc(s.nome) + '<div class="dt">' + p.length + (p.length === 1 ? " registro" : " registros") + "</div></td><td class=\"val\"><strong>" + esc(money(ult[1])) + '</strong><div class="dt">' + esc(s.un || "") + " · " + esc(brCurto(ult[0])) + "</div></td><td class=\"val\">" + vt + "</td><td>" + spark(p) + "</td><td>" + (existe ? '<button type="button" class="hbtn" data-hist="' + esc(k) + '">Gráfico</button>' : "") + "</td></tr>";
    });
    h += "</tbody></table></div>";
    box.innerHTML = h;
    Array.prototype.forEach.call(box.querySelectorAll("[data-hist]"), function (b) { b.addEventListener("click", function () { abrirHist(b.getAttribute("data-hist")); }); });
  }

  /* Tutorial */
  var PASSOS = [
    { sel: ".cot-bar", t: "Passeio pelas cotações", x: "Um guia rápido dos filtros e da tabela. Dá para pular a qualquer momento e rever depois em “Como usar”." },
    { sel: "#f-prod", t: "Cultura e produto", x: "Escolha a cultura, como café ou boi gordo, e depois o produto. A tabela muda na hora, sem botão." },
    { sel: "#f-local", t: "Estado e cidade", x: "Veja só Minas Gerais ou as referências de fora do estado, e escolha a cidade ou região que você acompanha." },
    { sel: "#f-per", t: "Período", x: "Limite as cotações pela data do preço. Valores mensais e semanais, como leite e hortifrúti, aparecem sempre." },
    { sel: "#f-group", t: "Agrupar por produto", x: "Ligado, cada produto ganha a própria tabela, com os últimos dias lado a lado. Desligado, os preços vêm em uma lista única." },
    { sel: "#cot-table thead", t: "Preços por dia", x: "As linhas são separadas pela data da cotação. A coluna Atualização repete o dia de cada preço." },
    { sel: "#cot-table .hbtn", t: "Histórico", x: "Abre um gráfico com os preços que o Prosa do Campo foi registrando a cada atualização." },
    { sel: "#cot-table .star", t: "Favoritos", x: "Toque na estrela para guardar a praça. Ela fica salva neste aparelho e aparece na aba Favoritos." },
    { sel: ".cot-tabs", t: "Lista e favoritos", x: "Alterne entre todas as cotações e as que você marcou. Para rever este passeio, toque em “Como usar”." }
  ];
  var tour = null;
  function fimTour() { if (tour) { tour.remove(); tour = null; } window.removeEventListener("resize", posTour); document.removeEventListener("keydown", tourKey); try { localStorage.setItem("prosa-cot-tour", "1"); } catch (e) {} }
  function tourKey(e) { if (e.key === "Escape") fimTour(); }
  var passo = 0;
  function posTour() {
    if (!tour) return;
    var alvo = document.querySelector(PASSOS[passo].sel) || $("cot-tool"), r = alvo.getBoundingClientRect();
    var hl = tour.querySelector(".tour-hl"), pop = tour.querySelector(".tour-pop");
    hl.style.cssText = "top:" + (r.top - 6) + "px;left:" + (r.left - 6) + "px;width:" + (r.width + 12) + "px;height:" + (r.height + 12) + "px";
    var pw = Math.min(340, window.innerWidth - 24), ph = pop.offsetHeight;
    var abaixo = r.bottom + 14 + ph < window.innerHeight;
    var top = abaixo ? r.bottom + 14 : Math.max(12, r.top - ph - 14);
    var left = Math.min(Math.max(12, r.left), window.innerWidth - pw - 12);
    pop.style.cssText = "width:" + pw + "px;top:" + top + "px;left:" + left + "px";
  }
  function mostraPasso() {
    var P = PASSOS[passo], alvo = document.querySelector(P.sel) || $("cot-tool");
    alvo.scrollIntoView({ block: "center", behavior: "auto" });
    var pop = tour.querySelector(".tour-pop");
    pop.innerHTML = "<h4>" + esc(P.t) + "</h4><p>" + esc(P.x) + '</p><div class="tour-n">' + (passo + 1) + " de " + PASSOS.length + '</div><div class="tour-b"><button type="button" class="lnk" data-t="pular">Pular tutorial</button><button type="button" class="ghost" data-t="voltar"' + (passo === 0 ? " disabled" : "") + '>Voltar</button><button type="button" class="btn" data-t="prox">' + (passo === PASSOS.length - 1 ? "Entendi" : "Próximo") + "</button></div>";
    posTour();
    pop.querySelector('[data-t="prox"]').focus({ preventScroll: true });
  }
  function iniciarTour() {
    if (tour) fimTour();
    $("f-agrupar").checked = false; aba = "lista"; render();
    passo = 0;
    tour = document.createElement("div"); tour.className = "tour";
    tour.innerHTML = '<div class="tour-hl"></div><div class="tour-pop" role="dialog" aria-label="Tutorial das cotações"></div>';
    tour.addEventListener("click", function (e) {
      var a = e.target.getAttribute && e.target.getAttribute("data-t");
      if (a === "pular") fimTour();
      else if (a === "voltar") { passo = Math.max(0, passo - 1); mostraPasso(); }
      else if (a === "prox") { if (passo >= PASSOS.length - 1) fimTour(); else { passo++; mostraPasso(); } }
    });
    document.body.appendChild(tour);
    window.addEventListener("resize", posTour); document.addEventListener("keydown", tourKey);
    mostraPasso();
  }

  function ligar() {
    C.cultura = new Combo("f-cultura", "Cultura", "Buscar cultura…", function () { C.produto.set(""); C.praca.set(""); render(); });
    C.produto = new Combo("f-produto", "Produto", "Buscar produto…", function () { C.praca.set(""); render(); });
    C.estado = new Combo("f-estado", "Estado", "Buscar estado…", function () { C.praca.set(""); render(); });
    C.praca = new Combo("f-praca", "Cidade ou praça", "Buscar cidade ou praça…", function () { render(); });
    ["f-de", "f-ate", "f-agrupar"].forEach(function (i) { $(i).addEventListener("change", render); });
    $("cab-lista").addEventListener("click", function () { aba = "lista"; render(); });
    $("cab-favs").addEventListener("click", function () { aba = "favs"; render(); });
    $("bt-como").addEventListener("click", iniciarTour);
    var url = location.href.split("#")[0];
    $("bt-wa").href = "https://wa.me/?text=" + encodeURIComponent("Cotações do campo em Minas Gerais, no Prosa do Campo: " + url);
    $("bt-share").addEventListener("click", function () {
      var b = $("bt-share");
      if (navigator.share) { navigator.share({ title: "Prosa do Campo · Cotações", url: url }).catch(function () {}); return; }
      try { navigator.clipboard.writeText(url).then(function () { b.textContent = "Link copiado"; setTimeout(function () { b.textContent = "Compartilhar"; }, 2000); }, function () {}); } catch (e) {}
    });
    $("cot-table").addEventListener("click", function (e) {
      var f = e.target.closest && e.target.closest("[data-fav]"), h = e.target.closest && e.target.closest("[data-hist]");
      if (f) { var id = f.getAttribute("data-fav"), i = favs.indexOf(id); if (i >= 0) favs.splice(i, 1); else favs.push(id); save(); render(); }
      if (h) abrirHist(h.getAttribute("data-hist"));
    });
  }

  window.initCotTool = function (data) {
    if (!$("cot-tool") || typeof window.flattenCotacoes !== "function") return;
    load();
    rows = window.flattenCotacoes(data);
    shell();
    var hoje = new Date(), ini = new Date(hoje.getTime() - 60 * 86400000);
    function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    $("f-de").value = iso(ini); $("f-ate").value = iso(hoje);
    ligar(); render();
    fetch("data/historico.json?t=" + Date.now()).then(function (r) { return r.json(); }).then(function (h) { hist = h && h.series ? h : { series: {} }; render(); histTab(); }).catch(function () {});
    var visto = false; try { visto = localStorage.getItem("prosa-cot-tour") === "1"; } catch (e) {}
    if (!visto && !location.hash) setTimeout(iniciarTour, 800);
  };
})();
