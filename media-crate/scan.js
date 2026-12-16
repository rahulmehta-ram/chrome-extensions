// This function runs in the source tab's isolated world, without external dependencies.
export function readImages(){
  const images=[], crops=[], seen=new Set();
  let length=0, skipped=0;
  const width=innerWidth,height=innerHeight;
  // Favor product regions over navigation, tracking pixels and recommendations.
  const products=new Set(), refs=new Set(), groups=[];
  const excluded='header,footer,nav,[class*="recommend" i],[id*="recommend" i],[class*="related" i],[class*="similar" i],[class*="review" i],[class*="sponsor" i],[class*="advert" i],[class*="swatch" i],[class*="product-card" i],[class*="productcard" i],[class*="recently" i],[class*="cross-sell" i],[class*="upsell" i],[data-testid*="recommend" i]';
  const gallery='#imageBlock,#altImages,#main-image-container,#landingImage,#imgTagWrapperId,[class*="product-gallery" i],[class*="product__media" i],[class*="product-media" i],[class*="image-grid" i],[class*="product-image" i],[class*="listing-image" i],[data-testid*="listing-image" i],[data-testid*="product-image" i],[id*="product-gallery" i],media-gallery,[data-product-media],.productView-images,[id*="imagegallery" i]';
  function absolute(raw){
    if(typeof raw!=='string'||!raw.trim()||raw.length>4096)return;
    try{
      const url=new URL(raw,document.baseURI);
      if(/^https?:$/.test(url.protocol)&&!url.username&&!url.password){
        url.hash='';return url.href;
      }
    }catch{}
  }
  const identity=raw=>{
    const u=new URL(raw);
    for(const k of ['width','height','w','h','quality','q','dpr','fit'])u.searchParams.delete(k);
    return u.href.replace(/\._[^/]+_\.(jpg|png|webp)/i,'.$1').replace(/il_\d+x\d*\./,'il_fullxfull.').replace(/_\d+x\d*(?=\.)/,'');
  };
  function group(entries){
    const options=[];
    for(const [raw,score] of entries){
      const url=absolute(raw);
      if(!url||/\.(svg|mp4|m3u8|webm)(\?|$)|\b(?:spacer|placeholder|sprite|play-button|transparent|blank|loading)\b/i.test(url))continue;
      options.push({url,score});
    }
    if(!options.length)return;
    const ids=new Set(options.map(o=>identity(o.url)));
    let item=groups.find(g=>g.some(o=>ids.has(identity(o.url))));
    if(!item){if(groups.length>=100)return;groups.push(item=[])}
    for(const o of options){
      refs.add(o.url);
      const old=item.find(entry=>entry.url===o.url);
      if(old)old.score=Math.max(old.score,o.score);
      else item.push(o);
    }
    item.sort((a,b)=>b.score-a.score);
  }
  const trees=[document];
  for(const tree of trees){
    if(trees.length>=100)break;
    for(const el of tree.querySelectorAll('*')){
      if(el.shadowRoot&&trees.length<100)trees.push(el.shadowRoot);
    }
  }
  const all=selector=>trees.flatMap(tree=>Array.from(tree.querySelectorAll(selector)));
  const photos=all('img');
  const schema=[];
  function walk(node){
    if(!node||typeof node!=='object')return;
    if(Array.isArray(node)){node.forEach(walk);return}
    if(['Product','ProductGroup'].some(t=>[node['@type']].flat().includes(t)))schema.push(node);
    for(const k of ['@graph','mainEntity'])if(node[k])walk(node[k]);
  }
  for(const script of document.querySelectorAll('script[type="application/ld+json"]')){
    if(script.textContent.length<2000000)try{walk(JSON.parse(script.textContent))}catch{}
  }
  const canonical=absolute(document.querySelector('link[rel=canonical]')?.href)||location.href;
  const path=url=>url?.split(/[?#]/)[0].replace(/\/$/,'');
  const title=document.querySelector('h1')?.innerText.trim();
  const current=schema.find(p=>path(absolute(p.url||p['@id']))===path(canonical))||
    schema.find(p=>p.name&&p.name===title)||(schema.length===1?schema[0]:null);
  for(const img of [current?.image].flat())group([[img?.contentUrl||img?.url||img,4500]]);
  for(const tag of document.querySelectorAll('meta[property="og:image"]'))group([[tag.content,1400]]);
  const roots=[...all('[class*="gallery" i],[class*="carousel" i],[id*="gallery" i],[class*="slider" i]')].filter(x=>!x.closest(excluded)&&x.querySelector('img'));
  const primary=roots.find(x=>x.querySelector(gallery)||[...x.querySelectorAll('img')].some(i=>refs.has(i.currentSrc||i.src)))||roots.find(x=>/gallery/i.test(x.className+' '+x.id))||(groups.length?null:roots[0]);
  // A thumbnail strip may be the only place exposing the other angles.
  for(const img of photos){
    if(img.closest(excluded)||/video|play icon|360°/i.test(img.alt))continue;
    if(!refs.has(img.currentSrc||img.src)&&!img.closest(gallery)&&!primary?.contains(img)&&!img.matches('[itemprop="image"],[data-old-hires],[data-zoom-image]'))continue;
    products.add(img);
    const entries=[];
    for(const attr of ['data-old-hires','data-zoom-image','data-zoom-src','data-large-image','data-full','data-original','data-src','data-lazy-src']){
      entries.push([img.getAttribute(attr),attr.includes('src')?2000:10000]);
    }
    for(const link of [img.closest('[data-zoom-src]'),img.closest('[data-full-image]')]){
      if(link)entries.push([link.dataset.zoomSrc||link.dataset.fullImage,9500]);
    }
    const href=img.closest('a')?.href;
    if(/\.(jpe?g|png|webp|avif)(\?|$)/i.test(href))entries.push([href,9000]);
    for(const el of [img,...(img.closest('picture')?.querySelectorAll('source')||[])]){
      for(const src of [el.srcset,el.getAttribute('data-srcset')]){
        for(const part of (src||'').split(/,\s*(?=https?:|\/)/)){
          const [url,size]=part.trim().split(/\s+/);
          entries.push([url,(parseFloat(size)||1)*(size?.endsWith('x')?1000:1)]);
        }
      }
    }
    try{for(const [url,size] of Object.entries(JSON.parse(img.dataset.aDynamicImage)))entries.push([url,Number(size[0])||1])}catch{}
    entries.push([img.currentSrc,img.naturalWidth||1],[img.getAttribute('src'),1]);
    group(entries);
  }
  for(const el of all(gallery+', [style*="background"]')){
    if(el.closest(excluded)||!el.closest(gallery)&&!primary?.contains(el))continue;
    const url=getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)/)?.[1];
    if(url){products.add(el);group([[url,1500]])}
  }
  for(const video of document.querySelectorAll('video')){
    const url=absolute(video.currentSrc);
    if(url)refs.add(url);
  }
  // Amazon embeds the chosen color's image array directly in page text.
  if(/(^|\.)amazon\.[a-z.]+$/i.test(location.hostname)){
    for(const el of document.scripts){
      const text=el.textContent;
      if(text.length>2500000||!text.includes('colorImages'))continue;
      const encoded=text.match(/["']colorImages["']\s*:\s*\{\s*["']initial["']\s*:\s*(\[[\s\S]*?\])\s*[,}]/);
      if(encoded)try{
        for(const angle of JSON.parse(encoded[1]))group([[angle.hiRes,12000],[angle.large,3000],[angle.thumb,100]]);
      }catch{}
    }
  }
  const galleryUrls=groups.map(g=>g.slice(0,5).map(o=>o.url));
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
    crops.push({x,y,w,h,product:products.has(el)});
  }
  const list=photos.filter(i=>i.complete&&i.naturalWidth);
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
  return {galleryUrls,refs:[...refs],images,crops,skipped,width,height,left:scrollX,top:scrollY};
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
