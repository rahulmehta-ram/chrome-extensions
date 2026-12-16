// Chrome single-file pages are MIME archives. Read binary attachments only.
// Never render archive HTML or follow Content-Location headers.
export async function unpack(file){
  if(file.size>128*1024*1024)throw Error('Choose an MHTML under 128 MB.');
  const text=await file.text();
  const header=text.split(/\r?\n\r?\n/,1)[0];
  const marker=header.match(/boundary\s*=\s*(?:"([^"]+)"|([^\s;]+))/i);
  const boundary=marker?.[1]||marker?.[2];
  if(!boundary||boundary.length>200||!/^Content-Type:\s*multipart\/related/im.test(header))
    throw Error('Choose a Chrome single-file page (.mhtml).');
  const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif','image/gif':'gif','image/bmp':'bmp','video/mp4':'mp4','video/webm':'webm'};
  const files=[];
  for(const part of text.split('\n--'+boundary).slice(1)){
    const split=part.search(/\r?\n\r?\n/);
    if(split<0||split>65536)continue;
    const headers=part.slice(0,split);
    const mime=headers.match(/^Content-Type:\s*([^;\s]+)/im)?.[1].toLowerCase();
    if(!Object.hasOwn(types,mime)||!/^Content-Transfer-Encoding:\s*base64\s*$/im.test(headers))continue;
    try{
      const raw=atob(part.slice(split).replace(/\s/g,''));
      const bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      files.push(new File([bytes],'archive-'+(files.length+1)+'.'+types[mime],{type:mime}));
    }catch{/* Skip a malformed part and keep subsequent images. */}
    if(files.length===500)break;
  }
  return files;
}
export async function jpeg(file){
  const image=await createImageBitmap(file);
  try{
    if(image.width*image.height>32000000)throw Error('Image too large');
    const canvas=document.createElement('canvas');
    canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.94));
    if(!blob)throw Error('JPEG conversion failed');
    return new File([blob],file.name.replace(/\.[^.]+$/,'.jpg'),{type:'image/jpeg'});
  }finally{image.close()}
}
