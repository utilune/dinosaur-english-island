'use strict';
// Companion speech never creates a practice card or changes lesson progress.
const HomeChat=(()=>{
  const hungry=["I'm hungry.",'Can I have a snack?','Can you feed me?', "Let's eat!", "I'm so hungry!"];
  const full=["I'm full.",'My tummy is full.',"I'm full, thank you!",'No more, thanks!','That was yummy!'];
  const taste=["It's yummy!",'Thank you!','I like it.'];
  const foodLines=['I love apples!','I like meat!','I like leaves!','I love carrots!','I like fish!','I love bananas!'];
  // Same order as foods and state.bag. Keep the requested food stable through retries.
  const requests=[
    ['An apple, please!','Can I have an apple?'],
    ['Some meat, please!','Can I have some meat?'],
    ['Some leaves, please!','Can I have some leaves?'],
    ['A carrot, please!','Can I have a carrot?'],
    ['Some fish, please!','Can I have some fish?'],
    ['A banana, please!','Can I have a banana?']
  ];
  const dislike="I don't like it.";
  let order=null;
  function wanted(){
    if(order&&(order.slot!==activeSlot||order.pet!==state.pet||fullness()>1||
      (!state.bag[order.id]&&totalFood()>0)))order=null;
    return order?.id;
  }
  function askFood(gate=false){
    if(wanted()===undefined){
      const choices=foods.map((_,id)=>id).filter(id=>state.bag[id]);
      const id=choices.length?choices[Math.floor(Math.random()*choices.length)]:Math.floor(Math.random()*foods.length);
      order={slot:activeSlot,pet:state.pet,id,text:pick(requests[id])};
    }
    return say(order.text,gate);
  }
  function accepts(id){
    const target=wanted();
    if(target===undefined||target===id){
      order=null;
      return true;
    }
    if(game.dataset.page!=='home')home(0,false);
    say(dislike);
    return false;
  }
  const greetings={morning:'Good morning!',afternoon:'Good afternoon!',evening:'Good evening!',night:'Good night!'};
  const chat={
    morning:['Did you sleep well?','Time to get up!','How are you?', 'Are you ready?', "Let's play!"],
    afternoon:["Let's play!",'Can you jump?','Can you clap?','How are you?', 'Hello, my friend!'],
    evening:['How was your day?', "Let's read a book!",'How are you?', 'Hello, my friend!'],
    night:["I'm sleepy.",'Sweet dreams!', 'Sleep well!', 'See you tomorrow!', 'I love you.']
  };
  const touch=['That tickles!','Give me a hug!','High five!',"I'm happy.",'I love you.',"It's fun!",'I missed you!',"You're my friend!"];
  const sleepyTouch=['Give me a hug!',"I'm sleepy.",'I love you.',"You're my friend!",'Sweet dreams!'];
  const daypart=(hour=new Date().getHours())=>hour<5||hour>=19?'night':hour<12?'morning':hour<17?'afternoon':'evening';
  let bubble,hideTimer,idleTimer,lastLine,period;
  // Use each phrase in a situation once before starting another round.
  const rounds=new Map();
  function pick(lines){
    const round=rounds.get(lines)||{};
    if(!round.left?.length)round.left=lines.slice();
    let options=round.left.filter(line=>line!==lastLine&&line!==round.last);
    if(!options.length){
      round.left=lines.slice();
      options=round.left.filter(line=>line!==lastLine&&line!==round.last);
    }
    round.last=options[Math.floor(Math.random()*options.length)];
    round.left.splice(round.left.indexOf(round.last),1);
    rounds.set(lines,round);
    return round.last;
  }
  function clear(){
    clearTimeout(hideTimer);
    clearTimeout(idleTimer);
    bubble?.remove();
    bubble=null;
  }
  function available(){
    return game.dataset.page==='home'&&!busy&&!document.hidden&&!document.querySelector('#loading,dialog[open]');
  }
  function schedule(ms=60000){
    clearTimeout(idleTimer);
    idleTimer=setTimeout(()=>{
      if(!available())return;
      const part=daypart(),low=fullness()<=1;
      if(low)return askFood();
      if(part!==period){
        period=part;
        return say(greetings[part]);
      }
      say(pick(chat[part]));
    },ms);
  }
  function say(text,gate=false){
    clear();
    lastLine=text;
    const button=document.createElement('button');
    button.type='button';
    button.className='mid panel bubble row home-line';
    button.dataset.do='replay-chat';
    button.innerHTML=div('speak','',icon('sound',28))+'<span class="speech-text" lang="en"></span>';
    button.querySelector('.speech-text').textContent=text;
    button.setAttribute('aria-label','再听一次 '+text);
    button.style.fontSize=(text.length>18?21:text.length>13?23:text.length>10?27:32)+'px';
    bubble=button;
    game.append(button);
    const result=speak(text,false,'en-US',{gate});
    const started=()=>{
      if(button!==bubble)return;
      if(text===order?.text)return;
      if(hungry.includes(text)||text===dislike){
        hideTimer=setTimeout(()=>{
          if(available()&&fullness()<=1)askFood();
        },2200);
        return;
      }
      hideTimer=setTimeout(()=>{button.remove();bubble=null},5700);
      schedule();
    };
    if(gate)return result.then(started);
    started();
  }
  function welcome(gate=false){
    period=daypart();
    if(wanted()!==undefined)return askFood(gate);
    return say(fullness()<=1?pick(hungry):greetings[period],gate);
  }
  function fed(foodId){
    order=null;
    if(fullness()===5)return say(pick(full));
    const food=foodLines[foodId];
    say(food&&food!==lastLine&&Math.random()<.5?food:pick(taste));
  }
  function pat(){
    if(fullness()<=1)return askFood();
    say(pick(daypart()==='night'?sleepyTouch:touch));
  }
  function resume(){
    if(!available())return;
    if(period!==daypart()||fullness()<=1)welcome();
    else schedule();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)clear();
    else resume();
  });
  return {clear,schedule,welcome,pat,fed,resume,wanted,accepts,replay:()=>{if(bubble)say(lastLine)}};
})();
