'use strict';
const icons={
film:'<rect x="1" y="5" width="30" height="23" rx="5" fill="currentColor"/><path d="M13 11l9 5-9 6zM5 7h4v2H5zM14 7h4v2h-4zM23 7h4v2h-4zM5 24h4v2H5zM14 24h4v2h-4zM23 24h4v2h-4z" fill="ivory"/>',
play:'<path fill="currentColor" d="M8 4Q4 2 4 7V25Q4 30 8 28L27 18Q30 16 27 14Z"/>',
sound:'<path fill="currentColor" d="M3 11h5l6-6q3-2 3 1v20q0 3-3 1l-6-6H3q-2 0-2-2v-6q0-2 2-2"/><path d="M21 10Q27 16 21 22M25 5Q36 16 25 27" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
mic:'<rect x="10.5" y="1.5" width="11" height="19" rx="5.5" fill="currentColor"/><path d="M5.5 15Q5.5 25 16 25T26.5 15M16 25v5M11 30h10" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
home:'<path fill="currentColor" d="M2 16q-3-2 0-5L13 2q3-2 6 0l11 9q3 3 0 5h-2v10q0 4-4 4h-5v-9q0-3-3-3t-3 3v9H8q-4 0-4-4V16Z"/>',
down:'<path d="M6 11l10 10 10-10" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
back:'<path d="M20 6L10 16l10 10" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
go:'<path d="M5 16h20M17 6l10 10-10 10" stroke="currentColor" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
check:'<path d="M4 17l8 8L28 7" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
close:'<path d="M7 7l18 18M25 7L7 25" stroke="currentColor" stroke-width="5.5" fill="none" stroke-linecap="round"/>',
heart:'<path d="M16 29C9 24 1 18 1 10A8 8 0 0 1 16 7A8 8 0 0 1 31 10Q31 18 16 29" fill="#ff6159" stroke="#fff3ce" stroke-width="2"/><path d="M6 11q0-4 4-4" stroke="white" stroke-linecap="round" stroke-width="2" fill="none"/>',
star:'<path fill="#fffaa6" stroke="#fff" stroke-width="1.5" d="M16 0Q18 15 31 16Q18 17 16 32Q14 18 1 16Q14 14 16 0"/>'
}
const icon=(id,size=30)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 32 32">'+icons[id]+'</svg>'
const div=(c,style,body='')=>'<div class="'+c+'" style="'+style+'">'+body+'</div>'
const mid=(c,y,b='',css='')=>div('mid '+c,'top:'+y+'px;'+css,b)
const at=(c,x,y,b='',style='')=>div('a '+c,'top:'+y+'px;left:'+x+'px;'+style,b)
const pet=(name,w,x,y,style='')=>img(name,'a pet','width:'+w+'px;left:'+x+'px;top:'+y+'px;'+style)
const sh=(y,w=244,x=200)=>at('shade',x-w/2,y,'','width:'+w+'px')
const lettering=(t='恐龙英语岛',y=119)=>div(t==='恐龙英语岛'?'logo':'headline','top:'+y+'px',Array.from(t).map((z,i)=>{let n=i-(t.length-1)/2;return '<div class="char" style="--r:'+n*3+'deg;--u:'+n*n*2+'px"><b>'+z+'</b><span>'+z+'</span><i>'+z+'</i></div>'}).join(''))
const title=(text,y=119)=>text?lettering(text,y):div('logo','top:'+(y-14)+'px','<img src="title.webp" alt="恐龙英语岛" width="400" height="112">');
const food=n=>div('a food basket2','',
'<svg width="84" height="78" viewBox="0 0 100 98"><path d="M15 57C15 -11 84 -11 84 57" fill="none" stroke="#86420e" stroke-width="12"/><path d="M15 55C15 -13 84 -13 84 55" fill="none" stroke="#ffca69" stroke-width="7"/></svg>'+
img(snack(2),'','top:2px;left:35px;transform:rotate(20deg)')+img(snack(3),'','top:4px;left:12px;transform:rotate(-58deg)')+img(snack(0),'','top:12px;left:18px')+
'<svg style="position:absolute;left:0;top:0;width:84px;height:78px" viewBox="0 0 100 98"><defs><linearGradient id="gold"><stop stop-color="#bf5a0f"/><stop offset=".4" stop-color="#ffc45d"/><stop offset="1" stop-color="#b14b0d"/></linearGradient></defs><path fill="url(#gold)" stroke="#9f4a0d" stroke-width="3" d="M7 46Q50 59 93 46L82 82Q50 95 18 82Z"/><path d="M25 55L30 85M50 55V88M75 55L70 85M14 66Q50 78 86 66" fill="none" stroke="#924405" stroke-width="4" opacity=".55"/><path d="M6 47Q50 59 94 47" stroke="#884109" stroke-linecap="round" fill="none" stroke-width="14"/><path d="M6 45Q50 57 94 45" stroke="#ffb834" stroke-linecap="round" fill="none" stroke-width="10"/><path d="M6 43Q50 55 94 43" stroke="#ffdf86" stroke-linecap="round" fill="none" stroke-width="4"/></svg>'+div('count','',n))
const sparks=(dy=0)=>[[83,321,31],[58,431,19],[314,358,31],[324,491,19],[123,288,17],[282,572,20],[68,542,19],[307,301,11]].map(([x,y,n])=>at('shine',x,y+dy,icon('star',n))).join('')
const hand=(x,y)=>at('hand',x,y,'<svg width="78" height="87" viewBox="0 0 86 96"><defs><linearGradient id="hh" x2="0" y2="1"><stop offset="50%" stop-color="#fff"/><stop offset="1" stop-color="#ffd193"/></linearGradient></defs><g transform="rotate(-25 40 40)"><circle cx="32" cy="18" r="19" fill="#ffdd44" stroke="white" stroke-width="3"/><circle cx="32" cy="18" r="10" fill="#f57c1c"/><path d="M24 84V75C18 70 6 53 8 48C11 40 16 42 25 50V19C25 10 39 10 39 19V41C41 30 53 32 54 42C56 35 67 38 67 47C71 41 79 45 79 52Q79 67 69 78V85Q44 93 24 84Z" fill="url(#hh)" stroke="#8a481f" stroke-width="3" stroke-linejoin="round"/></g></svg>')
const aura=y=>mid('glow',y)+mid('rays',y)
const startEgg=(y)=>aura(y-89)+sh(y+217,285)+img(nest,'mid eggbig','top:'+y+'px')+sparks(y-330)+hand(246,y+106)
const hearts=at('',309,292,icon('heart',39),'transform:rotate(12deg)')+at('',280,253,icon('heart',24),'transform:rotate(-10deg)')
const track='M86 305 C170 277 300 313 300 391 S86 412 86 477 S300 496 300 563 S86 584 86 649 Q155 717 298 709'
const road='<svg class="a route" width="400" height="866">'+['#80450c5c','#e8a55b','#ffda85'].map((c,i)=>'<path d="'+track+'" stroke="'+c+'" fill="none" stroke-width="'+(32-i*3)+'" stroke-linecap="round" transform="translate(0 '+(4-i*2)+')"/>').join('')+'<path d="'+track+'" fill="none" stroke="#fffefa" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="10 14"/></svg>'
const wideRoad=road.replace('a route','a horizontal').replaceAll(track,'M-98 472 C-40 472 -35 532 20 532 S84 472 140 472 S204 532 260 532 S324 472 380 472 Q437 472 500 495');
const flag=at('',331,615,'<svg width="53" height="68"><path d="M6 68L7 5" stroke="#773912" stroke-width="5" stroke-linecap="round"/><path d="M8 8L54 18L8 33Z" fill="#fa6134" stroke="#fff4b0" stroke-width="2"/><circle cx="7" cy="5" r="5" fill="#ffc527"/></svg>')
const progress=(n,count)=>mid('progress',41,Array.from({length:count},(_,i)=>'<i class="'+(i===n?'now':i<n?'fill':'')+'"></i>').join(''))

