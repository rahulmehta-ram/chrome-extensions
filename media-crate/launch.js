async function openCrate(scan){
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(scan && !/^https?:/.test(tab?.url||'')){
      document.querySelector('#error').textContent='Open a shopping page first, or choose local files.';
      return;
    }
    // Keep the source visible until the new tab finishes reading it.
    await chrome.tabs.create({active:!scan,url:chrome.runtime.getURL('index.html'+(scan?'#'+tab.id:''))});
    window.close();
  }catch{
    document.querySelector('#error').textContent='Could not open Media Crate. Reload the extension and try again.';
  }
}
document.querySelector('#start').onclick=()=>openCrate(true);
document.querySelector('#local').onclick=()=>openCrate(false);
