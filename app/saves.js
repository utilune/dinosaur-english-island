'use strict';
// One browser key per game. The original single-game key remains slot 1.
const SaveFiles=(()=>{
  const format='dinosaur-english-island';
  const num=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const list=(a,n,test)=>Array.isArray(a)&&a.length===n&&a.every(test);
  const ids=(a,n)=>Array.isArray(a)&&a.length<=n&&new Set(a).size===a.length&&a.every(i=>num(i,n-1));
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const table=(v,n,test)=>record(v)&&Object.entries(v).every(([k,item])=>
    String(+k)===k&&num(+k,n-1)&&test(item,+k));
  function checked(data){
    data=extendSave(data);
    if(!record(data)||typeof data.first!=='boolean'||!ids(data.owned,pets.length)||
      !data.owned.includes(0)||!data.owned.includes(data.pet)||!num(data.chapter,chapters.length-1)||
      !num(data.cursor)||!list(data.bag,foods.length,n=>num(n))||
      !list(data.steps,lessons.length,n=>num(n,3))||!list(data.tests,chapters.length,(t,c)=>ids(t,lessonCount(c)))||
      !ids(data.recent,lessons.length*3)||!ids(data.review,lessons.length*3)||
      !table(data.wordRewards,lessons.length,n=>num(n,foods.length-1))||!table(data.misses,lessons.length*3,n=>num(n,2))||
      !table(data.fullness,pets.length,r=>record(r)&&num(r.value,5)&&num(r.at,8640000000000000))||
      !table(data.resume,chapters.length,(r,c)=>record(r)&&num(r.k,lessonCount(c)-1)&&num(r.step,2)&&
        (r.mode==='movie'||(r.mode==='learn'&&r.episode===lessonIndex(c,r.k)))))throw Error('Invalid save');
    const result=newState();
    for(const field of Object.keys(result))result[field]=data[field];
    if(num(data.savedAt,8640000000000000))result.savedAt=data.savedAt;
    if(result.course===2&&(!result.recent.every(validCard)||!result.review.every(validCard)||
       !Object.keys(result.misses).every(id=>validCard(+id))||
       Object.entries(result.resume).some(([c,r])=>r.step>=cardCount(lessonIndex(+c,r.k)))))
      throw Error('Invalid lesson step');
    return currentCourse(result);
  }
  function slots(){
    const numbers=new Set([activeSlot]);
    const prefix=key+'.slot.';
    for(let i=0;i<localStorage.length;i++){
      const name=localStorage.key(i);
      if(name===key)numbers.add(1);
      if(name?.startsWith(prefix)){
        const id=Number(name.slice(prefix.length));
        if(num(id)&&id>1&&slotKey(id)===name)numbers.add(id);
      }
    }
    return [...numbers].sort((a,b)=>b-a);
  }
  function read(id){
    if(id===activeSlot)return state;
    return checked(JSON.parse(localStorage.getItem(slotKey(id))));
  }
  function add(entries){
    let next=slots()[0]+1;
    const created=[];
    try{
      for(const entry of entries){
        if(!num(next)||localStorage.getItem(slotKey(next))!==null)throw Error('Slot unavailable');
        localStorage.setItem(slotKey(next),JSON.stringify(entry));
        created.push(next++);
      }
    }catch(error){
      for(const id of created)localStorage.removeItem(slotKey(id));
      throw error;
    }
    return created;
  }
  function download(id){
    const data=checked(read(id));
    const date=new Date();
    const payload=JSON.stringify({format,version:1,exportedAt:date.toISOString(),data});
    const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url;
    a.download='恐龙英语岛-存档'+id+'-'+date.toISOString().replace(/[:.]/g,'-')+'.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function parse(file){
    if(file.size>65536)throw Error('Too large');
    const obj=JSON.parse(await file.text());
    if(obj?.format!==format||obj.version!==1)throw Error('Unknown format');
    return checked(obj.data);
  }
  function summary(data){
    const completed=data.steps.filter(n=>n===3).length;
    const stats=data.first?'从第一颗蛋开始':'Level '+(data.chapter+1)+' · 已完成 '+completed+'/'+lessons.length+' 关';
    const time=data.savedAt?new Date(data.savedAt).toLocaleString('zh-CN',{hour12:false}):'';
    return '<div class="save-detail">'+img(data.first?eggForLevel(1):dragon(data.pet),'save-avatar')+
      '<div><strong>'+(data.first?'未孵化':pets[data.pet].name+' · '+data.owned.length+' 只恐龙')+
      '</strong><span>'+stats+'</span><small>'+time+'</small></div></div>';
  }
  let previousQuestion='';
  function challenge(){
    // Reopening or refreshing the same tab should give a different problem.
    try{previousQuestion=sessionStorage.getItem(key+'.question')||previousQuestion}catch{}
    const a=2+Math.floor(Math.random()*8);
    let b=2+Math.floor(Math.random()*8);
    if(previousQuestion===a+'×'+b)b=b===9?2:b+1;
    previousQuestion=a+'×'+b;
    try{sessionStorage.setItem(key+'.question',previousQuestion)}catch{}
    return [a,b];
  }
  function conflict(){
    if(document.getElementById('save-conflict'))return;
    const alert=document.createElement('dialog');
    alert.id='save-conflict';
    alert.className='panel save-panel';
    alert.innerHTML='<h2>存档已变化</h2><p>本页没有覆盖原存档。请重新读取最新进度。</p>'+
      '<button class="green" type="button">重新读取</button>';
    alert.oncancel=e=>e.preventDefault();
    alert.querySelector('button').onclick=()=>location.reload();
    document.body.append(alert);
    alert.showModal();
  }
  // Only the currently open chapter may be restored, after parent verification.
  function recoverable(c){
    return !state.first&&c===state.chapter&&c===openChapter()&&!passed(c);
  }
  function restoredCopy(c){
    const copy=checked(JSON.parse(JSON.stringify(state)));
    const start=lessonIndex(c,0),count=lessonCount(c);
    copy.steps.fill(3,start,start+count);
    copy.tests[c]=times(count,k=>k);
    delete copy.resume[c];
    copy.chapter=Math.min(c+1,chapters.length-1);
    copy.savedAt=Date.now();
    return copy;
  }
  function open(){
    if(document.querySelector('dialog[open]'))return;
    if(!state.first){
      home(0,false);
      HomeChat.clear();
    }
    const dialog=document.createElement('dialog');
    dialog.className='panel save-panel';
    dialog.setAttribute('aria-labelledby','save-title');
    dialog.innerHTML='<header><h2 id="save-title">家长验证</h2><button aria-label="关闭设置" data-action="close">'+
      icon('close',20)+'</button></header><p role="status"></p><section></section>';
    document.body.append(dialog);
    const title=dialog.querySelector('h2'),body=dialog.querySelector('section'),status=dialog.querySelector('[role=status]');
    const message=text=>{
      status.textContent=text;
      if(text)dialog.scrollTop=0;
    };
    const control=(action,label,cls='')=>'<button type="button" class="'+cls+'" data-action="'+action+'">'+label+'</button>';
    let imported=[],switched=false;
    dialog.onclose=()=>{
      dialog.remove();
      if(!switched)HomeChat.resume();
    };
    function page(heading,html){
      title.textContent=heading;
      body.innerHTML=html;
      message('');
      dialog.scrollTop=0;
    }
    function library(){
      imported=[];
      dialog.classList.remove('video-account');
      let cards='';
      try{
        for(const id of slots()){
          const current=id===activeSlot;
          let data;
          try{data=read(id)}catch{cards+='<p>存档 '+id+' 无法读取</p>';continue}
          cards+='<article class="'+(current?'current':'')+'"><div class="save-row"><b>存档 '+id+'</b>'+
            (current?'<em>当前</em>':control('switch:'+id,'进入','use-save'))+'</div>'+
            summary(data)+control('export:'+id,'导出存档','export-save')+'</article>';
        }
      }catch{
        cards='<article>'+summary(state)+control('export:'+activeSlot,'导出存档','export-save')+'</article>';
      }
      const c=state.chapter;
      const recovery=recoverable(c)?control('recover:'+c,'恢复第 '+(c+1)+' 章进度','export-save'):'';
      page('游戏存档','<div class="save-actions">'+control('import','导入存档','green')+control('new','开启新游戏','yellow')+
        '</div><input type="file" multiple accept=".json,application/json" hidden>'+
        recovery+'<p>只保存在本机。换设备前，请先导出存档。</p>'+
        '<div class="video-logins">'+control('bili','bilibili会员登录','bili-entry')+
        control('tencent','腾讯视频会员登录','tencent-entry')+'</div><div class="save-list">'+cards+'</div>');
      const files=body.querySelector('input');
      files.onchange=async()=>{
        if(!files.files.length)return;
        const selected=Array.from(files.files);
        files.value='';
        page('检查存档','<p>正在读取文件…</p>');
        let failed=0;
        for(const file of selected){
          if(!dialog.open)return;
          try{imported.push(await parse(file))}catch{failed++}
        }
        if(!imported.length){
          library();
          return message('文件无效，请选择游戏导出的 JSON 存档。');
        }
        page('确认导入','<p>每个文件会新增一个存档，现有进度会保留。</p>'+
          (failed?'<p>已跳过 '+failed+' 个无效文件。</p>':'')+
          '<div class="save-list">'+imported.map(data=>'<article>'+summary(data)+'</article>').join('')+
          '</div><div class="save-actions">'+control('cancel','取消')+control('confirm','导入 '+imported.length+' 份','green')+'</div>');
      };
    }
    function videoLogin(provider){
      // Authentication stays with the provider. An iframe load is not proof of login.
      const bili=provider==='bili';
      const title=bili?'bilibili会员登录':'腾讯视频会员登录';
      const url=bili?'https://passport.bilibili.com/login':'https://film.video.qq.com/';
      const hint=bili?'请在下方登录。浏览器若限制跨站登录，会员集可能只能试看。':
        '请在腾讯视频会员页点「登录」。当前课程使用哔哩哔哩播放器，腾讯会员不能解锁哔哩哔哩会员集。';
      dialog.classList.add('video-account');
      page(title,
        '<div class="login-bar"><a href="'+url+'" target="_blank" rel="noopener noreferrer">在官网打开 ↗</a>'+
        control('cancel','返回设置')+'</div>'+
        '<p>'+hint+' 游戏不保存账号和密码。</p>'+
        '<iframe title="'+title+'" src="'+url+'" sandbox="allow-scripts allow-forms allow-same-origin allow-popups" '+
        'referrerpolicy="no-referrer"></iframe>');
    }
    function enter(id,recoveredChapter){
      const raw=localStorage.getItem(slotKey(id));
      const next=restorePractice(checked(JSON.parse(raw)));
      // Persist even a partly played first slot before leaving it.
      if(!localStorage.getItem(slotKey(activeSlot)))localStorage.setItem(slotKey(activeSlot),JSON.stringify(state));
      localStorage.setItem(key+'.active',String(id));
      switched=true;
      dialog.close();
      activeSlot=id;
      slotSnapshot=raw;
      state=next;
      foodOffset=0;
      if(recoveredChapter!==undefined)prize(recoveredChapter);
      else if(state.first)starter();
      else preparePartner(state.pet,()=>home());
    }
    dialog.onclick=e=>{
      const button=e.target.closest('button[data-action]');
      if(!button)return;
      const [action,raw]=button.dataset.action.split(':');
      try{
        switch(action){
          case 'close':dialog.close();break;
          case 'cancel':library();break;
          case 'bili':case 'tencent':videoLogin(action);break;
          case 'recover':{
            const c=Number(raw);
            if(!recoverable(c))return library();
            if(!slotIsCurrent())return conflict();
            page('恢复第 '+(c+1)+' 章',
              '<p>仅在孩子已通过本章测验、进度却退回时使用。</p>'+
              '<p>将另建一份存档，把本章 '+lessonCount(c)+' 关和测验标为已完成。'+
              (state.owned.includes(c+1)?'已获得的恐龙不会重复发放。':'可以直接孵化'+pets[c+1].name+'。')+'</p>'+
              '<p>保留原存档 '+activeSlot+'，食物仍为 '+totalFood()+' 份。</p>'+
              '<div class="save-actions">'+control('cancel','取消')+control('restore:'+c,'确认恢复','green')+'</div>');
            break;
          }
          case 'restore':{
            const c=Number(raw);
            if(!recoverable(c))return library();
            if(!slotIsCurrent())return conflict();
            const [id]=add([restoredCopy(c)]);
            enter(id,c);
            break;
          }
          case 'import':body.querySelector('input[type=file]').click();break;
          case 'confirm':{
            const ids=add(imported);
            library();
            message('已新增 '+ids.length+' 份存档，点击「进入」即可继续。');
            break;
          }
          case 'switch':enter(Number(raw));break;
          case 'export':download(Number(raw));message('请将 JSON 文件保存到「文件」或下载目录。');break;
          case 'new':page('开启新游戏','<p>新存档从第一颗恐龙蛋开始。现有进度会保留，可随时切换回来。</p><div class="save-actions">'+
            control('cancel','取消')+control('start','确认开始','yellow')+'</div>');break;
          case 'start':enter(add([{...newState(),savedAt:Date.now()}])[0]);break;
        }
      }catch{
        message(action==='export'?'导出失败，请检查浏览器的下载权限。':'无法保存，请检查浏览器的存储权限和剩余空间。');
      }
    };
    const [a,b]=challenge();
    page('家长验证','<form autocomplete="off"><label><span>'+a+' × '+b+' = </span>'+
      '<input autofocus aria-label="乘法答案" type="text" maxlength="2" inputmode="numeric" placeholder="?"></label>'+
      '<button class="yellow">进入设置</button></form>');
    const form=body.querySelector('form');
    form.onsubmit=e=>{
      e.preventDefault();
      const input=form.querySelector('input');
      if(input.value.trim()!==String(a*b)){
        message('答案不对，再试一次');
        input.value='';input.focus();return;
      }
      library();
    };
    dialog.showModal();
  }
  return {open,conflict};
})();
