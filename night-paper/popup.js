const el=id=>document.getElementById(id);
let prefs,tab,key,timer;
function paint(){
  for(const [id,value] of Object.entries(prefs)){
    const input=el(id);
    if(input.type==='checkbox')input.checked=value;
    else input.value=value;
    if(input.type==='range')input.nextElementSibling.value=value+'%';
  }
  el('hours').hidden=prefs.mode!=='timer';
}
function status(){
  clearTimeout(timer);
  timer=setTimeout(async()=>{
    try{el('status').textContent=await chrome.tabs.sendMessage(tab.id,'night-paper-status')||'Refresh the page'}
    catch{el('status').textContent=key?'Refresh this page. Chrome restricts some sites.':'Open a regular website to preview.'}
  },120);
}
async function init(){
  [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const host=/^https?:/.test(tab?.url||'')?new URL(tab.url).hostname:'';
  key=host?'site:'+host:null;
  const data=await chrome.storage.local.get(key?['prefs',key]:['prefs']);
  prefs={...defaults,...data.prefs};
  el('host').textContent=host||'Page unavailable';
  el('site').disabled=!key;
  el('site').value=data[key]||'';
  el('site').onchange=async()=>{
    const value=el('site').value;
    if(value)await chrome.storage.local.set({[key]:value});
    else await chrome.storage.local.remove(key);
    status();
  };
  function save(){
    paint();
    chrome.storage.local.set({prefs}).then(status);
  }
  for(const id of Object.keys(defaults)){
    const input=el(id);
    input.oninput=()=>{
      if(!input.validity.valid)return;
      prefs[id]=input.type==='checkbox'?input.checked:input.type==='range'?input.valueAsNumber:input.value;
      save();
    };
  }
  el('reset').onclick=()=>{prefs={...defaults};save()};
  paint();status();
}
init();
