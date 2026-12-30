/* Testes isolados da integração: nenhum pedido é enviado ao Google. */
const vm=require('vm'),assert=require('assert'),fs=require('fs'),source=fs.readFileSync(require('path').join(__dirname,'../assets/metrics.js'),'utf8');
function run(id,choice){
 const listeners={},scripts=[],store={},elements={},calls=[];
 if(choice)store['prosa-metrics-choice-v1']=choice;
 const status={textContent:''};
 const doc={body:{getAttribute(){return 'inicio'},appendChild(x){elements[x.id]=x}},
  title:'Prosa do Campo',referrer:'https://example.com/search?q=privado',
  cookie:'prosa_campo_ga=teste; outro_ga=val',querySelector(){return {href:'https://luis9847.github.io/prosa-do-campo/index.html'}},
  querySelectorAll(){return []},getElementById(id){return id==='metrics-status'?status:elements[id]},
  createElement(){return {setAttribute(){},remove(){delete elements[this.id]}}},head:{appendChild(x){scripts.push(x)}},
  addEventListener(name,fn){listeners[name]=fn}};
 const w={ProsaMetricsConfig:{measurementId:id}};
 const loc={href:'https://luis9847.github.io/prosa-do-campo/?q=segredo',hostname:'luis9847.github.io',search:'?q=segredo',reload(){calls.push('reload')}};
 vm.runInNewContext(source,{window:w,document:doc,location:loc,URL,URLSearchParams,Date,Math,WeakSet,localStorage:{getItem(k){return store[k]},setItem(k,v){store[k]=v}}});
 return {w,doc,scripts,store,status,calls,click(target){listeners.click({target:{closest(){return target}}})}};
}
let x=run('',null);assert.equal(x.scripts.length,0);assert(!x.w.dataLayer);assert(!x.w.ProsaMetrics.track('test'));assert.match(x.status.textContent,/não conectadas/);
x=run('G-TEST1234','denied');assert.equal(x.scripts.length,0);assert(!x.w.dataLayer);
x=run('G-TEST1234',null);assert.equal(x.scripts.length,0);assert(x.doc.getElementById('metrics-choice'));
function btn(choice){return {matches(s){return s==='[data-metrics-choice]'},dataset:{metricsChoice:choice}}}
x.click(btn('granted'));assert.equal(x.scripts.length,1);assert.match(x.scripts[0].src,/G-TEST1234/);
let events=x.w.dataLayer.map(a=>Array.from(a));
assert(events.some(a=>a[0]==='event'&&a[1]==='page_view'));assert(!JSON.stringify(events).includes('segredo'));assert(!JSON.stringify(events).includes('privado'));
const ad={href:'https://www.sistemameugado.com.br/?utm_source=prosa-do-campo',dataset:{adPlacement:'topo'},matches(s){return s==='a[data-ad-placement]'}};
x.click(ad);assert.match(ad.href,/prosa_click_id=pc_/);assert(x.w.dataLayer.some(a=>a[1]==='meu_gado_anuncio_clique'));assert(!JSON.stringify(x.w.dataLayer).includes('prosa_click_id'));
x.click(btn('denied'));assert(x.w['ga-disable-G-TEST1234']);assert(!x.w.ProsaMetrics.track('test'));assert(x.calls.includes('reload'));
console.log('PASS: configuração desativada, recusa, consentimento, page_view sem consulta, clique, revogação.');
