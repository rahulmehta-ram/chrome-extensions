import {readImages} from './scan.js';
import {allowed} from './direct.js';
import {collectFiles} from './jobs.js';
import {unpack} from './archive.js';

const $=id=>document.getElementById(id);
const say=message=>$('status').textContent=message;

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
    $('prefix').value=name(result.title);
    const hosts=[...new Set(groups.flat().map(url=>new URL(url).hostname))];
    origins=hosts.map(h=>'https://'+h+'/*');
    $('hosts').textContent=hosts.length?'From '+hosts.join(', '):'';
    say(broad&&groups.length?'Wider results may include unrelated photos. Preview and select only the ones you want.':groups.length?'Downloads continue in the background. Keep this popup open for previews.':'No gallery found. Open the product gallery, let it load and press Rescan.');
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
  const {files,failed}=await collectFiles(groups,(n,total)=>say('Checked '+n+' of '+total+' photos…'));
  results=files.map(file=>({file,checked:!broad,url:URL.createObjectURL(file)}));
  summary=failed?' · '+failed+' unavailable':'';
  show();
  say(results.length?results.length+' unique photos'+summary+(broad?'. Select photos to save.':'. Uncheck any you don’t want.'):'The image hosts returned no usable photos. Open the gallery and rescan.');
}
const channel=new BroadcastChannel('media-crate-jobs');
channel.onmessage=({data})=>{if(data.status)$('job').textContent=data.status};
channel.postMessage({query:true});
function name(value){
  return value.normalize('NFKC').replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,44).replace(/^-+|-+$/g,'')||'product';
}
async function save(files){
  if(!files&&!await chrome.permissions.request({origins}))return say('Access declined. No files downloaded.');
  const ready=await chrome.runtime.sendMessage({target:'worker',type:'prepare'});
  if(!ready?.value)throw Error(ready?.error||'Could not start ZIP builder');
  const job={files,groups:files?undefined:groups,prefix:name($('prefix').value),convert:$('jpeg').checked};
  const id=crypto.randomUUID();
  await new Promise((resolve,reject)=>{
    function receive({data}){
      if(data.id!==id)return;
      clearTimeout(timeout);channel.removeEventListener('message',receive);
      if(data.accepted)resolve();
      else reject(Error('A ZIP is already running. Wait until the badge changes.'));
    }
    const timeout=setTimeout(()=>{channel.removeEventListener('message',receive);reject(Error('Builder unavailable. Retry the download.'))},7000);
    channel.addEventListener('message',receive);
    channel.postMessage({id,job});
  });
  say('Started. You can close this popup and check the toolbar badge.');
}
$('more').onclick=()=>task(()=>scan(true));
$('retry').onclick=()=>task(scan);
$('preview').onclick=()=>task(async()=>{
  if(!results.length)return collect();
  results.forEach(item=>item.checked=true);show();
});
$('download').onclick=()=>task(async()=>{
  await save(results.length?results.filter(item=>item.checked).map(item=>item.file):null);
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
