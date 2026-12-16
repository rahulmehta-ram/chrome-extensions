// This function runs in the source tab's isolated world, without external dependencies.
export function readImages(){
  const images=[], crops=[], seen=new Set();
  let length=0, skipped=0;
  const width=innerWidth,height=innerHeight;
  // Favor product regions over navigation, tracking pixels and recommendations.
  const products=new Set();
  const refs=new Set();
  function remember(raw){
    if(!raw||typeof raw!=='string'||raw.length>4096||refs.size>=400)return;
    try{
      const url=new URL(raw,document.baseURI);
      if(/^https?:$/.test(url.protocol)&&!url.username&&!url.password){
        url.hash='';
        refs.add(url.href);
      }
    }catch{}
  }
  function product(data){
    if(!data||typeof data!=='object')return;
    if(Array.isArray(data)){data.forEach(product);return}
    if(data['@graph'])product(data['@graph']);
    if([data['@type']].flat().includes('Product')){
      for(const img of [data.image].flat())remember(img?.contentUrl||img?.url||img);
      for(const clip of [data.video].flat())remember(clip?.contentUrl);
    }
  }
  for(const script of document.querySelectorAll('script[type="application/ld+json"]')){
    if(script.textContent.length<1000000)try{product(JSON.parse(script.textContent))}catch{}
  }
  for(const tag of document.querySelectorAll('meta[property="og:image"],meta[property="og:video"]'))remember(tag.content);
  const gallery='[id*="gallery" i],[class*="gallery" i],[class*="carousel" i],[class*="product-image" i],[class*="image-grid" i],[id*="imageblock" i],[id*="altimages" i],[itemprop="image"],[data-testid*="listing-image" i]';
  for(const img of document.images){
    if(!refs.has(img.currentSrc)&&!img.closest(gallery)&&!img.hasAttribute('data-old-hires')&&!img.hasAttribute('data-zoom-image'))continue;
    products.add(img);
    for(const key of ['data-old-hires','data-zoom-image','data-src','src'])remember(img.getAttribute(key));
    remember(img.currentSrc);
    for(const candidate of img.srcset.split(/,\s+/))remember(candidate.trim().split(/\s+/)[0]);
    try{Object.keys(JSON.parse(img.getAttribute('data-a-dynamic-image')||'{}')).forEach(remember)}catch{}
  }
  for(const video of document.querySelectorAll('video')){
    remember(video.currentSrc);remember(video.poster);
    video.querySelectorAll('source').forEach(el=>remember(el.src));
  }
  function crop(el){
    const r=el.getBoundingClientRect();
    const x=Math.max(0,r.left),y=Math.max(0,r.top);
    const w=Math.min(width,r.right)-x,h=Math.min(height,r.bottom)-y;
    if(w<48||h<48||crops.length>=48||(el.checkVisibility && !el.checkVisibility({opacityProperty:true,visibilityProperty:true}))){
      skipped++;
      return;
    }
    const top=document.elementFromPoint(x+w/2,y+h/2);
    if(!top||!(el.contains(top)||top.contains(el)||top.parentElement===el.parentElement)){
      skipped++;
      return;
    }
    crops.push({x,y,w,h,product:products.has(el)||!!el.closest(gallery)});
  }
  const list=Array.from(document.images).filter(i=>i.complete&&i.naturalWidth);
  list.sort((a,b)=>Number(products.has(b))-Number(products.has(a))||b.naturalWidth*b.naturalHeight-a.naturalWidth*a.naturalHeight);
  for(const img of list){
    if(seen.has(img.currentSrc))continue;
    const w=img.naturalWidth,h=img.naturalHeight;
    if(w*h<=12000000&&images.length<100&&length<16000000){
      try{
        const canvas=document.createElement('canvas');
        canvas.width=w;canvas.height=h;
        canvas.getContext('2d').drawImage(img,0,0);
        const data=canvas.toDataURL('image/png');
        if(data.startsWith('data:image/png;base64,')&&length+data.length<=16000000){
          length+=data.length;
          images.push({data,w,h,product:products.has(img)});
          seen.add(img.currentSrc);
          continue;
        }
      }catch{/* The browser may restrict pixel access across origins. */}
    }
    crop(img);
  }
  // Some storefronts use a CSS background instead of an image element.
  const candidates=new Set();
  for(let x=28;x<width;x+=56)for(let y=28;y<height;y+=56){
    let el=document.elementFromPoint(x,y);
    for(let depth=0;el&&depth<4;depth++,el=el.parentElement)candidates.add(el);
  }
  for(const el of candidates){
    if(el===document.body||el===document.documentElement||el.matches('img,video')||el.querySelector('img,video'))continue;
    if(getComputedStyle(el).backgroundImage.includes('url('))crop(el);
  }
  return {refs:[...refs],images,crops,skipped,width,height,left:scrollX,top:scrollY};
}

export function png(data,name){
  return new File([Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0))],name,{type:'image/png'});
}

export async function visibleCopies(tabId,result){
  const active=async()=>{
    const [tab]=await chrome.tabs.query({currentWindow:true,active:true});
    return tab?.id===tabId ? tab : null;
  };
  const source=await active();
  if(!source)return [];
  const data=await chrome.tabs.captureVisibleTab(source.windowId,{format:'png'});
  if(!await active())return [];
  const [{result:view}]=await chrome.scripting.executeScript({target:{tabId},func:()=>[innerWidth,innerHeight,scrollX,scrollY]});
  if(view.join()!==[result.width,result.height,result.left,result.top].join())return [];
  const frame=await createImageBitmap(png(data,'screen.png'));
  try{
    const files=[];
    const sx=frame.width/result.width,sy=frame.height/result.height;
    for(const {x,y,w,h,product} of result.crops){
      const canvas=document.createElement('canvas');
      canvas.width=Math.round(w*sx);canvas.height=Math.round(h*sy);
      canvas.getContext('2d').drawImage(frame,x*sx,y*sy,w*sx,h*sy,0,0,canvas.width,canvas.height);
      files.push(png(canvas.toDataURL(),(product?'gallery-crop-':'crop-')+(files.length+1)+'-'+canvas.width+'x'+canvas.height+'.png'));
    }
    return files;
  }finally{frame.close()}
}
