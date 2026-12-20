import puppeteer from 'puppeteer-core';
const [,, url, out, ...ys] = process.argv;
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--window-size=1440,900']});
const p = await b.newPage(); const VW=+(process.env.VW||1440),VH=+(process.env.VH||900);await p.setViewport({width:VW,height:VH,isMobile:VW<700,hasTouch:VW<700,deviceScaleFactor:1});
p.on('console',m=>console.log('[console]',m.type(),m.text().slice(0,300)));
p.on('pageerror',e=>console.log('[pageerror]',e.message.slice(0,400)));
await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
await p.goto(url,{waitUntil:'load'});
await p.waitForFunction(()=>!document.body.classList.contains('is-loading'),{timeout:150000}).catch(e=>console.log('loader timeout'));
await new Promise(r=>setTimeout(r,6000));
let i=0;
for (const y of (ys.length?ys:['0'])) {
  await p.evaluate(v=>{const h=document.documentElement.scrollHeight-innerHeight;window.scrollTo(0,h*parseFloat(v)/100);},y);
  await new Promise(r=>setTimeout(r,2500));
  await p.screenshot({path:`${out}-${i++}.png`});
  console.log('shot',y);
}
await b.close();
