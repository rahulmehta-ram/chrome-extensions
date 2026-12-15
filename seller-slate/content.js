// Read only the current product page, on request from the extension popup.
function readProduct() {
  if (!location.pathname.includes('/p/')) return null;
  const array = x => x == null ? [] : Array.isArray(x) ? x : [x];
  const nodes = [];
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      for (const node of array(JSON.parse(script.textContent))) {
        nodes.push(node,...array(node?.['@graph']));
      }
    } catch { /* Ignore unrelated malformed metadata. */ }
  }
  const item = nodes.find(n => array(n?.['@type']).includes('Product')) || {};
  const offer = array(item.offers)[0] || {};
  const meta = property => document.querySelector('meta[property="'+property+'"]')?.content;
  const text = selector => document.querySelector(selector)?.innerText?.trim();
  const title = item.name || meta('og:title') || text('h1') || document.title;
  const amount = offer.price ?? offer.lowPrice ?? meta('product:price:amount');
  const price = amount != null ? (offer.priceCurrency || 'INR')+' '+amount :
    text('[class*="ShippingInfo__PriceRow"],[class*="ProductPrice"]')?.match(/₹\s*[\d,.]+/)?.[0];
  const rating=item.aggregateRating || {};
  const reviews = array(item.review).filter(r=>r?.reviewBody||r?.reviewRating).map(r=>[
    r.datePublished || '', r.reviewRating?.ratingValue || '', r.author?.name || '', r.reviewBody || ''
  ]);
  if(!reviews.length){
    for(const el of document.querySelectorAll('[itemprop="review"],[class*="ReviewCard__Container"]')){
      const field=k=>el.querySelector('[itemprop="'+k+'"]')?.textContent?.trim()||'';
      const body=field('reviewBody')||el.innerText.trim();
      if(body)reviews.push([field('datePublished'),field('ratingValue'),field('author'),body]);
    }
  }
  const sources=[...array(item.image),meta('og:image'),...Array.from(
    document.querySelectorAll('[class*="Carousel"] img,[class*="ProductImage"] img'),
    img=>img.currentSrc||img.src)];
  const images=new Set();
  for (const image of sources) {
    const src=typeof image==='string'?image:image?.url;
    if(!src)continue;
    try {
      const url=new URL(src,location.href);
      if(url.protocol==='https:' && /(^|\.)(meesho\.com|meeshocdn\.com)$/i.test(url.hostname))images.add(url.href);
    }catch{}
  }
  const id=[...images].map(u=>u.match(/\/products\/(\d+)\//)?.[1]).find(Boolean);
  return {title,price,id,rating:rating.ratingValue,count:rating.reviewCount??rating.ratingCount,
    sku:item.sku,reviews,images:[...images]};
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message.type==='slate:read' && sender.id===chrome.runtime.id)reply(readProduct());
});
