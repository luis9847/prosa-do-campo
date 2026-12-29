/* Guarda o histórico de preços do Prosa do Campo.
   Lê data/cotacoes.json, junta cada preço com data ao arquivo data/historico.json e nunca apaga pontos antigos.
   Uso (na pasta do repositório): node tools/gerar-historico.js
   Opcional: node tools/gerar-historico.js arquivo-extra.json   (soma também os preços de outro cotacoes.json) */
const fs = require("fs");
const path = require("path");
const flatten = require(path.join(__dirname, "..", "assets", "flatten.js"));
const raiz = path.join(__dirname, "..");
const destino = path.join(raiz, "data", "historico.json");
let hist = { atualizadoEm: null, series: {} };
try { hist = JSON.parse(fs.readFileSync(destino, "utf8")); } catch (e) {}
hist.series = hist.series || {};
function somar(d) {
  flatten(d).forEach(function (r) {
    if (!r.iso || r.preco == null || r.revisao) return;
    if ([0, 6].indexOf(new Date(r.iso + "T12:00:00Z").getUTCDay()) >= 0) return;
    const s = (hist.series[r.id] = hist.series[r.id] || { nome: r.produto + " · " + r.praca, un: r.unidade, p: [] });
    s.nome = r.produto + " · " + r.praca; s.un = r.unidade;
    const i = s.p.findIndex(function (x) { return x[0] === r.iso; });
    if (i >= 0) s.p[i][1] = r.preco; else s.p.push([r.iso, r.preco]);
  });
}
const arquivos = [path.join(raiz, "data", "cotacoes.json")].concat(process.argv.slice(2));
let ultimo = null;
arquivos.forEach(function (f) { const d = JSON.parse(fs.readFileSync(f, "utf8")); somar(d); ultimo = d.atualizadoEm || ultimo; });
Object.keys(hist.series).forEach(function (k) { hist.series[k].p.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }); });
hist.atualizadoEm = ultimo;
fs.writeFileSync(destino, JSON.stringify(hist, null, 1) + "\n");
console.log("histórico:", Object.keys(hist.series).length, "séries,", Object.values(hist.series).reduce(function (n, s) { return n + s.p.length; }, 0), "pontos");
