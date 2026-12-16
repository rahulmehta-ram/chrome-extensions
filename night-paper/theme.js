(()=>{
  const key='site:'+location.hostname;
  const system=matchMedia('(prefers-color-scheme: dark)');
  const sheet=new CSSStyleSheet();
  const colors={
    ink:['#10131a','#1d2430','#e6ecf6','#91caff'],
    coal:['#000000','#161616','#fafafa','#8fdfff'],
    tea:['#211913','#32261e','#ffecd2','#ffc081']
  };
  let p,override,state='Starting',last='';
  function dark(){
    for(const element of [document.body,document.documentElement]){
      if(!element)continue;
      const style=getComputedStyle(element);
      const rgb=style.backgroundColor.match(/[\d.]+/g)?.map(Number);
      if(!rgb||rgb.length===4&&rgb[3]<0.5)continue;
      return rgb[0]*.21+rgb[1]*.72+rgb[2]*.07<110;
    }
    return getComputedStyle(document.documentElement).colorScheme==='dark';
  }
  function refresh(force=false){
    if(!p||!document.documentElement)return;
    const on=override?override==='on':enabled(p,system.matches);
    const signature=JSON.stringify([on,p,override]);
    if(!force&&signature===last&&(!state.startsWith('Active')||document.adoptedStyleSheets.includes(sheet)))return;
    last=signature;
    if(document.adoptedStyleSheets.includes(sheet))
      document.adoptedStyleSheets=document.adoptedStyleSheets.filter(x=>x!==sheet);
    if(!on){state='Off on this page';return}
    if(!override&&p.skip&&dark()){state='Site already dark';return}
    const [bg,panel,text,link]=colors[p.palette]||colors.ink;
    const mix=(color,warm)=>'color-mix(in srgb, '+color+', '+warm+' '+p.warmth+'%)';
    const foreground=mix(text,'#ffc583');
    const background=mix(bg,'#281b14');
    const tone=p.brightness===100&&p.contrast===100?'':`filter:brightness(${p.brightness}%) contrast(${p.contrast}%) !important;`;
    sheet.replaceSync(`
      :root {color-scheme:dark !important; ${tone}}
      :root,body {background-color:${background} !important;color:${foreground} !important}
      :not(#night-paper-specificity):is(body,main,section,article,header,nav,footer,aside,div,span,p,h1,h2,h3,h4,h5,h6,ul,ol,li,table,td,th,form,label,small,strong,b,i,em,time,summary,details,blockquote,figure,figcaption,dl,dt,dd,legend,fieldset) {
        color:${foreground} !important; border-color:#687386 !important; text-shadow:none !important;
      }
      :not(#night-paper-specificity):is(main,article,section,nav,header,footer,aside,table,td,form,fieldset) {background-color:${background} !important}
      :not(#night-paper-specificity):is(div,span,p,h1,h2,h3,h4,h5,h6,li,ul,ol,figure,blockquote,details,summary,dl,dt,dd) {background-color:transparent !important}
      :not(#night-paper-specificity):is(input,textarea,button,select,option,dialog,[role=dialog],[role=menu],[role=listbox],[role=button],pre,code,th,mark,[popover]) {
        background-color:${panel} !important;color:${foreground} !important;border-color:#8492a6 !important;
      }
      :not(#night-paper-specificity):is(a:any-link,a:any-link *,button:hover) {color:${link} !important}
      ::placeholder {color:#b6b6bd !important;opacity:1}
      ::selection {background:#ffd60a !important;color:#000 !important}
      :focus-visible {outline:3px solid ${link} !important;outline-offset:2px}
    `);
    document.adoptedStyleSheets=[...document.adoptedStyleSheets,sheet];
    state='Active · '+({ink:'Midnight',coal:'Pure black',tea:'Warm paper'})[p.palette];
  }
  const sync=async()=>{
    const data=await chrome.storage.local.get(['prefs',key]);
    p={...defaults,...data.prefs};override=data[key];refresh(true);
  };
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&(changes.prefs||changes[key]))sync();
  });
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(msg==='night-paper-status')reply(state);
  });
  system.addEventListener('change',()=>refresh(true));
  setInterval(()=>refresh(),30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(true)});
  function observe(){
    const observer=new MutationObserver(()=>refresh(true));
    for(const el of [document.documentElement,document.body])
      if(el)observer.observe(el,{attributes:true,attributeFilter:['class','data-theme','data-color-mode']});
    refresh(true);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',observe,{once:true});
  else observe();
  sync();
})();
