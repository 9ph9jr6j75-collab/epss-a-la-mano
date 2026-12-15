#!/usr/bin/env node
// Prueba local con Playwright y Chromium. La barra del sistema no forma parte de la página.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const dist=path.resolve(process.argv[2]||path.join(__dirname,'../dist'));
const origin='https://prueba.test';
async function run(){
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    const page=await browser.newPage({viewport:{width:440,height:956},deviceScaleFactor:3,
      hasTouch:true,isMobile:true,colorScheme:'dark',serviceWorkers:'block'});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());
      const file=path.resolve(dist,u.pathname==='/'?'index.html':u.pathname.slice(1));
      if(u.origin!==origin||!file.startsWith(dist+path.sep)||!/[.](html|css|js|json|webmanifest|svg|png)$/.test(file)||!fs.existsSync(file))return route.abort();
      return route.fulfill({path:file});
    });
    const cdp=await page.context().newCDPSession(page);
    const close=page.getByRole('button',{name:'Cerrar ficha',exact:true});
    const panel=page.locator('#detail-modal .detail-panel');
    async function check(insets,stage){
      const {width,height}=page.viewportSize();
      const b=await close.boundingBox();
      assert(b&&b.width>=44&&b.height>=44&&b.y>=insets.top&&b.x>=insets.left
        &&b.x+b.width<=width-insets.right&&b.y+b.height<=height-insets.bottom,
        stage+' · '+width+' × '+height+' · botón '+JSON.stringify(b)+' · márgenes '+JSON.stringify(insets));
      assert.ok(await close.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }),stage+' · botón cubierto');
      assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),stage+' · ficha con desborde horizontal');
      return b;
    }
    async function resize(width,height,top,right,bottom,left){
      const insets={top,right,bottom,left};
      await page.setViewportSize({width,height});
      await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      return insets;
    }
    const portrait=await resize(440,956,62,0,34,0);
    await page.goto(origin+'/#ficha=02-01-1.0');
    await close.waitFor();
    assert.match(await page.innerText('#detail-title'),/Cobertura de salud oral/);
    const first=await check(portrait,'Ficha de la captura');
    console.log('440 × 956 · botón en y='+first.y+' a '+(first.y+first.height));
    await page.locator('[data-detail-mode="full"]').tap();
    await panel.evaluate(el=>el.scrollTop=el.scrollHeight);
    await check(portrait,'Fin de la lectura');
    await check(await resize(956,440,0,62,21,62),'Giro a horizontal');
    await check(await resize(440,956,62,0,34,0),'Regreso a vertical');
    await close.tap();
    await panel.waitFor({state:'hidden'});
    for(const [w,h,t,b,theme,size] of [[320,568,20,0,'light','larger'],[390,844,47,34,'dark','large'],
        [430,932,59,34,'light','normal'],[375,667,0,0,'dark','normal'],[1280,850,0,0,'light','normal']]){
      const safe=await resize(w,h,t,0,b,0);
      await page.evaluate(({theme,size})=>{
        document.documentElement.dataset.theme=theme;
        document.documentElement.dataset.reading=size;
      },{theme,size});
      await page.fill('#search','02-01-2.0');
      const card=page.locator('#cards [data-open="02-01-2.0"]').first();
      await card.tap();
      await close.waitFor();
      await check(safe,'Ficha vigente');
      await panel.evaluate(el=>el.scrollTop=el.scrollHeight);
      await check(safe,'Resumen desplazado');
      await close.tap();
      await panel.waitFor({state:'hidden'});
      assert.equal(await page.inputValue('#search'),'02-01-2.0');
      assert.ok(await card.isVisible());
    }
    assert.deepEqual(errors,[]);
    console.log('Cierre de fichas verificado en vertical y horizontal, con y sin márgenes de sistema.');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
