import {pack} from './zip.js';

const formats=new Map(Object.entries({
  'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif','image/gif':'gif','image/bmp':'bmp'
}));
function allowed(raw){
  try{
    const u=new URL(raw);
    return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&
      /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)&&
      !/\.(?:local|internal|localhost|lan|home|arpa)$/i.test(u.hostname);
  }catch{return false}
}
async function photo(url,limit){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
    const type=response.headers.get('content-type')?.split(';')[0].toLowerCase();
    if(!response.ok||!formats.has(type)||Number(response.headers.get('content-length'))>limit)throw Error('Unavailable image');
    const parts=[],reader=response.body.getReader();
    let bytes=0;
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.length;
      if(bytes>limit)throw Error('Too large');
      parts.push(value);
    }
    const file=new File(parts,'photo.'+formats.get(type),{type});
    const bitmap=await createImageBitmap(file);
    const small=bitmap.width<48||bitmap.height<48;
    bitmap.close();
    if(small)throw Error('Icon');
    return file;
  }finally{clearTimeout(timer);controller.abort()}
}

export function setupGallery(groups,report){
  const panel=document.getElementById('direct');
  const button=document.getElementById('productZip');
  const photos=groups.map(group=>group.filter(allowed)).filter(group=>group.length);
  panel.hidden=!photos.length;
  if(!photos.length)return;
  const hosts=[...new Set(photos.flat().map(url=>new URL(url).hostname))];
  const origins=hosts.map(host=>'https://'+host+'/*');
  document.getElementById('hosts').textContent='Image hosts · '+hosts.join(', ');
  button.textContent='Download product ZIP ('+photos.length+')';
  button.onclick=async()=>{
    if(button.dataset.running)return;
    button.dataset.running='yes';
    button.disabled=true;
    const prefix=document.getElementById('prefix').value.replace(/[^a-z0-9_-]+/gi,'-').slice(0,48)||'product';
    const files=[],seen=new Set();
    let failed=0,duplicates=0,remaining=256*1024*1024;
    try{
      if(!await chrome.permissions.request({origins})){
        report('Access declined. Use Save ZIP for the selected local copies.');
        return;
      }
      for(const [i,variants] of photos.entries()){
        report('Downloading product photo '+(i+1)+' of '+photos.length+'…');
        let file;
        for(const url of variants){
          try{file=await photo(url,Math.min(remaining,32*1024*1024));break}
          catch{/* Try the next size that the page actually supplied. */}
        }
        if(!file){failed++;continue}
        const id=new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())).join('.');
        if(seen.has(id)){duplicates++;continue}
        seen.add(id);remaining-=file.size;files.push(file);
      }
      if(files.length){
        const a=document.createElement('a');
        a.href=URL.createObjectURL(await pack(files,prefix));
        a.download=prefix+'-gallery.zip';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      }
      report(files.length+' photos packed · '+duplicates+' duplicates · '+failed+' unavailable.'+(failed?' Try the local copies below for missing photos.':''));
    }catch{report('Could not finish the product download. Check site access or use the local copies.')}
    finally{button.disabled=false;delete button.dataset.running}
  };
}
