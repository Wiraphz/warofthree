'use strict';

// Each card has its own palette, motion and sound cue.
const CARD_EFFECTS={
  slash:{shape:'sweep',color:'#ff6957',light:'#ffe2ba',count:2,notes:[440,238,95],wave:'sawtooth',noise:1050},
  dodge:{shape:'guard',color:'#71caf8',light:'#e7fcff',count:2,notes:[465,740,990],wave:'sine',noise:2200},
  heal:{shape:'bloom',color:'#71e697',light:'#f7ffd0',count:7,notes:[659,831,988],wave:'sine'},
  steal:{shape:'cards',color:'#9a86e7',light:'#dcc9ff',count:1,notes:[588,392,494],wave:'triangle',travel:true},
  raze:{shape:'embers',color:'#ff7748',light:'#ffe2a1',count:13,notes:[226,145,79],wave:'triangle',noise:1400},
  draw2:{shape:'cards',color:'#d9ae62',light:'#fff1bd',count:2,notes:[392,587,784],wave:'triangle'},
  arrows:{shape:'arrows',color:'#f6cb79',light:'#fff4cd',count:5,notes:[1200,760,450],wave:'triangle',noise:3000,area:'others'},
  horde:{shape:'stride',color:'#d77c49',light:'#ffe2ba',count:4,notes:[130,91,61],wave:'triangle',noise:490,area:'others'},
  duel:{shape:'sweep',color:'#f35f76',light:'#fff0bc',count:3,notes:[349,262,392,147],wave:'triangle',noise:1840,travel:true},
  nullify:{shape:'sigil',color:'#b58aff',light:'#f2dcff',count:6,notes:[740,554,880],wave:'sine'},
  feast:{shape:'bloom',color:'#ef9b7b',light:'#fff3b4',count:6,notes:[523,659,784,1047],wave:'sine',area:'all'},
  harvest:{shape:'cards',color:'#79d9a3',light:'#faefaf',count:5,notes:[330,440,587,659],wave:'triangle'},
  borrow:{shape:'sweep',color:'#bd9cec',light:'#f2e4ff',count:1,notes:[510,340,670],wave:'triangle',noise:1600,travel:true},
  jail:{shape:'sigil',color:'#b875d3',light:'#f6cff8',count:4,notes:[246,174,131],wave:'triangle'},
  bolt:{shape:'bolt',color:'#958afe',light:'#e8f0ff',count:2,notes:[194,82,48],wave:'sawtooth',noise:670},
  xbow:{shape:'arrows',color:'#db9d50',light:'#fff4c2',count:3,notes:[224,550,312],wave:'square',noise:1600},
  blade:{shape:'sweep',color:'#76dce4',light:'#effbff',count:3,notes:[330,620,1070],wave:'triangle',noise:2450},
  spear:{shape:'spikes',color:'#cf94e1',light:'#ffe4ff',count:3,notes:[265,382,632],wave:'triangle',noise:1600},
  halberd:{shape:'sweep',color:'#e68163',light:'#fff0be',count:4,notes:[195,330,253],wave:'triangle',noise:1250},
  bow:{shape:'arrows',color:'#e6c34a',light:'#fffbce',count:2,notes:[330,496,985],wave:'sine',noise:2350},
  twin:{shape:'sigil',color:'#e2d2ee',light:'#fff6c9',count:2,notes:[286,571,428,857],wave:'triangle',noise:2150},
  frost:{shape:'spikes',color:'#72c8ff',light:'#f2ffff',count:8,notes:[880,1047,1568],wave:'sine',noise:3800},
  dragon:{shape:'sweep',color:'#75cb6f',light:'#fff4a3',count:3,notes:[330,494,294,165],wave:'triangle',noise:1100},
  axe:{shape:'embers',color:'#df9d77',light:'#ffdfb5',count:8,notes:[144,108,65],wave:'square',noise:720},
  trident:{shape:'spikes',color:'#73a7f2',light:'#deebff',count:3,notes:[195,393,591],wave:'triangle',noise:1900},
  scale:{shape:'guard',color:'#8ac799',light:'#ffffd9',count:3,notes:[286,430,650],wave:'sine',noise:1300},
  shield:{shape:'guard',color:'#dcaa76',light:'#ffebcc',count:1,notes:[210,175,95],wave:'triangle',noise:700},
  hplus:{shape:'stride',color:'#a2bbd7',light:'#f1f7ff',count:3,notes:[176,218,142],wave:'triangle',noise:600},
  hminus:{shape:'stride',color:'#e1b466',light:'#fff0c3',count:4,notes:[142,185,250,190],wave:'triangle',noise:820},
};

