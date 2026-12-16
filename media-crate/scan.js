// This function runs in the source tab's isolated world, without external dependencies.
export function readImages(){
  const images=[], crops=[], seen=new Set();
  let length=0, skipped=0;
  const width=innerWidth,height=innerHeight;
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
    crops.push({x,y,w,h});
  }
  const list=Array.from(document.images).filter(i=>i.complete&&i.naturalWidth);
  list.sort((a,b)=>b.naturalWidth*b.naturalHeight-a.naturalWidth*a.naturalHeight);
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
          images.push({data,w,h});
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
  return {images,crops,skipped,width,height,left:scrollX,top:scrollY};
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
    for(const {x,y,w,h} of result.crops){
      const canvas=document.createElement('canvas');
      canvas.width=Math.round(w*sx);canvas.height=Math.round(h*sy);
      canvas.getContext('2d').drawImage(frame,x*sx,y*sy,w*sx,h*sy,0,0,canvas.width,canvas.height);
      files.push(png(canvas.toDataURL(),'crop-'+(files.length+1)+'-'+canvas.width+'x'+canvas.height+'.png'));
    }
    return files;
  }finally{frame.close()}
}
