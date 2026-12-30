/* Gera páginas HTML com conteúdo já apurado, sem consultar fontes nem inventar dados.
   Preserva URLs publicadas e a data da primeira publicação no índice. */
const fs=require('fs'),path=require('path'),E=require('../assets/editorial.js');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'materias'),indexFile=path.join(root,'data/materias-index.json');
function read(p){return JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));}
const old=fs.existsSync(indexFile)?JSON.parse(fs.readFileSync(indexFile,'utf8')):{materias:{}};
const index={materias:Object.assign({},old.materias||{})};
const now=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const tpl=fs.readFileSync(path.join(root,'materia.html'),'utf8');
fs.mkdirSync(dir,{recursive:true});
const active=[...(read('data/noticias.json').itens||[]),...(read('data/clima.json').noticias||[]),...(read('data/regional.json').itens||[]).map(E.region)];
let count=0;
function write(p,body){if(!fs.existsSync(p)||fs.readFileSync(p,'utf8')!==body)fs.writeFileSync(p,body);}
for(const n of active){
 if(!E.eligible(n))continue;
 const id=E.id(n),rel='materias/'+id+'.html',canonical=E.base+rel;
 if(index.materias[id]&&index.materias[id].source!==n.url)throw Error('colisão no identificador '+id);
 const previous=index.materias[id],published=previous?.published||now;
 const desc=n.impacto||n.impacto_mg||n.texto,title=n.titulo+' · Prosa do Campo',im=E.image(n);
 const data={'@context':'https://schema.org','@type':'Article',headline:n.titulo,description:desc,url:canonical,mainEntityOfPage:canonical,image:E.base+im.path,datePublished:published,author:{'@type':'Organization',name:'Prosa do Campo',url:E.base+'sobre.html'},publisher:{'@type':'Organization',name:'Prosa do Campo',logo:{'@type':'ImageObject',url:E.base+'assets/icon-192.png'}},citation:E.url(n.url)};
 const html=tpl.replace('<head>','<head>\n<base href="../">').replace(/<title>.*?<\/title>/,'<title>'+E.esc(title)+'</title>').replace(/<meta name="description" content=".*?">/,'<meta name="description" content="'+E.esc(desc)+'">').replace('<meta name="robots" content="noindex,follow">','<link rel="canonical" href="'+canonical+'">').replace('<meta property="og:type" content="website">','<meta property="og:type" content="article">').replace(/<meta property="og:title" content=".*?">/,'<meta property="og:title" content="'+E.esc(title)+'">').replace(/<meta property="og:description" content=".*?">/,'<meta property="og:description" content="'+E.esc(desc)+'">').replace(/<meta property="og:url" content=".*?">/,'<meta property="og:url" content="'+canonical+'">').replace(/<meta property="og:image" content=".*?">/,'<meta property="og:image" content="'+E.base+im.path+'">').replace('</head>','<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>\n</head>').replace('data-page="materia"','data-page="materia-estatica"').replace(/<main class="wrap article-main">.*?<\/main>/s,'<main class="wrap article-main">'+E.article(n,canonical)+'<aside class="ad-top ad-home article-ad" id="ad-top" aria-label="Publicidade" hidden></aside></main>');
 write(path.join(root,rel),html);
 index.materias[id]={path:rel,source:n.url,published,title:n.titulo,description:desc,category:E.labels[E.category(n)]||"Notícias"};
 count++;
}
// Preserve previously published articles but remove broken paths from the index.
for(const [id,m] of Object.entries(index.materias)){
 if(!/^materias\/[a-z0-9-]+\.html$/.test(m.path)||!fs.existsSync(path.join(root,m.path)))delete index.materias[id];
}
write(indexFile,JSON.stringify(index,null,2)+'\n');
const pages=['index.html','noticias.html','cotacoes.html','clima.html','dicas.html','agenda.html','sobre.html','contato.html','arquivo.html','anuncie.html','privacidade.html'];
const urls=[...pages,...Object.values(index.materias).map(m=>m.path)].map(p=>'<url><loc>'+E.esc(E.base+p)+'</loc></url>').join('\n');
write(path.join(root,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls+'\n</urlset>\n');
const sorted=Object.values(index.materias).sort((a,b)=>String(b.published).localeCompare(String(a.published))||a.title.localeCompare(b.title,'pt-BR'));
const archive=path.join(root,'arquivo.html');
if(fs.existsSync(archive)){
 const oldHtml=fs.readFileSync(archive,'utf8');
 const list='<ul class="archive-list">'+sorted.map(x=>'<li><a href="'+E.esc(x.path)+'">'+E.esc(x.title)+'</a><span class="meta">'+E.esc((x.category||'Matéria')+' · Publicação: '+String(x.published).split('-').reverse().join('/'))+'</span></li>').join('')+'</ul>';
 write(archive,oldHtml.replace(/<!-- ARQUIVO-INICIO -->.*?<!-- ARQUIVO-FIM -->/s,'<!-- ARQUIVO-INICIO -->'+list+'<!-- ARQUIVO-FIM -->'));
}
const rssItems=sorted.slice(0,50).map(m=>'<item><title>'+E.esc(m.title)+'</title><link>'+E.esc(E.base+m.path)+'</link><guid isPermaLink="true">'+E.esc(E.base+m.path)+'</guid><description>'+E.esc(m.description||'Consulte a matéria no portal.')+'</description>'+(/^\d{4}-\d{2}-\d{2}$/.test(m.published)?'<pubDate>'+new Date(m.published+'T12:00:00Z').toUTCString()+'</pubDate>':'')+'</item>').join('\n');
write(path.join(root,'feed.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Prosa do Campo</title><link>'+E.base+'</link><description>Matérias, serviços e notícias do campo em Minas Gerais.</description><language>pt-BR</language><atom:link href="'+E.base+'feed.xml" rel="self" type="application/rss+xml"/>'+rssItems+'</channel></rss>\n');
console.log(count+' matérias geradas/conferidas; '+Object.keys(index.materias).length+' URLs no índice.');
