// Chrome owns the final file transfer. Keep its blob alive until the
// download reaches a terminal state, even if the toolbar popup closes.
let creating;
async function ensureRunner(){
  if(!creating)creating=(async()=>{
    const contexts=await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT']});
    if(!contexts.length)await chrome.offscreen.createDocument({
      url:'runner.html',reasons:['BLOBS'],
      justification:'Build product ZIP files locally after the toolbar popup closes.'
    });
  })().finally(()=>{creating=null});
  await creating;
}
async function badge(text,title){
  await Promise.all([chrome.action.setBadgeText({text}),chrome.action.setTitle({title})]);
}
async function handle(m){
  if(m.type==='prepare'){
    await ensureRunner();
    return true;
  }
  if(m.type==='progress')await badge(m.value,m.title);
  if(m.type==='save'){
    if(!m.url.startsWith('blob:'+chrome.runtime.getURL('')))throw Error('Invalid ZIP address');
    return chrome.downloads.download({url:m.url,filename:m.filename,conflictAction:'uniquify'});
  }
  if(m.type==='check'){
    const [item]=await chrome.downloads.search({id:m.id});
    return item?.state||'interrupted';
  }
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||m.target!=='worker')return;
  if(m.type!=='prepare'&&sender.url!==chrome.runtime.getURL('runner.html'))return;
  handle(m).then(value=>reply({value}),error=>reply({error:error.message}));
  return true;
});
