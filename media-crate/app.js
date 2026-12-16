import {setupGallery} from './direct.js';
import {unpack,jpeg} from './archive.js';
import {readImages,visibleCopies,png} from './scan.js';
import {pack} from './zip.js';
const $=id=>document.getElementById(id);
const items=new Map();
const report=text=>$('status').textContent=text;
let busy=false;
const visible=()=>[...items.values()].filter(x=>(x.type.startsWith($('kind').value)||x.origin===$('kind').value)&&x.file.name.toLowerCase().includes($('search').value.toLowerCase()));
const chosen=()=>[...items.values()].filter(x=>x.selected);
function count(){
  const selected=chosen();
  const bytes=selected.reduce((sum,x)=>sum+x.file.size,0);
  $('count').textContent=visible().length+' shown · '+selected.length+' selected in total · '+(bytes/1048576).toFixed(2)+' MB';
  $('save').disabled=busy||!selected.length;
}
function render(){
  $('grid').replaceChildren();
  for(const item of visible()){
    const card=document.createElement('label');
    card.className='card';
    const media=document.createElement(item.type==='video'?'video':'img');
    if(item.type==='video'){media.controls=true;media.preload='metadata'}else media.alt='';
    media.src=item.url;
    media.onerror=()=>media.replaceWith('Preview unavailable ');
    const box=document.createElement('input');
    box.type='checkbox';
    box.checked=item.selected;
    box.onchange=()=>{item.selected=box.checked;count()};
    card.append(media,box,' '+item.file.name);
    $('grid').append(card);
  }
  count();
}
async function run(task){
  if(busy)return;
  busy=true;
  document.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{await task()}catch{report('Could not finish. Try fewer files or a smaller selection.')}
  finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false);render()}
}
async function add(files,extra='',origin='local'){
  report('Checking files locally…');
  let bytes=[...items.values()].reduce((s,x)=>s+x.file.size,0), added=0, duplicates=0;
  for(const file of files){
    if(!file.size||!(/\.(png|jpe?g|gif|webp|avif|bmp|mp4|webm|mov|m4v)$/i.test(file.name))||items.size>=500||bytes+file.size>256*1048576) continue;
    const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))).join('.');
    if(items.has(key)){duplicates++;continue}
    const type=/\.(mp4|webm|mov|m4v)$/i.test(file.name)?'video':'image';
    const group=origin==='page'&&file.name.startsWith('gallery-')?'gallery':origin;
    items.set(key,{file,type,origin:group,url:URL.createObjectURL(file),selected:true});
    added++;bytes+=file.size;
  }
  $('kind').value=$('search').value='';
  report(added+' added · '+duplicates+' duplicates · '+(files.length-added-duplicates)+' unsupported or over limit (500 files, 256 MB). '+extra);
}
const source=Number(location.hash.slice(1));
async function scan(initial){
  report('Reading loaded images…');
  try{
    const [{result}]=await chrome.scripting.executeScript({target:{tabId:source},func:readImages});
    setupGallery(result.galleryUrls,report);
    $('links').value=result.refs.join('\n');
    $('sources').hidden=!result.refs.length;
    $('refcount').textContent=result.refs.length+' product media links · view offline list';
    const files=result.images.map(({data,w,h,product},i)=>png(data,(product?'gallery-page-':'page-')+(i+1)+'-'+w+'x'+h+'.png'));
    const crops=initial&&result.crops.length?await visibleCopies(source,result).catch(()=>[]):[];
    const missed=result.skipped+result.crops.length-crops.length;
    const tip=missed||!files.length&&!crops.length?' Scroll to the product, keep it visible and scan again from the toolbar.':'';
    const media=[...crops,...files].sort((a,b)=>Number(b.name.startsWith('gallery-'))-Number(a.name.startsWith('gallery-')));
    await add(media,crops.length+' screen crops · '+files.length+' readable images · '+missed+' skipped.'+tip,'page');
    const picks=[...items.values()].filter(x=>x.origin==='gallery');
    for(const item of items.values())item.selected=item.origin==='gallery';
    $('kind').value=picks.length?'gallery':'';
    if(!picks.length)report(result.galleryUrls.length?'Use Download product ZIP above for gallery sources. No local copies selected.':'No product gallery identified. Select photos manually from the page below.');
  }catch{report('Cannot read this tab. Refresh the product page and open Media Crate from its toolbar icon.')}
}
$('scan').onclick=()=>run(()=>scan(false));
$('scan').hidden=!source;
for(const [button,input] of [['files','picker'],['folder','directory']]){
  $(button).onclick=()=>$(input).click();
  $(input).onchange=()=>{const files=Array.from($(input).files);$(input).value='';run(()=>add(files))};
}
window.ondragover=e=>e.preventDefault();
window.ondrop=e=>{e.preventDefault();const files=Array.from(e.dataTransfer.files);if(files.length)run(()=>add(files))};
$('kind').onchange=$('search').oninput=render;
$('all').onclick=()=>{const set=new Set(visible());items.forEach(x=>x.selected=set.has(x));render()};
$('none').onclick=()=>{items.forEach(x=>x.selected=false);render()};
$('clear').onclick=()=>{items.forEach(x=>URL.revokeObjectURL(x.url));items.clear();setupGallery([],report);$('links').value='';$('sources').hidden=true;report('Crate cleared. Original files are unchanged.');render()};
$('save').onclick=()=>run(async()=>{
  const prefix=$('prefix').value.replace(/[^a-z0-9_-]+/gi,'-').slice(0,48)||'product';
  const files=[];
  const convert=$('format').value==='jpeg';
  const selection=chosen();
  let size=0;
  for(const item of selection){
    const file=convert&&item.type==='image'?await jpeg(item.file):item.file;
    size+=file.size;
    if(size>256*1048576){report('Export exceeds 256 MB. Select fewer items.');return}
    files.push(file);
  }
  report('Packing '+files.length+' files…');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(await pack(files,prefix));
  a.download=prefix+'-media.zip';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  report('ZIP requested. Check your browser downloads.');
});
render();

if(source && !performance.getEntriesByType('navigation').some(n=>n.type==='reload')){
  run(()=>scan(true)).finally(async()=>{
    const me=await chrome.tabs.getCurrent();
    const [active]=await chrome.tabs.query({currentWindow:true,active:true});
    if(me && active?.id===source)await chrome.tabs.update(me.id,{active:true});
  });
}

$('archive').onclick=()=>$('mhtml').click();
$('mhtml').onchange=()=>{
  const [file]=$('mhtml').files;
  $('mhtml').value='';
  if(file)run(async()=>{
    report('Reading saved media locally…');
    try{
      const files=await unpack(file);
      if(files.length)await add(files,'Only embedded files are available.','archive');
      else report('No supported embedded media found. Try saving after the photos load.');
    }catch(error){report(error.message)}
  });
};
$('list').onclick=()=>{
  const a=document.createElement('a');
  a.download='product-links.txt';
  a.href=URL.createObjectURL(new Blob([$('links').value],{type:'text/plain'}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
};
