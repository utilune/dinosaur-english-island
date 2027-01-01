'use strict';
// Companion speech never creates a practice card or changes lesson progress.
const HomeChat=(()=>{
  // Reuse the lesson translations for phrases shared with the course.
  const meanings=new Map(lessons.flatMap(lesson=>lesson.words));
  for(const [line,meaning] of Object.entries({
    'Good evening!':'晚上好！',
    'Hello, my friend!':'你好，我的朋友！',
    'Can I have a snack?':'我能吃点零食吗？',
    'Can you feed me?':'你能喂我吃东西吗？',
    "Let's eat!":'开饭啦！',
    "I'm so hungry!":'我好饿呀！',
    'My tummy is full.':'我的小肚子饱啦。',
    "I'm full, thank you!":'我吃饱啦，谢谢你！',
    'No more, thanks!':'够啦，谢谢！',
    'That was yummy!':'刚才的真好吃！',
    'I love apples!':'我爱吃苹果！',
    'I like meat!':'我喜欢吃肉！',
    'I like leaves!':'我喜欢吃树叶！',
    'I love carrots!':'我爱吃胡萝卜！',
    'I like fish!':'我喜欢吃鱼！',
    'I love bananas!':'我爱吃香蕉！',
    'That tickles!':'好痒呀！',
    'Give me a hug!':'抱抱我吧！',
    'High five!':'击个掌吧！',
    "Let's play!":'我们一起玩吧！',
    'Can you jump?':'你会跳吗？',
    'Can you clap?':'你会拍手吗？',
    'Did you sleep well?':'你睡得好吗？',
    'Time to get up!':'该起床啦！',
    'How was your day?':'你今天过得怎么样？',
    'Sleep well!':'好好睡一觉吧！',
    'See you tomorrow!':'明天见！',
    'I missed you!':'我好想你呀！',
    "Let's read a book!":'我们一起看书吧！',
    "You're my friend!":'你是我的朋友！',
    'An apple, please!':'请给我一个苹果！',
    'Some meat, please!':'请给我一点肉！',
    'Some leaves, please!':'请给我几片树叶！',
    'A carrot, please!':'请给我一根胡萝卜！',
    'Some fish, please!':'请给我一点鱼肉！',
    'A banana, please!':'请给我一根香蕉！',
    'Can I have an apple?':'我能吃个苹果吗？',
    'Can I have some meat?':'我能吃点肉吗？',
    'Can I have some leaves?':'我能吃点树叶吗？',
    'Can I have a carrot?':'我能吃根胡萝卜吗？',
    'Can I have some fish?':'我能吃点鱼吗？',
    'Can I have a banana?':'我能吃根香蕉吗？'
  }))meanings.set(line,meaning);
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
    const meaning=meanings.get(text);
    button.innerHTML=speechLines(text,meaning);
    button.setAttribute('aria-label','再听一次 '+text+' '+meaning);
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
