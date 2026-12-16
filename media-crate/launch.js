import {readImages} from './scan.js';
import {allowed,photo} from './direct.js';
import {pack} from './zip.js';
import {unpack,jpeg} from './archive.js';

const $=id=>document.getElementById(id);
const say=message=>$('status').textContent=message;
const limit=256*1024*1024;
let broad=false,groups=[],origins=[],results=[],busy=false,summary='';
function update(){
  const n=results.length?results.filter(item=>item.checked).length:groups.length;
  $('download').textContent=(results.length?'Save selected ZIP':'Download all photos')+(n?' ('+n+')':'');
  $('download').disabled=busy||!n;
  $('more').disabled=$('pack').disabled=busy;
  $('retry').disabled=busy;
  $('more').hidden=broad;
  $('download').hidden=broad&&!results.length;
  $('preview').disabled=busy||!groups.length;
  $('preview').textContent=results.length?'Select all':'Preview & select';
}
async function task(action){
  if(busy)return;
  busy=true;update();
  try{await action()}catch(error){say(error.message||'Could not finish. Try again.')}
  finally{busy=false;update()}
}
async function scan(wide=false){
  broad=wide;
  results.forEach(item=>URL.revokeObjectURL(item.url));
  groups=[];results=[];origins=[];summary='';
  $('grid').replaceChildren();$('hosts').textContent='';
  $('title').textContent='Finding product photos…';
  say('Checking the open page…');
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(!/^https?:/.test(tab?.url))throw Error();
    const [{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:readImages,args:[broad]});
    groups=result.groups.map(group=>group.filter(allowed)).filter(group=>group.length);
    $('title').textContent=result.title;
    const hosts=[...new Set(groups.flat().map(url=>new URL(url).hostname))];
    origins=hosts.map(h=>'https://'+h+'/*');
    $('hosts').textContent=hosts.length?'From '+hosts.join(', '):'';
    say(broad&&groups.length?'Wider results may include unrelated photos. Preview and select only the ones you want.':groups.length?'Keep this popup open while downloading. Files come directly from the hosts above.':'No gallery found. Open the product gallery, let it load and press Rescan.');
  }catch{
    $('title').textContent='Open a product page';
    say('Chrome cannot read this page. Try a regular store page and refresh it.');
  }
}
function show(){
  $('grid').replaceChildren();
  results.forEach((item,i)=>{
    const card=document.createElement('label'),img=new Image(),box=document.createElement('input');
    card.className='card';
    img.src=item.url;img.alt='Photo '+(i+1);
    box.type='checkbox';box.checked=item.checked;
    box.onchange=()=>{item.checked=box.checked;update()};
    card.append(img,box,' '+(i+1));$('grid').append(card);
  });
}
async function collect(){
  if(results.length)return;
  if(!await chrome.permissions.request({origins})){
    say('Host access declined. No files downloaded.');return;
  }
  const unseen=new Set(),found=[];
  let remaining=limit,next=0,done=0,failed=0;
  say('Loading product photos…');
  async function worker(){
    while(next<groups.length){
      const index=next++;
      let file;
      for(const url of groups[index]){
        try{file=await photo(url,Math.min(remaining,32*1024*1024));break}
        catch{/* Retry another size. */}
      }
      if(file){
        const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())).join('.');
        if(!unseen.has(digest)&&file.size<=remaining){
          unseen.add(digest);remaining-=file.size;found[index]=file;
        }else if(!unseen.has(digest))failed++;
      }else failed++;
      say('Checked '+(++done)+' of '+groups.length+' photos…');
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  results=found.filter(Boolean).map(file=>({file,checked:!broad,url:URL.createObjectURL(file)}));
  summary=failed?' · '+failed+' unavailable':'';
  show();
  say(results.length?results.length+' unique photos'+summary+(broad?'. Select photos to save.':'. Uncheck any you don’t want.'):'The image hosts returned no usable photos. Open the gallery and rescan.');
}
async function save(files){
  if(!files.length)return;
  const prefix=$('prefix').value.replace(/[^a-z0-9_-]+/gi,'-')||'product';
  const output=[];
  let total=0;
  for(const file of files){
    const media=$('jpeg').checked&&file.type.startsWith('image/')?await jpeg(file):file;
    total+=media.size;
    if(total>limit||output.length>=500)throw Error('Select up to 500 files totaling 256 MB.');
    output.push(media);
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(await pack(output,prefix));
  a.download=prefix+'-photos.zip';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  say('ZIP requested · '+files.length+' files'+summary+'. Check Downloads.');
}
$('more').onclick=()=>task(()=>scan(true));
$('retry').onclick=()=>task(scan);
$('preview').onclick=()=>task(async()=>{
  if(!results.length)return collect();
  results.forEach(item=>item.checked=true);show();
});
$('download').onclick=()=>task(async()=>{
  await collect();
  await save(results.filter(item=>item.checked).map(item=>item.file));
});
$('pack').onclick=()=>task(async()=>{
  const files=[];
  for(const f of $('local').files){
    if(/\.mhtml?$/i.test(f.name)||/\.mht$/i.test(f.name))files.push(...await unpack(f));
    else if(/\.(jpe?g|webp|avif|png|bmp|gif|mp4|webm|mov|m4v)$/i.test(f.name))files.push(f);
  }
  if(!files.length)return say('Choose local media or a saved Chrome page first.');
  await save(files);
});
task(scan);
