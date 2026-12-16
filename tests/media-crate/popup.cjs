const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('assert');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM});
try{
const ctx=await b.newContext({viewport:{width:368,height:600}});
const source=await ctx.newPage();
const scanner=fs.readFileSync('scan.js','utf8').replace('export ','');
const cases=[
 ['www.amazon.in','<div id="altImages"><img src="https://m.media-amazon.com/images/I/aa._SX50_.jpg"></div>','aa.jpg'],
 ['www.myntra.com','<script type="application/json">{"pdpData":{"media":{"albums":[{"images":[{"src":"https://assets.myntassets.com/item/($width)/($height)/bag.jpg"}]}]}}}</script>','2000/2000/bag.jpg'],
 ['www.flipkart.com','<section data-testid="product-gallery"><img src="https://rukminim2.flixcart.com/image/100/100/dress.jpg"></section>','2000/2000/dress.jpg'],
 ['www.etsy.com','<div data-carousel-pane><img src="https://i.etsystatic.com/12/il_300x300.145.jpg"></div>','il_fullxfull.145.jpg'],
 ['store.myshopify.com','<script id="ProductJson-1" type="application/json">{"images":["https://cdn.shopify.com/item_100x100.jpg?v=1&width=40"]}</script>','item.jpg?v=1'],
 ['store.example','<div class="product-gallery"><img data-src="https://img.example/one.jpg"><img data-src="https://img.example/two.jpg"></div>','one.jpg']
];
let html;
await source.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',headers:{'Content-Security-Policy':"default-src 'none'"},body:html}):r.abort());
for(const [host,body,expected] of cases){
html='<h1>Blue Bag</h1>'+body+'<div class="recommendations"><div class="product-gallery"><img src="https://bad.example/other.jpg"></div></div>';
await source.goto('https://'+host+'/product');
const {groups}=await source.evaluate('('+scanner+')()');
console.log(host,groups[0]?.[0]);assert(groups[0]?.[0].endsWith(expected));assert(!groups.flat().some(u=>u.includes('bad.example')));
}
const errors=[],hits=[];
await ctx.exposeFunction('scanPage',code=>source.evaluate('('+code+')()'));
await ctx.addInitScript(()=>{
chrome.tabs={query:async()=>[{id:1,url:'https://store.example/product'}]};
chrome.scripting={executeScript:async({func})=>[{result:await scanPage(func.toString())}]};
chrome.permissions={request:async()=>!window.deny};
chrome.runtime={sendMessage:async m=>{
 if(m.type==='save'){
 const a=document.createElement('a');a.href=m.url;a.download=m.filename;a.click();return {value:1}
 }
 return {value:m.type==='check'?'complete':true};
}};
});
await ctx.route(/^https:\/\/img\.example/,async r=>{
hits.push(r.request().url());await new Promise(resolve=>setTimeout(resolve,300));
await r.fulfill({path:r.request().url().endsWith('one.jpg')?'128.png':'48.png',headers:{'Access-Control-Allow-Origin':'*'}});
});
const runner=await ctx.newPage();runner.on('pageerror',e=>errors.push(e.message));
await runner.goto('http://127.0.0.1:8897/runner.html');
async function popup(){
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000);
 await p.goto('http://127.0.0.1:8897/launch.html');await p.waitForSelector('#download:enabled');return p;
}
let ui=await popup();
assert.equal(hits.length,0);await ui.evaluate(()=>window.deny=true);await ui.click('#download');assert.equal(hits.length,0);
await ui.evaluate(()=>window.deny=false);
let event=runner.waitForEvent('download',{timeout:6000});await ui.click('#download');
await ui.waitForFunction(()=>document.querySelector('#status').innerText.includes('Started'));
await ui.close();
const zip=await event;assert.equal(zip.suggestedFilename(),'Blue-Bag-photos.zip');await zip.saveAs('require-full.zip');
console.log('Popup closed, saved',zip.suggestedFilename(),hits);
await runner.waitForTimeout(1200);ui=await popup();await ui.click('#preview');await ui.waitForSelector('.card');
await ui.locator('.card').first().click();
event=runner.waitForEvent('download',{timeout:5000});await ui.click('#download');await(await event).saveAs('require-selected.zip');
assert.equal(hits.length,4);assert.deepEqual(errors,[]);console.log('Preview selection passed');
}finally{await b.close()}
})();
