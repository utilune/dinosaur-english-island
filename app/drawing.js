'use strict';
const icons={
gear:'<g fill="currentColor">'+Array.from({length:8},(_,i)=>'<rect x="13" y="1" width="6" height="8" rx="1.6" transform="rotate('+45*i+' 16 16)"/>').join('')+'<circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="6"/></g>',
map:`<g stroke-linejoin="round" stroke-linecap="round">
  <path d="M4 10l8-3 8 3 8-3 3 19-10 3-10-3-10 3z" fill="#ffdc73" stroke="#9c5d22" stroke-width="1.4"/>
  <path d="M5 11l7-2-1 15-8 2zm15 1 7-3 2 15-8 3z" fill="#80c951"/>
  <path d="M12 9l8 3 1 15-10-3z" fill="#fff0a3"/>
  <path d="M4 18q6-4 11 1t13-4" fill="none" stroke="#50c6ee" stroke-width="3"/>
  <path d="M7 23c3-10 8 5 15-5" fill="none" stroke="#784523" stroke-dasharray="1 3" stroke-width="1.8"/>
  <path d="M22 18c-1-2-7-6-7-10a7 7 0 1 1 14 0c0 4-6 9-7 10z" fill="#ff553d" stroke="#ac3525" stroke-width="1.1"/>
  <circle cx="22" cy="8" r="3" fill="#fffce1"/>
</g>`,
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
const title=(t,y=119)=>div('headline','top:'+y+'px',Array.from(t).map((z,i)=>{let n=i-(t.length-1)/2;return '<div class="char" style="--r:'+n*3+'deg;--u:'+n*n*2+'px"><b>'+z+'</b><span>'+z+'</span><i>'+z+'</i></div>'}).join(''))
const sparks=(dy=0)=>[[83,321,31],[58,431,19],[314,358,31],[324,491,19],[123,288,17],[282,572,20],[68,542,19],[307,301,11]].map(([x,y,n])=>at('shine',x,y+dy,icon('star',n))).join('')
const hand=(x,y)=>at('hand',x,y,'<svg width="78" height="87" viewBox="0 0 86 96"><defs><linearGradient id="hh" x2="0" y2="1"><stop offset="50%" stop-color="#fff"/><stop offset="1" stop-color="#ffd193"/></linearGradient></defs><g transform="rotate(-25 40 40)"><circle cx="32" cy="18" r="19" fill="#ffdd44" stroke="white" stroke-width="3"/><circle cx="32" cy="18" r="10" fill="#f57c1c"/><path d="M24 84V75C18 70 6 53 8 48C11 40 16 42 25 50V19C25 10 39 10 39 19V41C41 30 53 32 54 42C56 35 67 38 67 47C71 41 79 45 79 52Q79 67 69 78V85Q44 93 24 84Z" fill="url(#hh)" stroke="#8a481f" stroke-width="3" stroke-linejoin="round"/></g></svg>')
const aura=y=>mid('glow',y)+mid('rays',y)
// Level numbers are one-based. Append higher tier limits in ascending order.
const eggTiers=[{through:10,src:'egg-mint.webp'},{through:20,src:'egg-sky.webp'},{through:30,src:'egg-lemon.webp'}]
const eggForLevel=level=>(eggTiers.find(tier=>level<=tier.through)??eggTiers[0]).src
const eggPlatform='egg-platform.webp'
const startEgg=(y,level=1)=>aura(y-89)+sh(y+217,285)+
  mid('eggbig',y,img(eggPlatform,'egg-base')+img(eggForLevel(level),'shell'))+
  sparks(y-330)+hand(246,y+106)
const track='M86 305 C170 277 300 313 300 391 S86 412 86 477 S300 496 300 563 S86 584 86 649 Q155 717 298 709'
const road='<svg class="a route" width="400" height="866">'+['#80450c5c','#e8a55b','#ffda85'].map((c,i)=>'<path d="'+track+'" stroke="'+c+'" fill="none" stroke-width="'+(32-i*3)+'" stroke-linecap="round" transform="translate(0 '+(4-i*2)+')"/>').join('')+'<path d="'+track+'" fill="none" stroke="#fffefa" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="10 14"/></svg>'
const wideRoad=road.replace('a route','a horizontal').replaceAll(track,'M-98 472 C-40 472 -35 532 20 532 S84 472 140 472 S204 532 260 532 S324 472 380 472 Q437 472 500 495');
const blueRoad=road.replaceAll(track,'M300 284 C300 343 86 307 86 366 S300 389 300 448 S86 471 86 530 S300 553 300 612 S86 635 86 694 Q86 771 298 764')+
  road.replace('a route','a horizontal').replaceAll(track,'M-115 466 C-65 466 -65 540 -15 540 S35 466 85 466 S135 540 185 540 S235 466 285 466 S335 540 385 540 Q445 540 500 495');
const lemonRoad=road.replaceAll(track,'M86 266 C86 325 300 283 300 342 S86 359 86 418 S300 435 300 494 S86 511 86 570 S300 587 300 646 S86 663 86 722 Q86 783 298 764')+
  road.replace('a route','a horizontal').replaceAll(track,'M-131 458 C-88 458 -88 548 -45 548 S-2 458 41 458 S84 548 127 548 S170 458 213 458 S256 548 299 548 S342 458 385 458 Q442 458 500 495');
const progress=(n,count)=>mid('progress',41,Array.from({length:count},(_,i)=>'<i class="'+(i===n?'now':i<n?'fill':'')+'"></i>').join(''))

