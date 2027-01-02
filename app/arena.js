'use strict';
const Arena=(()=>{
  const cup='<svg viewBox="0 0 48 48" width="32" height="32" aria-hidden="true"><g stroke="#984413" stroke-width="2.2" stroke-linejoin="round"><path fill="#ffc02b" d="M14 9H3Q3 26 18 26v-4Q8 21 8 13h6zm20 0h11q0 17-15 17v-4q10-1 10-9h-6z"/><path fill="#f5a21b" d="M21 26h6l2 10 6 2v5H13v-5l6-2z"/><path d="M11 5h26q0 26-13 26T11 5z" fill="#ffcf36"/><path d="M10 4h28v5H10zM13 38h22v5H13z" fill="#fff08a"/></g><path fill="#fff" d="M24 11l2.5 5 5.5.5-4 4 1 5.5-5-3-5 3 1-5.5-4-4 5.5-.5z"/></svg>';
  const rounds=5;
  const pick=items=>items[Math.floor(Math.random()*items.length)];
  const clean=text=>text.toLowerCase().replace(/[.,?!，。？！]/g,'').trim();
  const tokens=text=>text.split(/\s+/);
  const cmd=(id,cls,label,html=label,disabled=false)=>button('duel:'+id,cls,label,html,'',disabled);
  const query=s=>game.querySelector(s);
  let pool,pair,match,choosing;
  const points=id=>state.arenaScores[id]??0;
  const badge=id=>'<span class="arena-points" title="斗兽场积分">'+cup+points(id)+' 分</span>';

  // A lesson can be partially learned. Neither an unlocked chapter nor a
  // previously opened video is enough to include an unpractised card.
  function learned(){
    const list=[];
    state.steps.forEach((steps,index)=>{
      for(let step=0;step<steps;step++){
        const id=cardId(index,step);
        const [en,zh,sign,detail]=phraseById(id);
        list.push({id,en,zh,sign,detail});
      }
    });
    return list;
  }
  // Keep both sides of a matching question unambiguous.
  function distinct(list,first){
    const result=[first];
    for(const item of randomOrder(list)){
      if(result.every(r=>clean(r.en)!==clean(item.en)&&clean(r.zh)!==clean(item.zh)&&r.sign!==item.sign)){
        result.push(item);
        if(result.length===3)break;
      }
    }
    return result;
  }
  // Compare recorded sounds, not letters. In cake the silent e adds no
  // sound, and in ship the two letters sh make a single sound.
  const soundsOf=word=>phonicsPack.blends[word].map(part=>part[1]).filter(Boolean);
  function phonicsGroups(cards){
    const build=cards.filter(({id,en})=>{
      const i=cardLesson(id);
      return blendLesson(lessons[i])&&id-cardId(i)<3&&/^[a-z]+$/.test(en)&&phonicsPack.blends[en];
    });
    const sounds=new Map(build.map(x=>[x.en,soundsOf(x.en)]));
    const examples=new Map(build.map(x=>[x.en,x]));
    const neighbors=new Map();
    for(const [word,a] of sounds){
      const near=[];
      for(const [other,b] of sounds){
        if(a.length===b.length&&a.filter((s,i)=>s!==b[i]).length===1)near.push(examples.get(other));
      }
      neighbors.set(word,near);
    }
    return {build,sound:build.filter(x=>neighbors.get(x.en).length),neighbors};
  }
  function keyboard(word,near){
    // Reusable keys hide the number and order of letters, including doubles.
    const keys=new Set(word);
    const size=Math.max(6,keys.size+2);
    const alternatives=randomOrder(near).map(c=>c.en).join('');
    for(const letter of alternatives+randomOrder([...'aeiou']).join('')+'stnprlk'){
      keys.add(letter);
      if(keys.size===size)break;
    }
    return randomOrder([...keys]);
  }
  function questions(cards){
    const {build,sound,neighbors}=phonicsGroups(cards);
    const words=cards.filter(x=>/^[a-z]{2,10}$/i.test(x.en));
    const phrases=cards.filter(x=>{
      const parts=tokens(x.en);
      return parts.length>=2&&parts.length<=6&&new Set(parts.map(clean)).size>1;
    });
    const colors=cards.filter(x=>colorsZh[x.detail]&&colourShapes[x.sign]||colorsZh[x.en]);
    const counts=cards.filter(x=>Number(x.detail)||/^(10|[1-9])$/.test(x.sign));
    const pictures=cards.filter(x=>!x.detail&&!counts.includes(x));
    const short=pictures.filter(x=>x.en.length<=14&&x.zh.length<=9);
    const used=new Set(),review=new Set(state.review);
    function next(list){
      const fresh=list.filter(x=>!used.has(clean(x.en)));
      const item=pick(fresh.filter(x=>review.has(x.id)))||pick(fresh)||pick(list);
      used.add(clean(item.en));
      return item;
    }
    const groups={paint:colors,link:short,count:counts,spell:words,order:phrases,listen:pictures,build,sound};
    const deck=[];
    // Rebuild from learned cards only. Keep the original spelling gap or
    // matching group, but shuffle choices so positions don't give answers away.
    for(const entry of state.arenaReview){
      const list=groups[entry.type];
      const card=cards.find(x=>x.id===entry.id);
      if(!card||!list)continue;
      if(entry.type==='spell'){
        if(!/[a-z]/i.test(card.en[entry.index]||''))continue;
      }else if(!list.includes(card))continue;
      const q=makeQuestion(entry.type,card,list,entry,neighbors.get(card.en));
      if(!q)continue;
      deck.push(q);
      for(const target of q.left||[card])used.add(clean(target.en));
      if(deck.length===2)break;
    }
    const retries=deck.length;
    const available=type=>groups[type].length>=(type==='link'||type==='listen'?2:1);
    // An independent spelling attempt comes before the visible word choices.
    // A retry already counts towards that kind of practice in this match.
    for(const type of ['build','sound']){
      if(!available(type)||deck.some(q=>q.type===type))continue;
      const card=next(groups[type]);
      deck.push(makeQuestion(type,card,groups[type],null,neighbors.get(card.en)));
    }
    const standard=['paint','link'].filter(available);
    standard.push(...randomOrder(['count','spell','order','listen'].filter(available)));
    const types=build.length?randomOrder(standard):standard;
    while(deck.length<rounds){
      const before=deck.length;
      const fresh=types.filter(type=>!deck.some(q=>q.type===type));
      for(const type of randomOrder((fresh.length?fresh:types).slice(0,rounds-deck.length))){
        const list=groups[type];
        const q=makeQuestion(type,next(list),list);
        if(q)deck.push(q);
      }
      // Even a single greeting such as "Hello!" is enough for a first practice.
      if(deck.length===before){
        if(!words.length)words.push(...cards.filter(x=>/[a-z]/i.test(x.en)));
        if(!words.length)return [];
        types.splice(0,types.length,'spell');
      }
    }
    if(retries===2)[deck[1],deck[2]]=[deck[2],deck[1]];
    return deck;
  }

  function makeQuestion(type,card,list,retry,near){
    const q={type,card,retry};
    if(type==='build'){
      q.answer=card.en;
      q.input='';
      q.options=keyboard(card.en,near);
    }else if(type==='sound'){
      const choices=retry?retry.others.map(id=>list.find(x=>x.id===id)):
        randomOrder(near).sort((a,b)=>Number(cardLesson(b.id)===cardLesson(card.id))-
          Number(cardLesson(a.id)===cardLesson(card.id))).slice(0,2);
      if(choices.some(x=>!x||!near.some(other=>other.en===x.en)))return null;
      q.options=randomOrder([card,...choices]);
      q.answer=card;
    }else if(type==='paint'){
      q.answer=card.detail||card.en;
      q.shape=card.detail?card.sign:'⚽';
      q.options=randomOrder([q.answer,...randomOrder(Object.keys(colorsZh).filter(c=>c!==q.answer)).slice(0,3)]);
    }else if(type==='count'){
      q.answer=Number(card.detail||card.sign);
      q.options=randomOrder([q.answer,...randomOrder(times(10,i=>i+1).filter(n=>n!==q.answer)).slice(0,2)]);
    }else if(type==='spell'){
      q.index=retry?.index??pick([...card.en.matchAll(/[a-z]/ig)]).index;
      q.answer=card.en[q.index];
      const letters=q.answer===q.answer.toUpperCase()?'ABCDEFGHIJKLMNOPQRSTUVWXYZ':'abcdefghijklmnopqrstuvwxyz';
      q.options=randomOrder([q.answer,...randomOrder([...letters].filter(l=>l!==q.answer)).slice(0,2)]);
    }else if(type==='order'){
      q.parts=tokens(card.en);
      q.options=randomOrder(q.parts);
      if(q.options.join(' ')===card.en)q.options.push(q.options.shift());
      q.picked=[];
    }else{
      const items=retry?[card,...retry.others.map(id=>list.find(x=>x.id===id))]:distinct(list,card);
      if(items.length<2||items.some(x=>!x))return null;
      if(type==='listen'){
        q.options=randomOrder(items);
        q.answer=card;
      }else{
        q.left=randomOrder(items);
        q.right=randomOrder(items);
        if(q.left.every((x,i)=>x===q.right[i]))q.right.push(q.right.shift());
        q.pairs=[];
      }
    }
    return q;
  }

  function updateReview(q,correct){
    const {type,card,retry}=q;
    const pending=state.arenaReview.filter(entry=>entry!==retry&&
      !(entry.type===type&&(entry.id===card.id||(correct&&q.left?.some(x=>x.id===entry.id)))));
    if(correct&&pending.length===state.arenaReview.length)return false;
    if(!correct){
      const entry={type,id:card.id};
      if(type==='spell')entry.index=q.index;
      if(type==='link'||type==='listen'||type==='sound')entry.others=(q.left||q.options).filter(x=>x!==card).map(x=>x.id);
      pending.push(entry);
    }
    state.arenaReview=pending;
    return true;
  }

  function open(){
    pool=learned();
    pair=[state.pet,state.owned.find(id=>id!==state.pet)];
    lobby();
  }
  function back(){
    if(choosing!==null)closePicker();
    else if(match)lobby();
    else home();
  }
  const name=id=>id===undefined?'训练蛋':pets[id].name;
  function fighter(side){
    const id=pair[side],label=side?'对手':'我方';
    const art=id===undefined?img(eggForLevel(1),'duel-egg'):
      '<span class="duel-idle"></span><span class="duel-leap">'+Motion.still(id,1)+'</span>';
    return '<div class="fighter team-'+side+'"><div class="duel-ring"></div>'+
      '<div class="duel-body">'+art+'</div>'+
      cmd('choose'+side,'fighter-name',label+' '+name(id),'<small>'+label+'</small>'+name(id)+
          (!match&&state.owned.length>1?icon('go',17):''),!!match||state.owned.length<2)+'</div>';
  }
  function stage(){
    const swap=!match&&pair[1]!==undefined?cmd('swap','duel-swap round','交换双方',
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h17l-5-5m6 13H4l5 5"/></svg>'):'';
    return '<section class="duel-field">'+fighter(0)+'<strong class="duel-vs">VS</strong>'+fighter(1)+swap+
      '<div class="duel-hit" aria-hidden="true">'+times(9,i=>'<i style="--a:'+i*40+'deg"></i>').join('')+'</div></section>';
  }
  function mount(){
    game.querySelectorAll('.fighter').forEach((node,i)=>{
      if(pair[i]!==undefined)Motion.arenaLoop(pair[i],node.querySelector('.duel-idle'));
    });
  }
  function header(content){
    return '<header>'+cmd('back','round','返回',icon('back',24))+content+'</header>';
  }
  function lobby(){
    choosing=null;
    match=null;
    const hint=pair[1]===undefined?'先和训练蛋练习，孵出新伙伴就能对战':'点名字换龙 · 5 回合，答对 3 题获胜';
    const startLabel=pair[1]===undefined?'开始练习':'开始对战';
    const controls=pool.length?
      '<p>'+hint+'</p>'+cmd('start','duel-gold row',startLabel,icon('play',22)+startLabel):
      '<p>先去学几个单词，再来斗兽场吧！</p>'+button('open-map','duel-gold','去学习','去学习');
    show('arena','<div class="duel-lobby">'+header('<h1>'+cup+'斗兽场</h1>')+stage()+
         '<footer>'+controls+'</footer></div>',24);
    mount();
  }
  function picker(side){
    choosing=side;
    const items=state.owned.map(id=>{
      const taken=id===pair[1-side],current=id===pair[side];
      return cmd('pet'+id,'roster-pet'+(current?' chosen':''),name(id)+'，斗兽场积分 '+points(id),
        img(dragon(id))+'<span>'+name(id)+'</span>'+badge(id)+(taken?'<small>'+(side?'我方':'对手')+'</small>':current?icon('check',22):''),taken);
    }).join('');
    query('.duel-lobby').inert=true;
    game.insertAdjacentHTML('beforeend','<section class="duel-picker" role="dialog" aria-modal="true" aria-label="选择恐龙">'+
      '<div class="panel"><header><h2>选择'+(side?'对手':'我方恐龙')+'</h2>'+cmd('back','round','取消',icon('close',22))+
      '</header><div class="duel-roster">'+items+'</div></div></section>');
    query('.chosen').focus();
  }
  function closePicker(){
    query('.duel-picker').remove();
    query('.duel-lobby').inert=false;
    query('.team-'+choosing+' button').focus({preventScroll:true});
    choosing=null;
  }

  function start(){
    if(!pool.length)return lobby();
    const deck=questions(pool);
    if(!deck.length)return notify('先去学几个单词吧！');
    if(deck.some(q=>q.type==='build'||q.type==='sound'))prepareTrack(phonicsPack);
    match={deck,turn:0,points:[0,0]};
    show('arena','<div class="duel-match">'+header('<div class="duel-score"></div>')+stage()+
      '<section class="duel-task panel"></section></div>',24);
    mount();
    present();
  }
  function score(){
    const [a,b]=match.points;
    const tally=(n,side)=>'<strong class="team-'+side+'">'+n+'</strong>';
    query('.duel-score').innerHTML=tally(a,0)+'<span>第 '+(match.turn+1)+' / '+rounds+' 回合</span>'+tally(b,1);
  }
  function prompt(text){
    return '<div class="duel-prompt">'+cmd('hear','duel-hear','再听一次',icon('sound',24))+
      '<strong>'+text+'</strong></div>';
  }
  const paintColor=c=>swatches[c]||c;
  const colorsZh={red:'红色',blue:'蓝色',green:'绿色',yellow:'黄色',pink:'粉色',purple:'紫色',black:'黑色',white:'白色'};
  const titles={paint:'听一听，涂颜色',link:'把英文和图片连起来',count:'数一数，选数字',spell:'补上缺少的字母',order:'按顺序点单词',listen:'听一听，选图片',
    build:'听单词，自己拼出来',sound:'听分音，选出单词'};
  function task(q){
    const {type,card,options}=q;
    if(type==='build'){
      return prompt('<span class="duel-input" aria-live="polite">…</span>')+
        '<div class="duel-keys" style="--columns:'+(options.length<=6?3:Math.ceil(options.length/2))+'">'+
        options.map((key,i)=>cmd('pick'+i,'duel-letter',key)).join('')+'</div>'+
        '<div class="duel-edit">'+cmd('undo','duel-undo','退一格','退一格',true)+
        cmd('submit','duel-next-key','确定','确定',true)+'</div>';
    }
    if(type==='sound'){
      return prompt('<span class="duel-dots" aria-hidden="true">'+soundsOf(card.en).map(()=>'<i></i>').join('')+'</span>')+
        '<div class="duel-options">'+options.map((x,i)=>cmd('pick'+i,'duel-bit',x.en)).join('')+'</div>';
    }
    if(type==='link'){
      const col=(items,side)=>'<div>'+items.map((x,i)=>cmd(side+i,'link-end',side==='l'?x.en:x.zh,
        side==='l'?x.en:'<span>'+x.sign+'</span>'+x.zh)).join('')+'</div>';
      return '<div class="duel-links">'+col(q.left,'l')+'<svg viewBox="0 0 100 100" preserveAspectRatio="none"></svg>'+col(q.right,'r')+'</div>';
    }
    if(type==='order'){
      return prompt(card.zh)+'<div class="duel-phrase"><span>…</span></div><div class="duel-bits">'+
        options.map((part,i)=>cmd('pick'+i,'duel-bit',part)).join('')+'</div>';
    }
    let text=card.en,visual='';
    if(type==='spell'){
      text=card.en.slice(0,q.index)+'<u>＿</u>'+card.en.slice(q.index+1);
      visual='<div class="duel-clue">'+card.sign+' '+card.zh+'</div>';
    }else if(type==='paint'){
      visual='<svg class="paint-shape" viewBox="0 0 80 80" fill="currentColor" stroke="#684931" stroke-width="2.6" stroke-linejoin="round">'+colourShapes[q.shape]+'</svg>';
    }else if(type==='count'){
      visual=picture([card.en,card.zh,card.sign,card.detail],true);
    }
    const picks=options.map((value,i)=>{
      if(type==='paint')return cmd('pick'+i,'duel-paint',colorsZh[value],'<span style="background:'+paintColor(value)+'"></span>');
      if(type==='listen')return cmd('pick'+i,'duel-picture',value.zh,'<span>'+value.sign+'</span>'+value.zh);
      return cmd('pick'+i,'duel-letter',String(value));
    }).join('');
    return prompt(text)+visual+'<div class="duel-picks">'+picks+'</div>';
  }
  function present(){
    stopVoice();
    score();
    const q=match.deck[match.turn];
    const panel=query('.duel-task');
    panel.dataset.kind=q.type;
    panel.innerHTML='<h2>'+titles[q.type]+'</h2><div class="duel-work">'+task(q)+'</div>'+
      '<div class="duel-feedback" aria-live="polite"></div>';
    if(q.type==='link')connect(q);
    else hear(q);
  }
  function hear(q,slow=false){
    if(q.done&&q.type==='build')return playBlend(q.card.en,slow,query('.duel-solution'));
    if(q.done&&q.type==='sound')return playBlend(q.card.en,slow,query('.duel-options .right'));
    if(q.type!=='sound')return speak(q.card.en,slow);
    const dots=query('.duel-dots').children;
    const parts=soundsOf(q.card.en).map((sound,i)=>({range:phonicsPack.sounds[sound],dot:dots[i]}));
    playParts(q.card.en,slow,null,parts,()=>trackURL(phonicsPack),({dot})=>{
      for(const el of dots)el.classList.toggle('active',el===dot);
    },false);
  }

  // A tap on each endpoint works without dragging. The SVG uses the same
  // relative row centers as the two columns, also after a tablet rotates.
  function connect(q){
    const root=query('.duel-links'),svg=root.querySelector('svg');
    const rows=q.left.length,y=i=>100*(i+.5)/rows;
    const ends=side=>root.querySelectorAll('[data-do^="duel:'+side+'"]');
    const line=(a,b)=>'<path vector-effect="non-scaling-stroke" d="M0 '+y(a)+' L100 '+y(b)+'"/>';
    let source,drag;
    function link(side,n){
      if(q.done||ends(side)[n].disabled)return;
      if(!source||side===source.side){
        root.querySelector('.selected')?.classList.remove('selected');
        ends(side)[n].classList.add('selected');
        source={side,n};
        if(side==='l')speak(q.left[n].en);
        return;
      }
      const a=side==='l'?n:source.n,b=side==='r'?n:source.n;
      source=null;
      root.querySelector('.selected').classList.remove('selected');
      q.card=q.left[a];
      if(q.left[a]!==q.right[b]){
        ends('r')[b].classList.add('wrong');
        ends('l')[a].classList.add('right');
        ends('r')[q.right.indexOf(q.card)].classList.add('right');
        svg.innerHTML=q.left.map((x,i)=>line(i,q.right.indexOf(x))).join('');
        return resolve(q,false);
      }
      q.pairs.push([a,b]);
      svg.innerHTML=q.pairs.map(pair=>line(...pair)).join('');
      for(const el of [ends('l')[a],ends('r')[b]]){
        el.disabled=true;
        el.classList.add('right');
      }
      if(q.pairs.length===rows)resolve(q,true);
      else speak(q.card.en);
    }
    q.link=link;
    // Tap handling goes through the normal click path, including keyboards.
    root.onpointerdown=e=>{
      const el=e.target.closest('.link-end');
      if(!el||el.disabled||!e.isPrimary||e.button!==0||q.done)return;
      const key=el.dataset.do.split(':')[1];
      drag={id:e.pointerId,key,x:e.clientX,y:e.clientY};
      el.setPointerCapture(e.pointerId);
    };
    root.onpointermove=e=>{
      if(drag?.id!==e.pointerId||q.done)return;
      if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
      if(!drag.moved){
        drag.moved=true;
        source=null;
        link(drag.key[0],+drag.key[1]);
      }
      const box=svg.getBoundingClientRect();
      svg.innerHTML=q.pairs.map(pair=>line(...pair)).join('')+
        '<path class="draft" vector-effect="non-scaling-stroke" d="M'+(drag.key[0]==='l'?0:100)+' '+y(+drag.key[1])+
        ' L'+100*(e.clientX-box.left)/box.width+' '+100*(e.clientY-box.top)/box.height+'"/>';
    };
    root.onpointercancel=()=>{drag=null;svg.querySelector('.draft')?.remove()};
    root.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      const moved=drag.moved;
      root.onpointercancel();
      if(!moved)return;
      // Pointer capture sends the synthetic click back to the starting button.
      const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('.link-end');
      if(el&&root.contains(el)&&!el.disabled){
        const key=el.dataset.do.split(':')[1];
        if(source&&key[0]!==source.side)link(key[0],+key[1]);
      }
    };
  }

  function pickOption(q,n){
    const items=query('.duel-work').querySelectorAll('[data-do^="duel:pick"]');
    const value=q.options[n];
    if(q.type==='build')return editWord(q,q.input+value);
    if(q.type==='order'){
      if(value!==q.parts[q.picked.length]){
        items[n].classList.add('wrong');
        query('.duel-phrase').textContent=q.card.en;
        return resolve(q,false);
      }
      q.picked.push(value);
      items[n].disabled=true;
      query('.duel-phrase').textContent=q.picked.join(' ');
      if(q.picked.length===q.parts.length)resolve(q,true);
      return;
    }
    const correct=value===q.answer;
    if(q.type==='paint'){
      const shape=query('.paint-shape');
      shape.style.color=paintColor(value);
      if(!correct)delay(()=>{shape.style.color=paintColor(q.answer)},450);
    }
    if(q.type==='spell')query('.duel-prompt strong').textContent=q.card.en;
    if(!correct)items[n].classList.add('wrong');
    items[q.options.indexOf(q.answer)].classList.add('right');
    resolve(q,correct);
  }
  function editWord(q,input){
    if(input.length>Math.max(12,q.answer.length))return;
    q.input=input;
    query('.duel-input').textContent=input||'…';
    for(const el of game.querySelectorAll('.duel-edit button'))el.disabled=!input;
  }
  function resolve(q,correct){
    if(q.done)return;
    q.done=true;
    q.link=null;
    q.lost=!correct;
    const side=correct?0:1;
    match.points[side]++;
    score();
    const field=query('.duel-field');
    const fighter=field.querySelector('.team-'+side);
    fighter.classList.add('strike');
    field.querySelector('.team-'+(1-side)).classList.add('recoil');
    field.classList.add('clash');
    query('.duel-work').querySelectorAll('button:not(.duel-hear)').forEach(el=>el.disabled=true);
    const last=match.turn===rounds-1;
    // Save missed questions immediately, but only score a completed duel.
    if(!slotIsCurrent())return SaveFiles.conflict();
    const changed=updateReview(q,correct);
    if(last&&pair[1]!==undefined){
      match.delta=match.points[0]>match.points[1]?1:-1;
      state.arenaScores[pair[0]]=points(pair[0])+match.delta;
    }
    if(changed||match.delta)save();
    const area=query('.duel-feedback');
    area.classList.add(correct?'success':'retry');
    area.innerHTML='<span>'+(correct?'答对啦！':pair[1]===undefined?'再记一遍':'对手得分')+'</span>'+
      cmd('hear','duel-review','再听 '+q.card.en,'<b>'+q.card.en+'</b> '+q.card.zh)+
      cmd('next','duel-next row',last?'看结果':'下一题',(last?'看结果':'下一题')+icon('go',16),true);
    if(q.type==='build'){
      query('.duel-work').innerHTML=(correct?'':'<div class="duel-attempt">你拼的是 <s>'+q.input+'</s></div>')+
        prompt('<span class="duel-solution">'+q.answer+'</span>');
    }else if(q.type==='sound'){
      query('.duel-dots').remove();
    }
    hear(q,!correct);
    delay(()=>{
      field.classList.remove('clash');
      for(const el of field.querySelectorAll('.fighter'))el.classList.remove('strike','recoil');
      query('.duel-next').disabled=false;
    },reduced.matches?250:1080);
  }
  function finish(){
    const [a,b]=match.points,won=a>b;
    const result=won?name(pair[0])+'获胜！':pair[1]===undefined?'再练一次吧！':name(pair[1])+'获胜！';
    const missed=[...new Map(match.deck.filter(q=>q.lost).map(q=>[clean(q.card.en),q])).values()];
    const report=missed.length?'<div class="duel-missed"><h3>再听一遍</h3>'+missed.map((q,i)=>
      cmd('again'+i,'row',q.card.en,icon('sound',20)+q.card.en+'　'+q.card.zh)).join('')+'</div>':'<p>全答对了！</p>';
    match.missed=missed;
    const change=match.delta?'<div class="duel-change-score">'+name(pair[0])+' '+(won?'+1':'−1')+' 分 '+badge(pair[0])+'</div>':'';
    show('arena','<div class="duel-result">'+header('<h1>'+cup+result+'</h1>')+
      '<section><div class="duel-winner"><span class="pet actor"></span></div>'+
      '<div class="panel"><h2>答对 '+a+' / '+rounds+' 题</h2>'+change+report+
      cmd('rematch','duel-gold','再战一局')+'</div></section></div>',24);
    Motion.arenaLoop(pair[won?0:1]??pair[0],query('.duel-winner .actor'),won||pair[1]!==undefined?1:0);
    if(won)playHatchLight(query('.duel-winner'));
  }
  function action(raw){
    if(game.dataset.page!=='arena')return;
    if(raw==='back')return back();
    if(raw==='rematch')return lobby();
    if(raw==='swap'&&!match&&pair[1]!==undefined){pair.reverse();return lobby()}
    if(raw.startsWith('choose'))return picker(Number(raw.slice(6)));
    if(raw.startsWith('pet')){
      const id=Number(raw.slice(3));
      if(choosing===null||id===pair[1-choosing]||!state.owned.includes(id))return;
      pair[choosing]=id;
      return lobby();
    }
    if(raw==='start')return start();
    if(raw.startsWith('again')){
      const missed=match.missed[Number(raw.slice(5))];
      if(missed.type==='build'||missed.type==='sound')return playBlend(missed.card.en,true);
      return speak(missed.card.en,true);
    }
    const q=match.deck[match.turn];
    if(raw==='hear')return hear(q,true);
    if(raw==='next'&&q.done){
      if(match.turn===rounds-1)return finish();
      match.turn++;
      return present();
    }
    if(q.done)return;
    if(q.type==='build'){
      if(raw==='undo')return editWord(q,q.input.slice(0,-1));
      if(raw==='submit'&&q.input)return resolve(q,q.input===q.answer);
    }
    if(raw.startsWith('pick'))pickOption(q,Number(raw.slice(4)));
    else if(q.link)q.link(raw[0],Number(raw.slice(1)));
  }
  return {cup,open,back,action,points,badge};
})();
