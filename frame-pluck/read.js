const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d'),
 result=document.querySelector('textarea'), copy=document.querySelector('button'),
 say=message=>document.querySelector('span').textContent=message,
 frame=new Image(), url=path=>chrome.runtime.getURL(path)
let start, worker, busy=false
async function capture(){
 try{
  frame.src=await chrome.tabs.captureVisibleTab(null,{format:'png'})
  await frame.decode()
  canvas.width=frame.width
  canvas.height=frame.height
  ctx.drawImage(frame,0,0)
  say('Drag over the text in the preview.')
 }catch{canvas.style.display='none';say('Open a regular web page and try again.')}
}
function point(e){
 const r=canvas.getBoundingClientRect()
 return [Math.max(0,Math.min(canvas.width,(e.clientX-r.left)*canvas.width/r.width)),
 Math.max(0,Math.min(canvas.height,(e.clientY-r.top)*canvas.height/r.height))]
}
function area(e){
 const [x,y]=point(e),[a,b]=start
 return [Math.min(a,x),Math.min(b,y),Math.abs(x-a),Math.abs(y-b)]
}
canvas.onpointerdown=e=>{
 if(busy||!frame.naturalWidth)return
 start=point(e)
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointercancel=()=>start=null
canvas.onpointermove=e=>{
 if(!start)return
 ctx.drawImage(frame,0,0)
 ctx.fillStyle='#FFD60A44'
 ctx.strokeStyle='#FFD60A'
 ctx.lineWidth=3
 ctx.fillRect(...area(e))
 ctx.strokeRect(...area(e))
}
canvas.onpointerup=async e=>{
 if(!start)return
 const [x,y,w,h]=area(e)
 start=null
 ctx.drawImage(frame,0,0)
 if(w<6||h<6)return say('Drag a larger box around the text.')
 busy=true
 result.value=''
 copy.disabled=result.disabled=true
 say('Reading text…')
 try{
  const crop=document.createElement('canvas'), scale=Math.min(2,3200/Math.max(w,h))
  crop.width=w*scale+24
  crop.height=h*scale+24
  const c=crop.getContext('2d')
  c.fillStyle='white'
  c.fillRect(0,0,crop.width,crop.height)
  c.drawImage(frame,x,y,w,h,12,12,w*scale,h*scale)
  worker ||= await Tesseract.createWorker('eng',1,{
   workerPath:url('worker.min.js'),workerBlobURL:false,
   corePath:url('tesseract-core-lstm.wasm.js'),langPath:url(''),cacheMethod:'none'})
  result.value=(await worker.recognize(crop)).data.text.trim()
  copy.disabled=!result.value
  say(result.value?'Check the text or drag again.':'No text found. Try a clearer frame.')
 }catch(err){console.error(err);say('Reading failed. Reopen Frame Pluck to retry.')}
 finally{busy=result.disabled=false}
}
result.oninput=()=>copy.disabled=!result.value
copy.onclick=async()=>{
 try{await navigator.clipboard.writeText(result.value);say('Copied!')}
 catch{result.select();say('Press Ctrl+C or Command+C.')}
}
capture()
