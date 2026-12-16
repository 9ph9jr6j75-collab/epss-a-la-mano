'use strict';
// Las etiquetas de consulta cambian la presentación, nunca los datos del catálogo.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '../dist', file),'utf8');
const catalog = JSON.parse(read('assets/catalogo.json'));
const element = {addEventListener(){},classList:{toggle(){}}};
const api = vm.runInNewContext(read('app-v2.js').replace(/\ninit\(\);\s*$/, '\n'+
  'all=catalog.items;archived=catalog.archivedItems;documents=catalog.documents;'+
  '({parseQuery,resolveItem,approximateCodeNotice,displayTarget,quickSummary,sourceDifference,differenceNote,sourceLinks})'), {
  window:{addEventListener(){}},navigator:{},localStorage:{getItem(){return null;}},
  document:{addEventListener(){},querySelector(){return element;}},catalog
});
const before=JSON.stringify(catalog);
for(const query of ['1-2-2.0','01.02.2.0','01-2-2.0']){
  const q=api.parseQuery(query);
  assert.match(api.approximateCodeNotice(q,1),/No hay un código exacto.*coincidencias son aproximadas/);
  assert.doesNotMatch(api.approximateCodeNotice(q,0),/coincidencias son aproximadas/);
}
for(const query of ['01-02','01-02-2.0','010220','01 02 2.0','E11','10-19 años','HTA','DM2']){
  assert.equal(api.approximateCodeNotice(api.parseQuery(query),1),'',query);
}
let labelled=0;
for(const item of [...catalog.items,...catalog.archivedItems]){
  const displayed=api.displayTarget(item);
  if(displayed!==item.target){
    assert.equal(item.kind,'evaluation');
    assert.match(item.code,/^(01|03)-/);
    const source=item.fullText.match(/^\s*Meta\s+Quinquenal\s*:\s*(\d+)\s*%\s*$/im);
    assert.ok(source,item.id);
    assert.equal(displayed,'Quinquenal: '+source[1]+' %',item.id);
    assert.ok(api.quickSummary(item).includes(displayed),item.id);
    assert.equal(api.displayTarget({...item,fullText:''}),item.target);
    assert.equal(api.displayTarget({...item,historical:true}),item.target);
    labelled++;
  }
  for(const code of item.officialCodes||[]){
    if(item.historical)continue;
    assert.equal(api.resolveItem(code)?.id,item.id,code);
    assert.equal(api.approximateCodeNotice(api.parseQuery(code),1),'',code);
  }
}
assert.equal(labelled,10);
for(const [code,page,individual,design] of [
 ['06-46-1C',119,'V-2.0','V-1.0'],['06-47-1C',121,'V-2.0','V-1.0'],
 ...Array.from({length:8},(_,n)=>['07-01-'+(9+n)+'C',124,'V-2.1','V-2.0'])
]){
 const item=api.resolveItem(code);
 assert.ok(item.fullText.includes(individual),code);
 const info=api.sourceDifference(item,code);
 assert.equal(info.page,page);
 assert.equal(info.individual,individual);
 assert.equal(info.design,design);
 const links=api.sourceLinks(item,info);
 assert.ok(links.includes('Ficha individual '+individual),code);
 assert.ok(links.includes('Diseño 2027 '+design+', pág. '+page),code);
 assert.ok(links.includes(item.sourceFile+'#page=1'),code);
 assert.ok(links.includes('diseno-epss-2027.pdf#page='+page),code);
 assert.equal(api.sourceDifference({...item,sourceFile:'otra.pdf'},code),null);
}
for(const [code,other,inv,page] of [['03-04-1C','03-04-2C',83,104],['03-45-1C','03-45-2C',83,105],['03-45-3C','03-45-4C',84,106]]){
 const item=api.resolveItem(code);
 const note=api.differenceNote(api.sourceDifference(item,code));
 assert.ok(note.includes(code)&&note.includes('#page='+inv+'"')&&note.includes('#page='+page+'"'),code);
 assert.equal(api.sourceDifference(item,other),null,other);
}
assert.equal(JSON.stringify(catalog),before);
const html=read('index.html');
const revision=html.match(/app-v2\.js\?v=\d+-(r\d+)/)?.[1];
assert.ok(revision&&html.includes('</time> · '+revision));
console.log('Verificadas las etiquetas de las fuentes y metas, las diferencias de población y los avisos de búsqueda.');
// Umbral de contraste de la paleta utilizada en el aviso de participación en MR.
// La medición de los estilos finales se repite con el navegador.
const theme=read('theme.css');
const dark=theme.match(/html\[data-theme=dark\]\s*\{([^}]+)\}/)[1];
const palette=Object.fromEntries([...dark.matchAll(/(--[\w-]+)\s*:\s*#([a-f0-9]{6})\s*;/ig)].map(m=>[m[1],m[2]]));
const luminance=hex=>hex.match(/../g).map(c=>parseInt(c,16)/255)
  .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
  .reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
assert.match(theme,/html\[data-theme=dark\]\s+#detail-modal\s+\.notice[^{]*\{[^}]*background:\s*var\(--ap-subtle\)/);
const base=luminance(palette['--ap-subtle']);
for(const token of ['--ap-accent','--ink','--ap-ink']){
  const value=luminance(palette[token]);
  assert.ok((Math.max(value,base)+.05)/(Math.min(value,base)+.05)>=4.5,token);
}
