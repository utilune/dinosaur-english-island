'use strict';
const dinos=[["霸王龙","Tyrannosaurus rex"],["三角龙","Triceratops"],["剑龙","Stegosaurus"],["腕龙","Brachiosaurus"],["迅猛龙","Velociraptor"],["甲龙","Ankylosaurus"],["副栉龙","Parasaurolophus"],["双冠龙","Dilophosaurus"],["棘龙","Spinosaurus"],["梁龙","Diplodocus"],["异特龙","Allosaurus"],["厚头龙","Pachycephalosaurus"],["牛龙","Carnotaurus"],["戟龙","Styracosaurus"],["禽龙","Iguanodon"],["窃蛋龙","Oviraptor"],["埃德蒙顿龙","Edmontosaurus"],["雷龙","Brontosaurus"],["钉状龙","Kentrosaurus"],["角鼻龙","Ceratosaurus"],["慈母龙","Maiasaura"],["始祖鸟","Archaeopteryx"],["镰刀龙","Therizinosaurus"],["地震龙","Diplodocus hallorum"],["鹦鹉嘴龙","Psittacosaurus"],["冠龙","Guanlong"],["美颌龙","Compsognathus"],["包头龙","Euoplocephalus"],["阿马加龙","Amargasaurus"],["南方巨兽龙","Giganotosaurus"]];
const puzzleIcon='<path stroke="#a65a0b" stroke-width="1.2" fill="#ffb325" d="M3 9q-1-3 2-3h4a3 3 0 1 1 5 0h4v5a3 3 0 1 1 0 4v5q0 2-2 2h-4a3 3 0 1 0-5 0H3v-6a3 3 0 1 0 0-5Z"/><path stroke="#fff7ac" d="M6 8h4" stroke-width="1.7"/>';
const ids=[0,1,2,3,4],collected=n=>has('watched',n)||has('passed',n),pieces=c=>ids.filter(i=>collected(c*5+i));
const boxes=['-6 -6 366 266','294 -6 312 266','-6 194 212 212','144 194 312 212','394 194 212 212'];
// Adjacent cells trace the same cubic edges in opposite directions.
function edge(x,y,X,Y,s){
 const u=Math.sign(X-x),v=Math.sign(Y-y);
 const p=(a,b=0)=>[(x+X)/2+a*u-b*v*s,(y+Y)/2+a*v+b*u*s].join(' ');
 return ' L'+p(-34)+' C'+p(-6)+' '+p(-30,15)+' '+p(-30,25)+' C'+p(-30,62)+' '+p(30,62)+' '+p(30,25)+' C'+p(30,15)+' '+p(6)+' '+p(34)+' L'+X+' '+Y;
}
const cuts=['M0 0 H300'+edge(300,0,300,200,-1)+'H200'+edge(200,200,0,200,-1)+'Z',
'M300 0 H600 V200'+edge(600,200,400,200,-1)+'H300'+edge(300,200,300,0,1)+'Z',
'M0 200'+edge(0,200,200,200,1)+edge(200,200,200,400,1)+'H0Z',
'M200 200H400'+edge(400,200,400,400,-1)+'H200'+edge(200,400,200,200,-1)+'Z',
'M400 200'+edge(400,200,600,200,1)+'V400H400'+edge(400,400,400,200,1)+'Z'];
const centers=[[140,94],[465,94],[86,322],[300,305],[514,322]];
let clipSerial=0;
function picture(c,i){
 const id='cut'+(++clipSerial);
 return '<defs><clipPath id="'+id+'"><path d="'+cuts[i]+'"/></clipPath></defs><image width="600" height="400" href="d'+c+'.webp" clip-path="url(#'+id+')" />';
}
function fragment(c,i){
 return '<svg class="fragment" viewBox="'+boxes[i]+'" aria-hidden="true">'+picture(c,i)+'<path d="'+cuts[i]+'" stroke="white" stroke-width="6" fill="none"/></svg>'
}
function mapPrize(c){
 let n=pieces(c).length;
 return btn('puzzle:'+c,icon('album')+dinos[c][0]+'拼图 <strong>'+(has('built',c)?'已完成':n===5?'去拼图':n+' / 5')+'</strong>','tracking')
}
function gift(n,fresh){
 let c=Math.floor(n/5),k=pieces(c).length;
 return btn('puzzle:'+c+':quiz',fragment(c,n%5)+'<span>'+(fresh?'新拼图！':'已收集 · ')+dinos[c][0]+'　'+k+'/5</span><b>'+(k===5?'去拼图':'看看')+icon('next')+'</b>','gift')
}
function finishActions(c,final,go){
 const ready=pieces(c).length===5&&!has('built',c);
 const forward=btn(final?'passport':'go:'+go,final?'看看我的勋章':'前往第 '+(go+1)+' 关',ready?'soft':'cta');
 const home=btn('close','返回地图','soft');
 return ready?btn('puzzle:'+c,icon('album')+'去拼'+dinos[c][0]+'！','cta')+'<div class="row">'+forward+home+'</div>':forward+home
}
function finishPrize(c){
 let n=pieces(c).length;
 return btn('puzzle:'+c,board(c,pieces(c),false)+'<span>'+dinos[c][0]+' · '+(has('built',c)?'查看收藏':n===5?'集齐啦，去拼图！':'拼图 '+n+'/5')+icon('next')+'</span>','mini')
}
function album(){
 show('album','我的恐龙图鉴','<div class="stack"><p>已拼好 '+state.built.length+' / 30 只恐龙　·　每看一集收集一块</p><div class="shelf">'+dinos.map(([name],c)=>{
 const k=pieces(c).length,done=has('built',c);
 return btn('puzzle:'+c+':album','<div><img loading="lazy" src="d'+c+'.webp" alt=""><small>'+(c+1)+'</small></div><b>'+name+'</b><span>'+(done?'已拼好':k===5?'去拼图':k+' / 5 块')+'</span>','card '+(done?'built':k===5?'ready':k?'partial':'empty'))
 }).join('')+'</div></div>')
}
function board(c,fit,interactive){
 return '<svg class="board" viewBox="0 0 600 400" aria-label="'+dinos[c][0]+'拼图"><image width="600" height="400" href="d'+c+'.webp" opacity=".18"/>'+ids.map(i=>{
 let ok=fit.includes(i),available=pieces(c).includes(i),[x,y]=centers[i];
 return (ok?picture(c,i):'')+'<path class="target '+(ok?'fit':'')+'" d="'+cuts[i]+'" data-slot="'+i+'" '+(interactive&&!ok&&available?'tabindex="0" role="button" aria-label="第 '+(i+1)+' 块的位置"':'')+'/>'+(!ok&&interactive?'<g transform="translate('+x+' '+y+')" pointer-events="none"><circle r="24" fill="'+(available?'#25735d':'#819783')+'" stroke="white" stroke-width="3"/><text fill="white" text-anchor="middle" y="11" font-size="32" font-weight="900">'+(i+1)+'</text></g>':'')
 }).join('')+'</svg>'
}
let puzzleOrigin='';
function puzzle(c,from){
 dialog.querySelectorAll(".floating").forEach(el=>el.remove());
 if(from!=='replay')puzzleOrigin=from||'map';
 const got=pieces(c),done=has('built',c),name=dinos[c][0],order=shuffled(ids);
 let fit=done?[]:[...(state.fitted[c]||[])],selected=-1;
 const back=puzzleOrigin==='quiz'?'resume':puzzleOrigin==='album'?'album':'close';
 const next=()=>{const missing=ids.find(i=>!got.includes(i)),n=missing===undefined?frontier():5*c+missing;
 if(back==='resume')return btn(back,'回去跟读','cta');
 return state.passed.length===total?btn('album','我的恐龙图鉴','cta'):btn('go:'+(unlocked(n)?n:frontier()),'继续第 '+((unlocked(n)?n:frontier())+1)+' 关','cta')};
 function complete(cheer){
  dialog.querySelectorAll('.floating').forEach(el=>el.remove());show('complete',cheer?'拼好啦！':'我的恐龙收藏','<div class="stack celebrate full"><img alt="'+name+'" src="d'+c+'.webp"><h3>'+name+'</h3>'+btn('saurus:'+c,dinos[c][1]+icon('sound'),'speakName')+'<div class="row">'+btn('rebuild:'+c,'再拼一次')+btn('album','恐龙图鉴')+'</div>'+next()+'</div>',back);
  if(cheer)rainStars();
 }
 if(done&&from!=='replay'){complete(false);return}
 show('puzzle',name+'拼图','<div id="gameboard"></div>',back);
 const root=$('#gameboard');
 function draw(){
  let waiting=fit.length===got.length;
  root.innerHTML='<div class="spread"><span>已收集 '+got.length+'/5 块</span><span>已拼好 '+fit.length+'/5 块</span></div><div class="frame">'+board(c,fit,true)+'</div><div id="tip" role="status">'+(waiting?got.length?'拼得真棒！看下一集再来吧':'看完一集，就能拿到一块拼图':'把下方的拼图拖上去，或先点拼图再点位置')+'</div><div class="tray">'+order.map(i=>{
   let ready=got.includes(i),set=fit.includes(i);
   return '<button data-part="'+i+'" aria-label="第 '+(i+1)+' 块'+(set?'已放好':!ready?'未收集':'')+'" aria-pressed="false" '+(!ready||set?'disabled':'')+'>'+(set?icon('tick'):ready?fragment(c,i):icon('lock'))+'<b>'+(i+1)+'</b></button>'
  }).join('')+'</div>'+(got.length<5||back==='resume'?next():'');
  root.querySelectorAll('[data-part]:enabled').forEach(b=>{
   let i=+b.dataset.part;
   b.onclick=()=>choose(i);
   b.onpointerdown=e=>drag(e,i,b)
  });
  root.querySelectorAll('.target').forEach(t=>{
   t.onclick=()=>put(+t.dataset.slot);
   t.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();put(+t.dataset.slot)}}
  })
 }
 function tip(t){$('#tip').textContent=t}
 function choose(i){
  if(fit.includes(i)||!got.includes(i))return;
  selected=i;
  root.querySelectorAll('[data-part]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.part===i)));
  tip('点一点图上的数字 '+(i+1)+'，把它放进去吧！');
 }
 function put(i){
  if(selected<0){if(!got.includes(i))tip('看完第 '+(c*5+i+1)+' 关动画就能拿到这一块');else if(!fit.includes(i))choose(i);return}
  if(selected!==i){tip('换个位置试试，找一找数字 '+(selected+1));root.querySelector('[data-slot="'+selected+'"]').classList.add('hint');return}
  fit.push(i);selected=-1;
  if(!done){state.fitted[c]=fit;if(fit.length===5)add('built',c);save();paint()}
  if(fit.length===5){complete(true);return}
  draw();if(fit.length<got.length)tip('放对啦！再找一块吧')
 }
 function drag(e,i,b){
  if(!e.isPrimary||e.button!==0)return;
  choose(i);b.setPointerCapture(e.pointerId);let copy;
  function clear(){
    copy?.remove();b.onlostpointercapture=b.onpointercancel=b.onpointermove=b.onpointerup=null;
    root.querySelector('.hovering')?.classList.remove('hovering')
  }
  const slot=ev=>document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-slot]');
  b.onpointermove=ev=>{
   if(!copy&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return;
   if(!copy){copy=b.querySelector('svg').cloneNode(true);copy.classList.add('floating');dialog.append(copy)}
   const r=dialog.getBoundingClientRect();
   copy.style.left=ev.clientX-r.left+'px';copy.style.top=ev.clientY-r.top+'px';
   root.querySelector('.hovering')?.classList.remove('hovering');slot(ev)?.classList.add('hovering')
  };
  b.onpointerup=ev=>{let t=slot(ev);clear();if(t&&copy)put(+t.dataset.slot)};
  b.onlostpointercapture=b.onpointercancel=clear
 }
 draw()
}
