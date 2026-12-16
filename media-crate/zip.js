// ZIP32, stored entries. Names are generated from an UTF-8 prefix.
const table = Uint32Array.from({length:256}, (_, n) => {
  for(let bit=0; bit<8; bit++) n=(n>>>1)^((n&1)?0xedb88320:0);
  return n;
});
function record(length, fields){
  const view=new DataView(new ArrayBuffer(length));
  for(const [offset,size,value] of fields) view['setUint'+size](offset,value,true);
  return view.buffer;
}
export async function pack(files,prefix){
  const data=[], directory=[];
  let offset=0, size=0;
  for(const [index,file] of files.entries()){
    let crc=-1;
    for(const byte of new Uint8Array(await file.arrayBuffer())) crc=(crc>>>8)^table[(crc^byte)&255];
    const name=new TextEncoder().encode(prefix+'-'+String(index+1).padStart(3,'0')+'.'+file.name.split('.').pop().toLowerCase());
    const common=[[4,16,20],[6,16,2048],[12,16,33],[14,32,~crc],[18,32,file.size],[22,32,file.size],[26,16,name.length]];
    data.push(record(30,[[0,32,0x04034b50],...common]),name,file);
    directory.push(record(46,[[0,32,0x02014b50],[4,16,20],...common.map(([p,s,v])=>[p+2,s,v]),[42,32,offset]]),name);
    offset+=30+name.length+file.size;
    size+=46+name.length;
  }
  const end=record(22,[[0,32,0x06054b50],[8,16,files.length],[10,16,files.length],[12,32,size],[16,32,offset]]);
  return new Blob([...data,...directory,end],{type:'application/zip'});
}
