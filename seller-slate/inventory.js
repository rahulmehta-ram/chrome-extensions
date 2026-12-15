(() => {
  const selector='.find-on-meesho-btn-container';
  function update(){
    const inventory=/^\/panel\/v3\/new\/services\/[^/]+\/inventory/.test(location.pathname);
    const existing=new Set(document.querySelectorAll(selector));
    const labels=inventory?[...document.querySelectorAll('p')].filter(p=>!p.closest('table')&&/^Catalog ID\s*:/i.test(p.textContent.trim())):[];
    for (const label of labels){
      const raw=label.textContent.split(':').slice(1).join(':').trim()||label.nextElementSibling?.textContent.trim()||'';
      const id=raw.match(/^(?:s-)?(\d+)$/i)?.[1];
      if(!id) continue;
      const row=label.parentElement;
      const category=[...row.parentElement.querySelectorAll('p')].find(p=>!p.closest('table')&&/^Category\s*:/i.test(p.textContent.trim()));
      const anchor=labels.length===1&&category?category.parentElement:row;
      let box=anchor.nextElementSibling;
      if(!box?.matches(selector)){
        box=document.createElement('div');
        box.className=selector.slice(1);
        const a=document.createElement('a');
        a.className='find-on-meesho-btn';
        a.textContent='Find on Meesho';
        a.target='_blank';a.rel='noopener noreferrer';
        box.append(a);
        anchor.after(box);
      }
      existing.delete(box);
      box.firstElementChild.href='https://www.meesho.com/search?q=s-'+id;
    }
    existing.forEach(el=>el.remove());
  }
  let pending=false;
  const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;update()})}};
  new MutationObserver(schedule).observe(document.documentElement,{childList:true,characterData:true,subtree:true});
  chrome.runtime.onMessage.addListener(msg=>{if(msg.type==='SPA_URL')schedule()});
  update();
})();