function createCardEffects(canvas,soundButton,seatGroup){
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const context=canvas.getContext('2d');
  const animations=[];
  let frame=null;
  let audio,master,noise;
  let soundOn=true;
  try {soundOn=localStorage.getItem('warofthree-effect-sound')!=='off';}catch{}

  function syncSoundButton(){
    soundButton.setAttribute('aria-pressed',String(soundOn));
    soundButton.textContent=soundOn?'เสียงเอฟเฟกต์ เปิด':'เสียงเอฟเฟกต์ ปิด';
  }
  function unlockAudio(){
    if(!soundOn)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(!audio){
      audio=new Audio();
      master=audio.createGain();
      master.gain.value=.44;
      const limiter=audio.createDynamicsCompressor();
      master.connect(limiter);
      limiter.connect(audio.destination);
      noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.24),audio.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }
  function playSound(effect){
    if(!soundOn||audio?.state!=='running')return;
    const when=audio.currentTime+.008;
    effect.notes.forEach((frequency,index)=>{
      const start=when+index*.041;
      const oscillator=audio.createOscillator(),volume=audio.createGain();
      oscillator.type=effect.wave;
      oscillator.frequency.setValueAtTime(frequency,start);
      oscillator.frequency.exponentialRampToValueAtTime(frequency*.75,start+.128);
      volume.gain.setValueAtTime(.001,start);
      volume.gain.exponentialRampToValueAtTime(.105,start+.009);
      volume.gain.exponentialRampToValueAtTime(.001,start+.148);
      oscillator.connect(volume).connect(master);
      oscillator.start(start);oscillator.stop(start+.16);
    });
    if(effect.noise){
      const hit=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain();
      hit.buffer=noise;
      filter.type='bandpass';filter.frequency.value=effect.noise;
      volume.gain.setValueAtTime(.20,when);
      volume.gain.exponentialRampToValueAtTime(.001,when+.17);
      hit.connect(filter).connect(volume).connect(master);
      hit.start(when);hit.stop(when+.18);
    }
  }
  soundButton.addEventListener('click',()=>{
    soundOn=!soundOn;
    try {localStorage.setItem('warofthree-effect-sound',soundOn?'on':'off');}catch{}
    if(master)master.gain.value=soundOn ? .44 : 0;
    if(soundOn){unlockAudio();playSound(CARD_EFFECTS.heal);}
    syncSoundButton();
  });
  document.addEventListener('pointerdown',unlockAudio,{passive:true});
  document.addEventListener('keydown',unlockAudio);
  syncSoundButton();

  function anchors(action,effect){
    const viewport=seatGroup.getBoundingClientRect();
    const center={x:viewport.left+viewport.width*.5,y:viewport.top+viewport.height*.46};
    const seats=[...seatGroup.children];
    const point=seat=>{
      if(!seat)return null;
      const box=seat.getBoundingClientRect();
      if(box.top>=viewport.bottom||box.bottom<=viewport.top||box.left>=viewport.right||box.right<=viewport.left)return null;
      return {x:box.left+box.width*.5,y:Math.max(viewport.top+16,Math.min(viewport.bottom-16,box.top+box.height*.38))};
    };
    const source=point(seats[action.actor])||center;
    if(effect.area){
      const targets=seats.map((seat,index)=>({seat,index})).filter(({seat,index})=>!seat.classList.contains('dead')&&(effect.area==='all'||index!==action.actor)).map(({seat})=>point(seat)).filter(Boolean);
      return {source,targets:targets.length?targets:[center]};
    }
    const onSource=['respond','counter','counterBack','judge','equip'].includes(action.type);
    const target=onSource?source:(point(seats[action.target])||(action.target==null?source:center));
    return {source,targets:[target]};
  }

  function ray(x1,y1,x2,y2,width){
    context.lineWidth=width;context.beginPath();context.moveTo(x1,y1);context.lineTo(x2,y2);context.stroke();
  }
  function ring(radius,width,start=0,end=2*Math.PI){
    context.lineWidth=width;context.beginPath();context.arc(0,0,radius,start,end);context.stroke();
  }
  function polygon(sides,radius,rotation){
    context.beginPath();
    for(let i=0;i<sides;i++){
      const a=rotation+i*Math.PI*2/sides;
      const x=Math.cos(a)*radius,y=Math.sin(a)*radius;
      if(i)context.lineTo(x,y);else context.moveTo(x,y);
    }
    context.closePath();context.stroke();
  }

  function paintMotif(effect,p){
    const r=12+35*Math.sin(p*Math.PI/2);
    const count=effect.count;
    context.strokeStyle=effect.color;
    context.lineJoin='round';context.lineCap='round';
    switch(effect.shape){
      case 'sweep':
        for(let i=0;i<count;i++){
          context.strokeStyle=i===0?effect.light:effect.color;
          ring(r+i*7,Math.max(1,6*(1-p)),p*1.4+i*.38,p*1.4+i*.38+1.6);
        }
        break;
      case 'guard':
        for(let i=0;i<count;i++)ring(r+i*9,Math.max(1,3*(1-p)));
        context.strokeStyle=effect.light;context.lineWidth=1.7;polygon(6,r*.68,-Math.PI/2);
        break;
      case 'sigil':
        context.lineWidth=2.3;polygon(Math.max(3,count),r,p*.9);
        context.strokeStyle=effect.light;ring(r+6,1);
        break;
      case 'bloom':
        for(let i=0;i<count;i++){
          const a=i*2*Math.PI/count+.7*p;
          context.fillStyle=i%2?effect.color:effect.light;
          context.beginPath();
          context.ellipse(Math.cos(a)*r*.72,Math.sin(a)*r*.72,4*(1-p)+1,7*(1-p)+2,a,0,2*Math.PI);
          context.fill();
        }
        ring(r,1);
        break;
      case 'cards':
        for(let i=0;i<count;i++){
          context.save();context.translate((i-(count-1)/2)*13,-18*p);context.rotate((i-(count-1)/2)*.16+.32*p);
          context.lineWidth=2;context.strokeStyle=i%2?effect.color:effect.light;context.strokeRect(-9,-13,18,26);context.restore();
        }
        break;
      case 'arrows':
        for(let i=0;i<count;i++){
          const x=(i-(count-1)/2)*13,y=-42+56*p+i*3;
          ray(x-14,y-22,x,y,2.4);context.strokeStyle=effect.light;ray(x-8,y-2,x,y,1.6);ray(x,y,x+1,y-8,1.6);context.strokeStyle=effect.color;
        }
        break;
      case 'bolt':
        for(let i=0;i<count;i++){
          const x=i*10-r*.3;context.beginPath();context.moveTo(x-13,-r-32);context.lineTo(x+2,-r*.5);
          context.lineTo(x-7,-r*.2);context.lineTo(x+11,r*.32);context.lineTo(x+5,r*.72);
          context.strokeStyle=i===0?effect.light:effect.color;context.lineWidth=Math.max(1,4*(1-p));context.stroke();
        }
        break;
      case 'spikes':
        for(let i=0;i<count;i++){
          const a=i*2*Math.PI/count+.22*p;
          ray(Math.cos(a)*r*.24,Math.sin(a)*r*.24,Math.cos(a)*r,Math.sin(a)*r,2+2*(1-p));
        }
        break;
      case 'stride':
        for(let i=0;i<count;i++){
          const x=(i-(count-1)/2)*15+20*p;
          ray(x-r*.7,15+i*5,x-r*.15,15+i*5,3);
        }
        ring(r,1.4,Math.PI*.13,Math.PI*.88);
        break;
      case 'embers':
        ring(r,2.2,.4,5.7);context.strokeStyle=effect.light;ring(r*.63,1.1);
        break;
    }
    const sparks=Math.min(15,count*3+3);
    for(let i=0;i<sparks;i++){
      const a=i*2.39996;
      const distance=r*(.65+(i%4)*.18);
      context.fillStyle=i%3?effect.color:effect.light;
      context.beginPath();context.arc(Math.cos(a)*distance,Math.sin(a)*distance-(effect.shape==='embers'?p*30:0),Math.max(.8,(2.8-i%3)*(1-p)),0,Math.PI*2);context.fill();
    }
  }

  function paint(time){
    frame=null;
    const ratio=Math.min(devicePixelRatio||1,2);
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const pixelsWidth=Math.round(width*ratio),pixelsHeight=Math.round(height*ratio);
    if(canvas.width!==pixelsWidth||canvas.height!==pixelsHeight){
      canvas.width=pixelsWidth;canvas.height=pixelsHeight;
    }
    context.setTransform(ratio,0,0,ratio,0,0);
    context.clearRect(0,0,width,height);
    const viewport=seatGroup.getBoundingClientRect();
    context.save();
    context.beginPath();context.rect(viewport.left,viewport.top,viewport.width,viewport.height);context.clip();
    for(let index=animations.length-1;index>=0;index--){
      const animation=animations[index];
      const progress=Math.max(0,(time-animation.start)/animation.duration);
      if(progress>=1){animations.splice(index,1);continue;}
      const {effect,source,target}=animation;
      const travel=effect.travel&&Math.hypot(target.x-source.x,target.y-source.y)>16;
      const arrive=travel ? .34 : 0;
      context.save();
      if(progress<arrive){
        const t=progress/arrive;
        context.globalAlpha=.64;
        context.strokeStyle=effect.light;
        ray(source.x+(target.x-source.x)*Math.max(0,t-.2),source.y+(target.y-source.y)*Math.max(0,t-.2),source.x+(target.x-source.x)*t,source.y+(target.y-source.y)*t,3);
      }else{
        const p=(progress-arrive)/(1-arrive);
        context.translate(target.x,target.y);
        context.globalAlpha=Math.min(1,.25+p*4)*(1-p)**.65;
        if(effect.shape==='sweep')context.rotate(Math.atan2(target.y-source.y,target.x-source.x)+.5);
        paintMotif(effect,p);
      }
      context.restore();
    }
    context.restore();
    if(animations.length)frame=requestAnimationFrame(paint);
  }

  return {
    play(action){
      const effect=CARD_EFFECTS[action.as]||CARD_EFFECTS[action.card.k];
      if(!effect)return;
      playSound(effect);
      if(reduceMotion.matches||!context||document.hidden)return;
      const {source,targets}=anchors(action,effect);
      const start=performance.now();
      for(const [index,target] of targets.entries()){
        animations.push({effect,source,target,start:start+index*30,duration:effect.shape==='bolt'?530:660});
      }
      if(frame===null)frame=requestAnimationFrame(paint);
    },
    reset(){
      animations.length=0;
      if(frame!==null){cancelAnimationFrame(frame);frame=null;}
      if(context)context.clearRect(0,0,canvas.width,canvas.height);
    },
  };
}

if(typeof module!=='undefined'&&module.exports)module.exports={CARD_EFFECTS};
