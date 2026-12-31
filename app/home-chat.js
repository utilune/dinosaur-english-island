'use strict';
// Companion speech never creates a practice card or changes lesson progress.
const HomeChat=(()=>{
  const hungry="I'm hungry.", full="I'm full.";
  const greetings={morning:'Good morning!',afternoon:'Good afternoon!',evening:'Good evening!',night:'Good night!'};
  const rhymes={
    morning:['Rise and shine, sleepyhead!','One, two, touch your shoe!'],
    afternoon:['Tap, tap, tiny feet!','Peekaboo! I see you!','One, two, touch your shoe!'],
    evening:['Peekaboo! I see you!','Tap, tap, tiny feet!'],
    night:['Little star, soft and bright.']
  };
  const daypart=(hour=new Date().getHours())=>hour<5||hour>=19?'night':hour<12?'morning':hour<17?'afternoon':'evening';
  let bubble,hideTimer,idleTimer,lastLine,lastRhyme,period,hungryPet=null,turn=0;
  function pick(lines,previous=lastLine){
    const choices=lines.filter(line=>line!==previous);
    return choices.length?choices[Math.floor(Math.random()*choices.length)]:lines[0];
  }
  function clear(){
    clearTimeout(hideTimer);
    clearTimeout(idleTimer);
    bubble?.remove();
    bubble=null;
  }
  function available(){
    return game.dataset.page==='home'&&!busy&&!document.hidden&&!document.getElementById('loading');
  }
  function schedule(ms=60000){
    clearTimeout(idleTimer);
    idleTimer=setTimeout(()=>{
      if(!available())return;
      const part=daypart(),low=fullness()<=1;
      if(low&&hungryPet!==state.pet)return say(hungry);
      if(part!==period){
        period=part;
        return say(greetings[part]);
      }
      // Alternate quiet moments, ordinary chatter and a short two-line rhyme.
      if(turn++%2===0){
        lastRhyme=pick(rhymes[part],lastRhyme);
        return say(lastRhyme);
      }
      say(pick(part==='night'?['Sweet dreams!','I love you.']:
        ['How are you?','Hello, my friend!','Are you ready?']));
    },ms);
  }
  function say(text,gate=false){
    clear();
    lastLine=text;
    if(text===hungry)hungryPet=state.pet;
    const button=document.createElement('button');
    button.type='button';
    button.className='mid panel bubble row home-line';
    button.dataset.do='replay-chat';
    button.innerHTML=div('speak','',icon('sound',28))+'<span class="speech-text" lang="en"></span>';
    const showLine=line=>{
      button.querySelector('.speech-text').textContent=line;
      button.setAttribute('aria-label','再听一次 '+line);
      button.style.fontSize=(line.length>25?19:line.length>18?21:line.length>13?23:line.length>10?27:32)+'px';
    };
    showLine(text);
    bubble=button;
    game.append(button);
    const result=speak(text,false,'en-US',{gate,onLine:showLine});
    const started=()=>{
      if(button!==bubble)return;
      hideTimer=setTimeout(()=>{button.remove();bubble=null},homeSpeech[text]?.next?9500:5700);
      schedule();
    };
    if(gate)return result.then(started);
    started();
  }
  function welcome(gate=false){
    period=daypart();
    return say(fullness()<=1?hungry:greetings[period],gate);
  }
  function fed(){
    hungryPet=null;
    say(fullness()===5?full:pick(["It's yummy!",'Thank you!','I like it.']));
  }
  function pat(){
    if(fullness()<=1)return say(hungry);
    say(pick(daypart()==='night'?['I love you.','Sweet dreams!',"I'm sleepy."]:
      ["I'm happy.",'I love you.',"It's fun!",'Hello, my friend!','How are you?']));
  }
  function resume(){
    if(!available())return;
    if(period!==daypart()||(hungryPet!==state.pet&&fullness()<=1))welcome();
    else schedule();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)clear();
    else resume();
  });
  return {clear,schedule,welcome,pat,fed,resume,replay:()=>{if(bubble)say(lastLine)}};
})();
