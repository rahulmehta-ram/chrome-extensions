const byId = id => document.getElementById(id);
function show(view) {
  for (const button of document.querySelectorAll('nav button')) {
    const selected = button.dataset.view === view;
    button.setAttribute('aria-pressed', String(selected));
    byId(button.dataset.view).hidden = !selected;
  }
  sessionStorage.setItem('view',view);
  if(view==='radar') readPage();
}
for (const button of document.querySelectorAll('nav button')) button.onclick=()=>show(button.dataset.view);

byId('lookup').onsubmit = event => {
  event.preventDefault();
  const term=byId('catalog').value.trim();
  if(!term)return;
  const id=term.match(/^(?:s-)?(\d+)$/i);
  chrome.tabs.create({url:'https://www.meesho.com/search?q='+encodeURIComponent(id?'s-'+id[1]:term)});
};
byId('photo').onchange=async function(){
  const file=this.files[0];
  if (!file) return;
  const status=byId('photoStatus');
  status.textContent='Uploading to Meesho…';
  this.disabled=true;
  try {
    const body=new FormData();
    body.append('image',file,file.name);
    body.append('type','visual_search');
    const response=await fetch('https://www.meesho.com/api/v1/image/upload',{method:'POST',body,credentials:'include',headers:{accept:'application/json, text/plain, */*'}});
    if(!response.ok) throw Error();
    const path=(await response.json()).images?.[0]?.relative_url;
    if(!path) throw Error();
    await chrome.tabs.create({url:'https://www.meesho.com/search?searchType=visual_search&searchIdentifier=visual_search&imageUrl='+encodeURIComponent(path)});
    status.textContent='Results opened.';
  } catch {status.textContent='Upload failed. Try searching by product name instead.'}
  finally {this.value='';this.disabled=false;}
};
const keys=['DELIVERED','CANCELLED','RTO_COMPLETE','LOST','RTO_LOCKED'];
const labels=['Delivered','Cancelled','Returned','Lost','Locked','Total'];
let chart, revision=0;
const statusNode=byId('status');
function reset(){
  revision++;
  chart?.destroy();
  chart=null;
  byId('results').hidden=true;byId('summary').hidden=true;byId('summary').open=false;byId('extra').replaceChildren();
}
function render({counts,other}){
  const total=counts.reduce((sum,n)=>sum+n,0);
  const values=[...counts,total];
  statusNode.textContent=(other ? other+(other===1?' unrecognized row excluded. ':' unrecognized rows excluded. ') : '')+'Only summary counts are saved locally.';
  byId('results').hidden=false;
  byId('total').textContent=total.toLocaleString()+(total===1?' matched order':' matched orders');
  const canvas=byId('ordersChart');
  canvas.setAttribute('aria-label',labels.map((l,i)=>l+' '+values[i]).join(', '));
  chart=new Chart(canvas,{type:'bar',data:{labels,datasets:[{label:'Orders',data:values,backgroundColor:labels.map((_,i)=>i===5?'#ff6b9d':'#ffd60a'),borderColor:'#000',borderWidth:2,borderSkipped:false}]},
    options:{responsive:false,animation:false,indexAxis:'y',layout:{padding:{right:58}},plugins:{legend:{display:false}},scales:{x:{display:false,beginAtZero:true},y:{grid:{display:false},ticks:{color:'#000',font:{weight:700}}}}},
    plugins:[{id:'totals',afterDatasetsDraw(c){const ctx=c.ctx;ctx.save();ctx.fillStyle='black';ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='bold 12px system-ui';c.getDatasetMeta(0).data.forEach((bar,i)=>ctx.fillText(String(values[i]),bar.x+6,bar.y));ctx.restore()}}]});
}
byId('fileInput').onchange=function(){
  const file=this.files[0];if(!file)return;
  this.value='';reset();
  const current=revision;
  chrome.storage.local.remove('orderSummary');
  statusNode.textContent='Reading CSV…';
  const counts=keys.map(()=>0);
  const suppliers=new Map(), monthly=new Map();
  let rows=0,amount=0,amountRows=0;
  const first=(row,keys)=>keys.map(k=>row[k]?.trim()).find(Boolean);
  function collect(row){
    rows++;
    const supplier=first(row,['supplier name','supplier','seller','merchant']);
    if(supplier)suppliers.set(supplier,1+(suppliers.get(supplier)||0));
    const price=first(row,['order value','order_value','amount','price','total','product mrp']);
    if(!price)return;
    const n=Number(price.replace(/[₹,\s]/g,''));
    if(!Number.isFinite(n))return;
    amountRows++;amount+=n;
    const date=first(row,['order date','date','created at','created_at'])||'';
    const iso=date.match(/^(\d{4})[-/](\d{1,2})[-/]\d{1,2}/);
    const indian=date.match(/^\d{1,2}[-/](\d{1,2})[-/](\d{4})/);
    if(!iso&&!indian)return;
    const month=iso?iso[2]:indian[1];
    if(+month<1||+month>12)return;
    const key=(iso?iso[1]:indian[2])+'-'+month.padStart(2,'0');
    monthly.set(key,n+(monthly.get(key)||0));
  }
  let other=0,found=false;
  Papa.parse(file,{header:true,skipEmptyLines:'greedy',transformHeader:h=>h.trim().toLowerCase(),
    step({data},parser){
      if(current!==revision){parser.abort();return;}
      collect(data);
      const value=data['reason for credit entry']??data['order status']??data.status??data.order_status;
      if(value==null){other++;return;}
      found=true;
      const code=value.trim().toUpperCase().replace(/ +/g,'_');
      const index=keys.indexOf(code==='RETURNED'?'RTO_COMPLETE':code==='LOCKED'?'RTO_LOCKED':code);
      if(index===-1)other++;else counts[index]++;
    },
    complete(){
      if(current!==revision)return;
      if(!found){statusNode.textContent='No data found. Check the Reason for Credit Entry column.';return;}
      render({counts,other});
      if(amountRows||suppliers.size){
        byId('summary').hidden=false;
        const money=n=>n.toLocaleString('en-IN',{style:'currency',currency:'INR'});
        const line=(a,b)=>{const div=document.createElement('div');const label=document.createElement('span');label.textContent=a;const strong=document.createElement('strong');strong.textContent=b;div.append(label,strong);byId('extra').append(div)};
        line('All report rows',rows);
        if(amountRows)line('Value across '+amountRows+' rows',money(amount));
        if(monthly.size)line('Monthly value','INR');
        for(const [date,value] of [...monthly].sort())line(date,money(value));
        if(suppliers.size)line('Top suppliers','Rows');
        for(const [name,count] of [...suppliers].sort((a,b)=>b[1]-a[1]).slice(0,8))line(name,count);
      }
      chrome.storage.local.set({orderSummary:{counts,other}});
    },
    error(){if(current===revision)statusNode.textContent='Cannot read that file. Choose a CSV.';}
  });
};
byId('clear').onclick=()=>{reset();chrome.storage.local.remove('orderSummary');statusNode.textContent='Summary cleared.'};
chrome.storage.local.get('orderSummary').then(({orderSummary})=>{if(!revision&&orderSummary)render(orderSummary)});
let current;
async function readPage(){
  byId('product').hidden=true;
  byId('browse').hidden=false;
  byId('feedback').textContent='';
  byId('hint').textContent='Open a product on Meesho, then click Research to read its public details.';
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(!/^https:\/\/(www\.)?meesho\.com\//.test(tab?.url||''))return;
    current=await chrome.tabs.sendMessage(tab.id,{type:'slate:read'});
    if(!current)return;
    const {title,price,rating,count,id,sku,images,reviews}=current;
    byId('browse').hidden=true;
    byId('product').hidden=false;
    byId('hint').textContent=title;
    const facts=byId('facts');
    facts.replaceChildren();
    for(const [field,value] of Object.entries({'Price':price,'Rating':rating,'Review count':count,'Product ID':id,'SKU':sku})){
      if(value==null||value==='')continue;
      const key=document.createElement('dt'),val=document.createElement('dd');
      key.textContent=field;val.textContent=value;facts.append(key,val);
    }
    byId('reviews').disabled=!reviews.length;
    byId('images').disabled=!images.length;
    byId('feedback').textContent=reviews.length+' reviews and '+images.length+' images found on this page.';
  }catch{byId('hint').textContent='Refresh the Meesho product tab once, then reopen Research.'}
}
byId('refresh').onclick=readPage;
byId('reviews').onclick=async()=>{
  const csv=Papa.unparse([['Review Date','Review Rating','Review Author','Review Comment'],...current.reviews],{escapeFormulae:true});
  try{
    await chrome.downloads.download({url:'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+csv),filename:'meesho-reviews.csv'});
    byId('feedback').textContent='Review download started.';
  }catch{byId('feedback').textContent='Download failed. Check Chrome downloads.'}
};
byId('images').onclick=async()=>{
  const results=await Promise.allSettled(current.images.map(url=>chrome.downloads.download({url,conflictAction:'uniquify'})));
  byId('feedback').textContent=results.filter(r=>r.status==='fulfilled').length+' image downloads started.';
};
show(sessionStorage.getItem('view') || 'find');
