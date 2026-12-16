import {allowed,photo} from './direct.js';
import {pack} from './zip.js';
import {jpeg} from './archive.js';
const limit=256*1024*1024;
export async function collectFiles(groups,notify){
  const unseen=new Set(),found=[];
  let remaining=limit,next=0,done=0,failed=0;

  async function worker(){
    while(next<groups.length){
      const index=next++;
      let file;
      for(const url of groups[index]){
        if(!allowed(url))continue;
        try{file=await photo(url,Math.min(remaining,32*1024*1024));break}
        catch{/* Retry another size. */}
      }
      if(file){
        const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())).join('.');
        if(!unseen.has(digest)&&file.size<=remaining){
          unseen.add(digest);remaining-=file.size;found[index]=file;
        }else if(!unseen.has(digest))failed++;
      }else failed++;
      notify(++done,groups.length);
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  return {files:found.filter(Boolean),failed};
}
export async function buildZip(files,prefix,convert){
  const output=[];
  let total=0;
  for(const file of files){
    const media=convert&&file.type.startsWith('image/')?await jpeg(file):file;
    total+=media.size;
    if(total>limit||output.length>=500)throw Error('Select up to 500 files totaling 256 MB.');
    output.push(media);
  }
  return pack(output,prefix);
}
