import {collectFiles,buildZip} from './jobs.js';
const channel=new BroadcastChannel('media-crate-jobs');
let running=false,current='';
async function worker(type,data={}){
  const result=await chrome.runtime.sendMessage({target:'worker',type,...data});
  if(result.error)throw Error(result.error);
  return result.value;
}
function progress(value,title){
  current=title;
  channel.postMessage({status:title});
  worker('progress',{value,title}).catch(()=>{});
}
async function execute(job){
  let url;
  try{
    progress('…','Preparing '+job.prefix);
    const {files,failed}=job.files?{files:job.files,failed:0}:await collectFiles(job.groups,(done,total)=>{
      progress(String(Math.round(100*done/total))+'%',job.prefix+' · '+done+' of '+total+' checked');
    });
    if(!files.length)throw Error('No images returned. Open the gallery and rescan.');
    progress('ZIP','Packing '+files.length+' files');
    url=URL.createObjectURL(await buildZip(files,job.prefix,job.convert));
    const id=await worker('save',{url,filename:job.prefix+'-photos.zip'});
    let state;
    do{
      await new Promise(resolve=>setTimeout(resolve,1000));
      state=await worker('check',{id});
    }while(state==='in_progress');
    if(state!=='complete')throw Error('Download interrupted. Check Chrome downloads.');
    progress(failed?'!':'OK',job.prefix+' · '+files.length+' saved'+(failed?' · '+failed+' unavailable':''));
  }catch(e){progress('!',e.message)}
  finally{
    if(url)URL.revokeObjectURL(url);
    running=false;
  }
}
channel.onmessage=({data})=>{
  if(data.query){channel.postMessage({status:current});return}
  if(!data.job)return;
  channel.postMessage({id:data.id,accepted:!running});
  if(running)return;
  running=true;
  execute(data.job);
};
