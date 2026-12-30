'use strict';
// Local, approximate speech comparison. The examples come from the game's voice pack.
// Compare short spectral envelopes, not absolute pitch, loudness or elapsed reading time.
const Pronunciation=(()=>{
  const rate=16000,N=512,bands=18;
  const windowFn=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)));
  const mel=hz=>Math.log1p(hz/700);
  const bins=Array.from({length:bands+2},(_,i)=>Math.round(700*Math.expm1(mel(100)+
    (mel(6600)-mel(100))*i/(bands+1))*N/rate));
  function envelope(pcm,start){
    const re=new Float32Array(N),im=new Float32Array(N);
    // Pre-emphasis, Hann window, radix-2 FFT.
    for(let i=0,j=0;i<N;i++){
      re[j]=(pcm[start+i]-.96*(pcm[start+i-1]||0))*windowFn[i];
      let bit=N>>1;
      while(j&bit){j^=bit;bit>>=1}
      j^=bit;
    }
    for(let h=1;h<N;h*=2){
      for(let k=0;k<h;k++){
        const c=Math.cos(Math.PI*k/h),s=-Math.sin(Math.PI*k/h);
        for(let i=k;i<N;i+=2*h){
          const j=i+h,x=re[j]*c-im[j]*s,y=re[j]*s+im[j]*c;
          re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y;
        }
      }
    }
    const v=new Float32Array(bands);
    let mean=0;
    for(let i=0;i<bands;i++){
      const a=bins[i],b=bins[i+1],c=bins[i+2];
      let sum=0;
      for(let k=a;k<c;k++)sum+=(re[k]*re[k]+im[k]*im[k])*(k<b?(k-a)/(b-a):(c-k)/(c-b));
      v[i]=Math.log(1e-7+sum/(c-a));mean+=v[i];
    }
    let mag=0;
    for(let i=0;i<bands;i++){v[i]-=mean/bands;mag+=v[i]*v[i]}
    mag=Math.sqrt(mag)||1;
    for(let i=0;i<bands;i++)v[i]/=mag;
    return v;
  }
  function features(pcm){
    const energy=[];
    for(let i=0;i+N<=pcm.length;i+=160){
      let power=0;
      for(let j=0;j<N;j++)power+=pcm[i+j]*pcm[i+j];
      energy.push(Math.sqrt(power/N));
    }
    const peak=Math.max(...energy);
    if(peak<.006)return [];
    // Keep quiet consonants such as the beginning of "three".
    const floor=energy.slice().sort((a,b)=>a-b)[Math.floor(energy.length*.12)];
    const gate=Math.max(.0006,peak*.012,Math.min(peak*.09,floor*2));
    const frames=[];
    for(let i=0;i<energy.length;i++)if(energy[i]>=gate){
      const v=envelope(pcm,i*160);
      v.time=i+1.6;
      v.level=energy[i]/peak;
      frames.push(v);
    }
    return frames.length>=9?frames:[];
  }
  function difference(a,b){
    let dot=0;
    for(let k=0;k<bands;k++)dot+=a[k]*b[k];
    return Math.max(0,1-dot);
  }
  // Retain the alignment path, so a weak consonant isn't averaged away by a long vowel.
  function align(heard,ref){
    const width=ref.length+1;
    const path=new Uint8Array((heard.length+1)*width);
    let prev=new Float32Array(width).fill(Infinity),row=new Float32Array(width);
    prev[0]=0;
    for(let i=1;i<=heard.length;i++){
      row[0]=Infinity;
      for(let j=1;j<width;j++){
        const diag=prev[j-1],up=prev[j]+.07,left=row[j-1]+.07;
        const best=Math.min(diag,up,left);
        path[i*width+j]=best===diag?0:best===up?1:2;
        row[j]=best+difference(heard[i-1],ref[j-1]);
      }
      [prev,row]=[row,prev];
    }
    return {distance:prev[width-1]/Math.max(heard.length,ref.length),path,width};
  }
  const distance=(a,b)=>a.length&&b.length?align(a,b).distance:Infinity;
  const decode=async data=>{
    const context=new OfflineAudioContext(1,1,rate);
    return (await context.decodeAudioData(data)).getChannelData(0);
  };
  const references=new Map();
  function reference(pack,text){
    if(!pack?.entries[text])return [];
    if(!references.has(text)){
      const [labels,encoded]=pack.entries[text],bin=atob(encoded),frames=[];
      for(let i=0;i<bin.length;i+=bands+2){
        const v=new Float32Array(bands);
        v.index=bin.charCodeAt(i);v.level=bin.charCodeAt(i+1)/255;
        for(let j=0;j<bands;j++)v[j]=(bin.charCodeAt(i+j+2)-128)/127;
        frames.push(v);
      }
      frames.labels=labels;
      references.set(text,frames);
    }
    return references.get(text);
  }
  function load(){
    return typeof phoneGuide!=='undefined'&&phoneGuide.version===voicePackURL?phoneGuide:null;
  }
  // Allow one global vocal-tract scale for the entire utterance. Never
  // choose a different scale per sound, which would hide substitutions.
  function warp(frames,scale){
    const position=Array.from({length:bands},(_,k)=>{
      const hz=700*Math.expm1(mel(100)+(mel(6600)-mel(100))*(k+1)/(bands+1));
      return Math.max(0,Math.min(bands-1,(mel(hz*scale)-mel(100))*(bands+1)/(mel(6600)-mel(100))-1));
    });
    return frames.map(frame=>{
      const out=new Float32Array(bands);
      let avg=0,size=0;
      for(let k=0;k<bands;k++){
        const x=position[k],i=Math.floor(x);
        out[k]=frame[i]+(frame[Math.ceil(x)]-frame[i])*(x-i);
        avg+=out[k]/bands;
      }
      for(let k=0;k<bands;k++){out[k]-=avg;size+=out[k]*out[k]}
      size=Math.sqrt(size)||1;
      for(let k=0;k<bands;k++)out[k]/=size;
      out.level=frame.level;
      return out;
    });
  }
  function assess(text,pcm){
    const original=features(pcm),ref=reference(load(),text);
    let heard=original;
    if(!heard.length)return {silent:true};
    if(!ref.length)return null;
    let match=align(heard,ref);
    if(match.distance>.22){
      for(const scale of [.79,.9,1.12,1.22]){
        const candidate=warp(original,scale);
        const current=align(candidate,ref);
        current.distance+=Math.abs(1-scale)*.14;
        if(current.distance<match.distance){match=current;heard=candidate}
      }
    }
    const {distance,path,width}=match;
    const phones=ref.labels.map(([name,word])=>({name,word,sum:0,count:0,from:Infinity,to:-1}));
    let i=heard.length,j=ref.length;
    while(i>0&&j>0){
      const f=ref[j-1],part=phones[f.index];
      part.sum+=difference(heard[i-1],f);
      part.count++;
      part.from=i-1;
      part.to=Math.max(part.to,i-1);
      const step=path[i*width+j];
      if(step!==2)i--;
      if(step!==1)j--;
    }
    for(const p of phones)p.distance=p.count?p.sum/p.count:null;
    let issue=null;
    for(const [index,p] of phones.entries()){
      if(!p.count)continue;
      // A /t/ burst before a vowel or /r/ can be mistaken for /θ/ by the
      // recognizer. Look for sustained low-energy friction before the rise.
      if(p.name==='TH' && phones[index+1]?.word===p.word && distance>.12){
        const part=heard.slice(p.from,p.to+1);
        const quiet=part.filter(f=>f.level<.075).length;
        const burst=part.some((f,k)=>k>0&&f.level>.18&&f.level-part[k-1].level>.085);
        if((burst&&quiet<3)||(part.length>=5&&quiet/part.length<.5)){
          issue={index,word:p.word,name:p.name,reason:'onset'};
          break;
        }
      }
      // Avoid blaming one tiny frame or a naturally different voice.
      const vowel=/^[AEIOU]/.test(p.name);
      if(p.to-p.from>=3 && p.distance>(vowel?1.02:.83) && p.distance>distance+.34 &&
         (!issue||p.distance>phones[issue.index].distance)){
        issue={index,word:p.word,name:p.name,reason:'sound'};
      }
    }
    return {distance,phones,issue};
  }
  async function compare(text,data){
    return assess(text,await decode(data));
  }
  function capture(){
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder||!window.OfflineAudioContext)return null;
    let stream,recorder,closed=false;
    const release=()=>stream?.getTracks().forEach(track=>track.stop());
    const chunks=[];
    navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(s=>{
      stream=s;
      if(closed){release();return}
      recorder=new MediaRecorder(s);
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      recorder.start();
    }).catch(()=>{release()});
    return {
      cancel(){closed=true;release()},
      async finish(text){
        closed=true;
        if(!recorder||recorder.state!=='recording'){release();return null}
        try{
          const stopped=new Promise(resolve=>{recorder.onstop=resolve});
          recorder.stop();release();
          await Promise.race([stopped,new Promise(resolve=>setTimeout(resolve,900))]);
          if(!chunks.length)return null;
          return await compare(text,await new Blob(chunks,{type:recorder.mimeType}).arrayBuffer());
        }catch{return null}
        finally{release()}
      }
    };
  }
  return {capture,features,distance,load,reference,compare,assess};
})();
