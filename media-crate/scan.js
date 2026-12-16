// This function runs in the source tab's isolated world, without external dependencies.
export async function readImages(broad=false){
  // Let a product page finish mounting its gallery, with a firm deadline.
  await new Promise(resolve=>{
    let idle;
    const stop=()=>{observer.disconnect();clearTimeout(idle);clearTimeout(limit);resolve()};
    const observer=new MutationObserver(()=>{clearTimeout(idle);idle=setTimeout(stop,220)});
    const limit=setTimeout(stop,1200);
    observer.observe(document,{childList:true,subtree:true});
    idle=setTimeout(stop,300);
  });
  // Favor product regions over navigation, tracking pixels and recommendations.
  const refs=new Set(), groups=[];
  const excluded='header,footer,nav,[class*="recommend" i],[id*="recommend" i],[class*="related" i],[class*="similar" i],[class*="review" i],[class*="sponsor" i],[class*="advert" i],[class*="swatch" i],[class*="product-card" i],[class*="productcard" i],[class*="recently" i],[class*="cross-sell" i],[class*="upsell" i],[data-testid*="recommend" i]';
  const domain=location.hostname;
  const matchesDomain=name=>domain===name||domain.endsWith('.'+name);
  const amazon=/(^|\.)amazon\.[a-z.]+$/i.test(domain);
  const myntra=matchesDomain('myntra.com');
  const flipkart=matchesDomain('flipkart.com');
  const etsy=matchesDomain('etsy.com');
  const shopify=matchesDomain('myshopify.com')||document.querySelector('meta[name="shopify-digital-wallet"],[id^="shopify-section"],script#shopify-features');
  const specific=[
    amazon&&'#imageBlock_feature_div,#imgTagWrapperId,#main-image-container,#altImages',
    etsy&&'[data-listing-image-id],[data-carousel-pane],[data-listing-page-image-carousel],.listing-page-image-carousel',
    myntra&&'.image-grid-image,.image-grid-imageContainer,.pdp-image,.desktop-media-mainView',
    flipkart&&'[data-testid="product-gallery"],[class*="productImages" i],.CXW8mj',
    shopify&&'product-gallery,product-media-gallery,[data-media-id],[data-product-single-media-wrapper],.product__media-list'
  ].filter(Boolean);
  const gallery='#imageBlockContainer,#ebooksImageBlockContainer,#imageBlock,#thumbnails,.product-thumbnails,.productView-thumbnail,.product-single__photos,.woocommerce-product-gallery,.pdp-image-container,.product__photos,.product__images,[class*="productimage" i],[class*="product_photo" i],[class*="product-slider" i],[class*="imagegrid" i],[class*="pdp-gallery" i],[class*="media-gallery" i],[data-gallery],#altImages,#main-image-container,#landingImage,#imgTagWrapperId,[class*="product-gallery" i],[class*="product__media" i],[class*="product-media" i],[class*="image-grid" i],[class*="product-image" i],[class*="listing-image" i],[data-testid*="listing-image" i],[data-testid*="product-image" i],[id*="product-gallery" i],media-gallery,[data-product-media],.productView-images,[id*="imagegallery" i]'+specific.map(selector=>','+selector).join('');
  function absolute(raw){
    if(typeof raw!=='string'||!raw.trim()||/^(null|undefined|about:blank|#|data:|blob:)/i.test(raw.trim())||raw.length>4096)return;
    try{
      const url=new URL(raw,document.baseURI);
      if(/^https?:$/.test(url.protocol)&&!url.username&&!url.password){
        url.hash='';return url.href;
      }
    }catch{}
  }
  const identity=raw=>{
    const u=new URL(raw);
    for(const k of ['width','height','w','h','quality','q','dpr','fit','sw','sh','imwidth','imheight'])u.searchParams.delete(k);
    return u.href.replace(/\._[^/]+_\.(jpg|png|webp)/i,'.$1').replace(/il_\d+x\d*\./,'il_fullxfull.').replace(/_\d+x\d*(?=\.)/,'');
  };
  function group(entries){
    const options=[];
    for(const [raw,score] of entries){
      const url=absolute(raw);
      if(!url||/\/(?:null|undefined)$/i.test(new URL(url).pathname)||/(?:^|[_.\/-])(?:logo|badge|icon|banner|avatar|share|ratings?|stars?|swatch|loader)(?:[_.\/-]|$)/i.test(new URL(url).pathname)||/\.(svg|mp4|m3u8|webm)(\?|$)|\b(?:spacer|placeholder|sprite|play-button|transparent|blank|loading)\b/i.test(url))continue;
      if(url.startsWith('https://')){
        const parsed=new URL(url),host=parsed.hostname;
        if(host==='cdn.shopify.com'||host.endsWith('.shopifycdn.net')||parsed.pathname.startsWith('/cdn/shop/')){
          const original=new URL(url);
          for(const key of ['width','height','crop'])original.searchParams.delete(key);
          original.pathname=original.pathname.replace(/_\d+x\d*(?=\.[a-z]+$)/i,'');
          options.push({url:original.href,score:11500});
        }
        if(host.endsWith('.flixcart.com')){
          options.push({url:url.replace(/\/image\/\d+\/\d+\//,'/image/2000/2000/'),score:9900});
        }
        if(host.endsWith('.myntassets.com')){
          options.push({url:url.replace(/\/upload\/[^/]*(?:w_|h_|q_|f_)[^/]*\//,'/upload/'),score:9900});
        }
        if(/(^|\.)media-amazon\.com$|(^|\.)ssl-images-amazon\.com$/.test(host)&&url.includes('._')){
          options.push({url:url.replace(/\._[^/]+_\.(jpg|png|webp)/i,'.$1'),score:8800});
        }
        if(host.endsWith('.etsystatic.com'))options.push({url:url.replace(/il_\d+x\d*\./,'il_fullxfull.'),score:8700});
        options.push({url,score});
      }
    }
    if(!options.length)return;
    const ids=new Set(options.map(o=>identity(o.url)));
    const matches=groups.filter(g=>g.some(o=>ids.has(identity(o.url))));
    let item=matches.shift();
    for(const prior of matches){
      groups.splice(groups.indexOf(prior),1);
      options.push(...prior);
    }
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
  const title=document.querySelector(amazon?'#productTitle':myntra?'.pdp-name':etsy?'h1[data-buy-box-listing-title]':'h1')?.innerText.trim()||document.querySelector('h1')?.innerText.trim();
  const current=schema.find(p=>path(absolute(p.url||p['@id']))===path(canonical))||
    schema.find(p=>p.name&&p.name===title)||(schema.length===1?schema[0]:null);
  for(const img of [current?.image].flat())group([[img?.contentUrl||img?.url||img,4500]]);
  for(const tag of document.querySelectorAll('meta[property="og:image"]'))group([[tag.content,1400]]);
  // Only parse the product's media array. Never execute embedded scripts.
  if(myntra){
    for(const script of document.scripts){
      const raw=script.textContent;
      if(raw.length>5000000||!raw.includes('pdpData'))continue;
      try{
        const data=JSON.parse(raw.trim().replace(/^window\.__myx\s*=\s*/,'').replace(/;$/,''));
        const pdp=data.pdpData||data.props?.pageProps?.pdpData;
        const album=pdp?.media?.albums?.[0]?.images;
        if(Array.isArray(album))for(const image of album){
          if(typeof image.src==='string')group([[image.src.replace(/\(\$(?:height|width)\)/g,'2000'),10000]]);
        }
      }catch{}
    }
  }
  if(shopify){
    for(const script of document.querySelectorAll('script[type="application/json"][data-product-json],script[id^="ProductJson-"]')){
      if(script.textContent.length>2000000)continue;
      try{
        const data=JSON.parse(script.textContent);
        if(Array.isArray(data.images))for(const image of data.images)group([[image?.src||image,9000]]);
      }catch{}
    }
  }
  const roots=[...all('[class*="gallery" i],[class*="carousel" i],[id*="gallery" i],[class*="slider" i]')].filter(x=>!x.closest(excluded)&&x.querySelector('img'));
  const primary=roots.find(x=>x.querySelector(gallery)||[...x.querySelectorAll('img')].some(i=>refs.has(i.currentSrc||i.src)))||roots.find(x=>/gallery/i.test(x.className+' '+x.id))||(groups.length?null:roots[0]);
  // A thumbnail strip may be the only place exposing the other angles.
  for(const img of photos){
    if(img.closest(excluded)||/video|play icon|360°/i.test(img.alt))continue;
    if(!refs.has(img.currentSrc||img.src)&&!img.closest(gallery)&&!(/(^|\.)flipkart\.com$/.test(location.hostname)&&img.src.includes('flixcart.com/image/')&&img.closest('main, [class*="gallery" i], [class*="slider" i]'))&&!primary?.contains(img)&&!img.matches('[itemprop="image"],[data-old-hires],[data-zoom-image]'))continue;

    const entries=[];
    if(etsy)entries.push([img.dataset.srcZoomImage,12500],[img.dataset.fullImage,12000]);
    if(amazon)entries.push([img.dataset.oldHires,12500]);
    for(const attr of ['data-old-hires','data-zoom-image','data-zoom-src','data-large-image','data-full','data-original','data-src','data-lazy-src']){
      entries.push([img.getAttribute(attr),attr.includes('src')?2000:10000]);
    }
    for(const link of [img.closest('[data-zoom-src]'),img.closest('[data-full-image]')]){
      if(link)entries.push([link.dataset.zoomSrc||link.dataset.fullImage,9500]);
    }
    for(const key of ['data-image','data-full-image','data-src-zoom-image','data-image-zoom','data-large','data-zoom'])entries.push([img.getAttribute(key),7800]);
    try{
      const zoom=JSON.parse(img.dataset.lgimg);
      entries.push([zoom.url,580]);
      for(const pair of (zoom.srcset||'').split(',')){
        const [url,w]=pair.trim().split(/\s+/);
        entries.push([url,parseInt(w)||1]);
      }
    }catch{}
    const href=img.closest('a')?.href;
    if(/\.(jpe?g|png|webp|avif)(\?|$)/i.test(href))entries.push([href,9000]);
    for(const el of [img,...(img.closest('picture')?.querySelectorAll('source')||[])]){
      for(const src of [el.srcset,el.getAttribute('data-srcset')]){
        for(const part of (src||'').split(/,\s+|,(?=https?:|\/)/)){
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
    if(url){group([[url,1500]])}
  }
  // Amazon embeds the chosen color's image array directly in page text.
  if(amazon){
    for(const el of document.scripts){
      const text=el.textContent;
      if(text.length>2500000||!text.includes('colorImages'))continue;
      const encoded=text.match(/["']colorImages["']\s*:\s*\{\s*["']initial["']\s*:\s*(\[[\s\S]*?\])\s*[,}]/);
      if(encoded)try{
        for(const angle of JSON.parse(encoded[1]))group([[angle.hiRes,12000],[angle.large,3000],[angle.thumb,100]]);
      }catch{}
    }
  }

  if(broad){
    for(const img of photos){
      if(img.closest(excluded))continue;
      const rect=img.getBoundingClientRect();
      if(Math.max(rect.width,img.naturalWidth)<120&&!img.dataset.src&&!img.srcset)continue;
      const variants=[[img.dataset.src,1000],[img.currentSrc,img.naturalWidth],[img.src,1]];
      for(const item of img.srcset.split(/,\s+|,(?=https?:|\/)/)){
        const [url,width]=item.trim().split(/\s+/);
        variants.push([url,parseInt(width)||1]);
      }
      group(variants);
    }
    for(const el of all('[style*="background"]')){
      if(el.closest(excluded)||el.getBoundingClientRect().width<120)continue;
      const src=getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)/)?.[1];
      if(src)group([[src,1]]);
    }
  }
  // Generic stores without schema or gallery classes. Limit guesses to large
  // images near the product title, leaving recommendation sections out.
  if(!groups.length){
    const top=document.querySelector('h1')?.getBoundingClientRect().top||0;
    for(const img of photos){
      const box=img.getBoundingClientRect();
      if(img.closest(excluded)||box.width<200||box.height<180||Math.abs(box.top-top)>1000)continue;
      group([[img.currentSrc||img.src,1]]);
    }
  }
  return {
    title:(title||current?.name||document.title||'Product').slice(0,120),
    groups:groups.map(group=>group.slice(0,6).map(x=>x.url))
  };
}
