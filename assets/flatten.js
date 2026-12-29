/* Transforma data/cotacoes.json em uma lista simples de preços (uma linha por produto e praça).
   Usado pela página Cotações (no navegador) e por tools/gerar-historico.js (no Node). */
(function (root) {
  function txt(c) { return c == null ? "" : typeof c === "object" ? String(c.t == null ? "" : c.t) : String(c); }
  function sub(c) { return c && typeof c === "object" && c.s ? String(c.s) : ""; }
  function cls(c) { return c && typeof c === "object" && c.cls ? c.cls : ""; }
  function num(s) {
    var m = String(s).trim().match(/^\d{1,3}(?:\.\d{3})*(?:,\d+)?$|^\d+(?:,\d+)?$/);
    return m ? parseFloat(m[0].replace(/\./g, "").replace(",", ".")) : null;
  }
  function slug(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function iso(s, ref) {
    var m = String(s || "").match(/(\d{2})\/(\d{2})/);
    if (!m) return null;
    var y = ref.y, mo = +m[2];
    if (mo > ref.m + 1) y -= 1;
    return y + "-" + m[2] + "-" + m[1];
  }
  function variacao(c) {
    var t = txt(c), k = cls(c);
    if (!k) k = /^[−-]/.test(t) ? "down" : /^\+/.test(t) ? "up" : "";
    return { t: t, k: k };
  }
  function flattenCotacoes(d) {
    var at = String(d.atualizadoEm || "").match(/^(\d{4})-(\d{2})/);
    var ref = { y: at ? +at[1] : new Date().getFullYear(), m: at ? +at[2] - 1 : new Date().getMonth() };
    var rows = [];
    function add(r) {
      r.id = slug(r.cultura + "|" + r.produto + "|" + r.praca);
      r.uf = r.uf || "MG";
      r.fontes = r.fontes || [];
      rows.push(r);
    }
    (d.paineis || []).forEach(function (p) {
      var t = String(p.titulo || "").toLowerCase();
      (p.blocos || []).forEach(function (b, bi) {
        var fontes = b.fontes || [];
        (b.linhas || []).forEach(function (l) {
          if (t.indexOf("boi") === 0) {
            if (bi === 0) {
              var base = txt(l[4]);
              var media = /^Média de Minas/.test(txt(l[0]));
              [[1, media ? "Boi gordo (média de Minas)" : "Boi à vista"], [2, media ? "Boi gordo (média de Minas a prazo)" : "Boi a prazo (30 dias)"], [3, "Vaca gorda à vista"]].forEach(function (x) {
                var c = l[x[0]], v = num(txt(c));
                if (v == null) return;
                var dt = sub(c) || base;
                add({ cultura: "Boi gordo", produto: x[1], praca: media ? "Minas Gerais" : txt(l[0]), unidade: "R$/@", preco: v, precoTxt: txt(c), vari: { t: "", k: "" }, dataTxt: (dt.match(/\d{2}\/\d{2}/) || [""])[0] + (l[4] && l[4].revisao && !sub(c) ? " · a confirmar" : ""), iso: iso(dt, ref), revisao: !!(l[4] && l[4].revisao && !sub(c)), fontes: fontes });
              });
            } else if (bi === 1) {
              add({ cultura: "Boi gordo", produto: "Boi à vista (faixa de negócios)", praca: txt(l[0]).replace(/ \(faixa de negócios\)/, ""), unidade: "R$/@", preco: null, precoTxt: txt(l[1]), vari: variacao(l[2]), dataTxt: txt(l[3]), iso: iso(txt(l[3]), ref), fontes: fontes });
            } else {
              add({ cultura: "Boi gordo", produto: txt(l[0]), praca: "Referência nacional", uf: "BR", unidade: "R$/@", preco: num(txt(l[1])), precoTxt: txt(l[1]), vari: variacao(l[2]), dataTxt: txt(l[3]), iso: iso(txt(l[3]), ref), fontes: fontes });
            }
          } else if (t.indexOf("leite") === 0) {
            add({ cultura: "Leite", produto: txt(l[0]), praca: "Minas Gerais", unidade: "R$/litro", preco: num(txt(l[1])), precoTxt: txt(l[1]), vari: { t: "", k: "" }, dataTxt: txt(l[2]), iso: null, fontes: fontes });
          } else if (t.indexOf("grãos") === 0) {
            add({ cultura: txt(l[0]), produto: txt(l[0]), praca: sub(l[0]), unidade: "R$/saca", preco: num(txt(l[1])), precoTxt: txt(l[1]), vari: variacao(l[2]), dataTxt: txt(l[3]) + (l[3] && l[3].revisao ? " · a confirmar" : ""), iso: iso(txt(l[3]), ref), revisao: !!(l[3] && l[3].revisao), fontes: fontes });
          } else if (t.indexOf("outros") === 0) {
            var s = sub(l[0]), un = (s.match(/R\$ por (\w+)/) || [])[1];
            add({ cultura: txt(l[0]), produto: txt(l[0]), praca: "Minas Gerais", unidade: un ? "R$/" + un : "R$", preco: num(txt(l[1])), precoTxt: txt(l[1]), vari: variacao(l[2]), dataTxt: txt(l[3]) + (l[3] && l[3].revisao ? " · a confirmar" : ""), iso: iso(txt(l[3]), ref), revisao: !!(l[3] && l[3].revisao), fontes: fontes });
          } else if (t.indexOf("café") === 0) {
            if (bi < 2) {
              var parts = sub(l[0]).split(" · "), dd = parts[parts.length - 1], coop = parts[0];
              var tipo = String(b.titulo || "").split(" · ")[0];
              add({ cultura: "Café", produto: tipo, praca: txt(l[0]) + (coop && !/\d/.test(coop) ? " (" + coop + ")" : ""), unidade: "R$/saca", preco: num(txt(l[1])), precoTxt: txt(l[1]), vari: variacao(l[2]), dataTxt: (dd.match(/\d{2}\/\d{2}/) || [""])[0], iso: iso(dd, ref), fontes: fontes });
            } else {
              add({ cultura: "Café", produto: txt(l[0]), praca: "Referência nacional", uf: "BR", unidade: "R$/saca", preco: num(txt(l[1])), precoTxt: txt(l[1]), vari: variacao(l[2]), dataTxt: txt(l[3]), iso: iso(txt(l[3]), ref), fontes: fontes });
            }
          } else if (t.indexOf("hortifrúti") === 0) {
            add({ cultura: "Hortifrúti", produto: txt(l[0]), praca: "Ceasa Minas", unidade: "R$/kg", preco: num(txt(l[1])), precoTxt: txt(l[1]), vari: variacao(l[3]), dataTxt: String(p.sub || "").replace(/^média semanal, /, "Semana de "), iso: null, fontes: fontes });
          }
        });
      });
    });
    return rows;
  }
  root.flattenCotacoes = flattenCotacoes;
  if (typeof module !== "undefined" && module.exports) module.exports = flattenCotacoes;
})(typeof window !== "undefined" ? window : globalThis);
