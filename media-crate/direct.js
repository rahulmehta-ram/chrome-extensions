

const formats=new Map(Object.entries({
  'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif','image/gif':'gif','image/bmp':'bmp'
}));
export function allowed(raw){
  try{
    const u=new URL(raw);
    return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&
      /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)&&
      !/\.(?:local|internal|localhost|lan|home|arpa)$/i.test(u.hostname);
  }catch{return false}
}
export async function photo(url,limit){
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

