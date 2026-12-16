const defaults = {
  mode:'on', from:'19:00', until:'07:00', palette:'ink',
  brightness:100, contrast:100, warmth:0, skip:true
};
function enabled(p, system, now=new Date()){
  if(p.mode==='system') return system;
  if(p.mode!=='timer') return p.mode==='on';
  const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
  const start=minutes(p.from), end=minutes(p.until);
  const time=now.getHours()*60+now.getMinutes();
  return start===end || (start<end ? time>=start && time<end : time>=start || time<end);
}
