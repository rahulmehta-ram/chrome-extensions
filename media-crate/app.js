import {pack} from './zip.js';
const $=id=>document.getElementById(id);
const items=new Map();
const report=text=>$('status').textContent=text;
let busy=false;
const visible=()=>[...items.values()].filter(x=>x.type.startsWith($('kind').value)&&x.file.name.toLowerCase().includes($('search').value.toLowerCase()));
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
async function add(files,extra=''){
  report('Checking files locally…');
  let bytes=[...items.values()].reduce((s,x)=>s+x.file.size,0), added=0, duplicates=0;
  for(const file of files){
    if(!file.size||!(/\.(png|jpe?g|gif|webp|avif|bmp|mp4|webm|mov|m4v)$/i.test(file.name))||items.size>=500||bytes+file.size>256*1048576) continue;
    const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))).join('.');
    if(items.has(key)){duplicates++;continue}
    const type=/\.(mp4|webm|mov|m4v)$/i.test(file.name)?'video':'image';
    items.set(key,{file,type,url:URL.createObjectURL(file),selected:true});
    added++;bytes+=file.size;
  }
  $('kind').value=$('search').value='';
  report(added+' added · '+duplicates+' duplicates · '+(files.length-added-duplicates)+' unsupported or over limit (500 files, 256 MB). '+extra);
}
// Runs in Chrome's isolated world. Never resolve or request a page URL.
function readImages(){
  const images=[], seen=new Set();
  let length=0, skipped=0;
  for(const img of document.images){
    if(!img.complete||!img.naturalWidth||seen.has(img.currentSrc))continue;
    seen.add(img.currentSrc);
    const w=img.naturalWidth,h=img.naturalHeight;
    if(w*h>12000000||images.length>=100||length>=16000000){skipped++;continue}
    try{
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      canvas.getContext('2d').drawImage(img,0,0);
      const data=canvas.toDataURL('image/png');
      if(!data.startsWith('data:image/png;base64,')||length+data.length>16000000){skipped++;continue}
      length+=data.length;
      images.push(data);
    }catch{skipped++}
  }
  return {images,skipped};
}
$('scan').onclick=()=>run(async()=>{
  report('Reading loaded images…');
  try{
    const [{result}]=await chrome.scripting.executeScript({target:{tabId:Number(location.hash.slice(1))},func:readImages});
    const files=result.images.map((data,i)=>new File([Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0))],'page-'+(i+1)+'.png',{type:'image/png'}));
    await add(files,result.skipped+' blocked or over scan limits. For other media, add local files.');
  }catch{report('Page unavailable. Open the extension again from a normal webpage or add local files.')}
});
for(const [button,input] of [['files','picker'],['folder','directory']]){
  $(button).onclick=()=>$(input).click();
  $(input).onchange=()=>{const files=Array.from($(input).files);$(input).value='';run(()=>add(files))};
}
window.ondragover=e=>e.preventDefault();
window.ondrop=e=>{e.preventDefault();const files=Array.from(e.dataTransfer.files);if(files.length)run(()=>add(files))};
$('kind').onchange=$('search').oninput=render;
$('all').onclick=()=>{visible().forEach(x=>x.selected=true);render()};
$('none').onclick=()=>{items.forEach(x=>x.selected=false);render()};
$('clear').onclick=()=>{items.forEach(x=>URL.revokeObjectURL(x.url));items.clear();report('Crate cleared. Original files are unchanged.');render()};
$('save').onclick=()=>run(async()=>{
  const prefix=$('prefix').value.replace(/[^a-z0-9_-]+/gi,'-').slice(0,48)||'product';
  const files=chosen().map(x=>x.file);
  report('Packing '+files.length+' files…');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(await pack(files,prefix));
  a.download=prefix+'-media.zip';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  report('ZIP requested. Check your browser downloads.');
});
render();
