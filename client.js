const $=s=>document.querySelector(s);
const AUTO=location.hash==='#auto';
const STATIC_HOST=location.hostname.toLowerCase().endsWith('.github.io')||location.protocol==='file:';
const ON_PROJECT_PAGES=location.hostname.toLowerCase()==='wiraphz.github.io'&&location.pathname.startsWith('/warofthree/');
const PAGES_API_ORIGIN='https://d942c1e006e728.app.lhr.life';
const ONLINE_API=ON_PROJECT_PAGES?PAGES_API_ORIGIN:'';
const ONLINE=(!STATIC_HOST||Boolean(ONLINE_API))&&new URLSearchParams(location.search).has('online');
const cardEffects=createCardEffects($('#card-effect-layer'),$('#effect-sound'),$('#seats'));
let G;
let medicineId=null;
let lastCardActionId=null;
let cardActionTimer=null;
const cardActionQueue=[];
const game=createGame({automated:AUTO,onChange(state){
  if(AUTO)return;
  G={...state,human:state.players[0]};
  render();
}});
const targets=(p,k)=>ONLINE?(G.ui.options?.[G.ui.sel?.id]||[]).map(id=>G.players[id]):game.targets(p,k);
const dist=(a,b)=>ONLINE?b.distance:game.dist(a,b);
const canUseNoTarget=(p,k)=>game.canUseNoTarget(p,k);
const isSlash=(p,c)=>c.k==='slash';
const canReceiveMedicine=p=>p.alive&&p.hp<p.max;

function chooseMedicine(id){
  const card=G.human.hand.find(c=>c.k==='heal'&&(id==null||id===c.id));
  if(!card||!G.human.alive||G.over||!G.players.some(canReceiveMedicine))return;
  medicineId=card.id;
  render();
}

function cancelMedicine(){
  medicineId=null;
  render();
}

function deliverMedicine(target){
  const action={type:'heal',card:medicineId,target};
  cancelMedicine();
  if(ONLINE)sendMatchAction(action);
  else game.act(G.human.id,action);
}

function resolveUI(value){
  const u=G.ui;
  const action=u.mode==='play'?(value.type==='use'?{type:'use',card:value.card.id,target:value.target?.id}:{type:value.type})
    :u.mode==='respond'?(value?{type:'respond',card:value.id}:{type:'pass'})
    :u.mode==='choice'?{type:'choose',choice:value}
    :{type:'discard',cards:value.map(card=>card.id)};
  action.prompt=u.id;
  if(ONLINE)sendMatchAction(action);
  else game.act(0,action);
}
function playAs(p,c){return G.ui.asSlash?(isSlash(p,c)?'slash':null):c.k}
function playable(p,c){if(ONLINE)return Object.hasOwn(G.ui.options||{},c.id);
const as=playAs(p,c);if(!as)return false;const t=targets(p,as);return t?t.length>0:canUseNoTarget(p,as)}
function clickCard(id){const u=G.ui,p=G.human,c=p.hand.find(x=>x.id==id);if(!c)return;
if(c.k==='nullify'&&G.counter?.open&&p.alive&&!G.over){
  const action={type:'nullify',card:c.id,window:G.counter.id};
  if(ONLINE)sendMatchAction(action);
  else game.act(p.id,action);
  return;
}
if(u.mode==='respond'&&medicineId===null&&u.filter(c)){resolveUI(c);return}
if(c.k==='heal'&&(u.mode!=='select'||medicineId!==null)&&G.players.some(canReceiveMedicine)){
  chooseMedicine(c.id);return;
}
if(medicineId!==null)return;
if(u.mode==='respond'){if(u.filter(c))resolveUI(c);return}
if(u.mode==='select'){const i=u.picked.indexOf(c);i>=0?u.picked.splice(i,1):u.picked.length<u.max&&u.picked.push(c);render();return}
if(u.mode!=='play'||!playable(p,c))return;const as=playAs(p,c);
if(ONLINE?Array.isArray(u.options[c.id]):targets(p,as)){u.sel=c;u.as=as;render()}else resolveUI({type:'use',card:c,as})}
function clickSeat(id){
  const u=G.ui,t=G.players[id];
  if(medicineId!==null){
    if(canReceiveMedicine(t))deliverMedicine(id);
    return;
  }
  if(u.mode==='play'&&u.sel){
    if(targets(G.human,u.as).includes(t))resolveUI({type:'use',card:u.sel,target:t,as:u.as});
    return;
  }
  showHero(id);
}

// --- render ---
function factionHTML(h){return `<span class="faction" data-faction="${h.k}">${h.k==='อิสระ'?'อิสระ':h.k+'ก๊ก'}</span>`}
function skillList(hero){
  return `<ul class="skill-list">${skillText(hero.id).split('\n').map(line=>{
    const split=line.indexOf(' · ');
    const name=split<0?line:line.slice(0,split);
    const description=split<0?'':line.slice(split+3);
    return `<li><strong>${name}</strong>${description?`<div>${description}</div>`:''}</li>`;
  }).join('')}</ul>`;
}
function showHero(id){
  const hero=G?.players[id]?.hero;
  if(!hero)return;
  $('#hero-detail-title').textContent=hero.n;
  $('#hero-detail-meta').innerHTML=`${factionHTML(hero)} · ${hero.hp} HP พื้นฐาน`;
  $('#hero-detail-skills').innerHTML=skillList(hero);
  const source=$('#hero-source-card');
  source.hidden=!generalArt(hero);
  source.onclick=()=>showGeneralCard(hero.art);
  const dialog=$('#hero-details');
  if(!dialog.open)dialog.showModal();
}
function showEquipment(slot){
  const card=G?.human.eq[slot];
  if(!card)return;
  const type={weapon:'อาวุธ',armor:'เกราะ',hdef:'ม้าป้องกัน',hoff:'ม้าบุก'}[slot];
  const artwork=$('#equipment-art');
  artwork.src=cardImagePath(card,true);
  artwork.alt=cardName(card);
  $('#equipment-title').textContent=cardName(card);
  $('#equipment-meta').textContent=`${type} · ${card.suit}${NUM(card.num)}`;
  $('#equipment-effect').textContent=D[card.k].d;
  const dialog=$('#equipment-details');
  if(!dialog.open)dialog.showModal();
}
function seatCards(cards,label,zone,inspect=false){
  if(!cards.length)return '';
  return `<div class="seat-cards" role="group" aria-label="${label}">${cards.map(card=>{
    const name=cardName(card),rank=`${card.suit}${NUM(card.num)}`,definition=D[card.k];
    const title=`${name} ${rank} · ${definition.d}`;
    const art=`<img src="${cardImagePath(card)}" alt="${inspect?'':name}" draggable="false">
      <span class="seat-card-rank ${RED(card.suit)?'red':''}">${rank}</span>`;
    return inspect
      ?`<button type="button" class="seat-card ${zone}" title="${title}" aria-label="ดูความสามารถของ${name}" onclick="event.stopPropagation();showEquipment('${definition.t}')">${art}</button>`
      :`<span class="seat-card ${zone}" title="${title}">${art}</span>`;
  }).join('')}</div>`;
}
function seatHTML(p){const show=p.role==='emperor'||!p.alive||p.human||G.over,[rn,rc]=show?ROLE[p.role]:['?','#666'],u=G.ui;
const tg=medicineId===null&&u.mode==='play'&&u.sel&&targets(G.human,u.as).includes(p);
const healing=medicineId!==null&&canReceiveMedicine(p);
return `<div class="seat ${G.cur===p?'cur':''} ${p.alive?'':'dead'} ${tg?'tg':''} ${healing?'heal-target':''} ${p.human?'me':''}" onclick="clickSeat(${p.id})">
<span class="role" style="background:${rc}">${rn}</span>${p.human?' (คุณ)':''}${G.human.alive&&p!==G.human&&p.alive?` <small>ระยะ ${dist(G.human,p)}</small>`:''}
<div class="seat-hero"><div class="hn">${p.hero.n}</div><button type="button" class="hero-info" aria-label="ดูสกิลของ${p.hero.n}" onclick="event.stopPropagation();showHero(${p.id})">ดูสกิล</button></div><div class="kd">${ONLINE?p.name+(p.bot?' (บอท)':'')+' · ':''}${factionHTML(p.hero)}</div>
${generalArt(p.hero)?`<img class="hero-portrait" src="${generalArt(p.hero)}" alt="" draggable="false">`:''}
<div class="hp">${'❤'.repeat(Math.max(0,p.hp))}${'♡'.repeat(Math.max(0,p.max-Math.max(0,p.hp)))}</div>
${healing?`<button type="button" class="heal-seat-button" onclick="event.stopPropagation();deliverMedicine(${p.id})">ให้ยา</button>`:''}
<div>🂠 ${p.handCount??p.hand.length} ใบ</div>
${seatCards(EQ.map(slot=>p.eq[slot]).filter(Boolean),'อุปกรณ์ที่สวมอยู่','equipped',p.human)}
${seatCards(p.judge,'อุบายที่ติดตัว','attached')}</div>`}
const cardImagePath=(card,full=false)=>`images/${full?'':'thumbs/'}cards/${encodeURIComponent(CARD_IMAGES[card.k])}`;
function cardHTML(c,cls){const d=D[c.k],src=cardImagePath(c);
const equipped=d.t==='weapon'?G.human.eq.weapon:null;
const replacement=equipped?` · ใส่แล้วทิ้ง ${cardName(equipped)}`:'';
return `<button type="button" class="card t-${d.t} ${cls}" onclick="clickCard(${c.id})" title="${d.n} · ${d.d}${replacement}">
<img class="card-art" src="${src}" alt="" draggable="false">
<span class="cs ${RED(c.suit)?'r':''}">${c.suit}${NUM(c.num)}</span><span class="cn">${cardName(c)}</span></button>`}
function renderDiscard(){
  const panel=$('#discard-latest'),card=G.lastDiscard;
  const count=G.discardCount??G.discard.length;
  const key=`${card?.id??'empty'}:${count}`;
  if(panel.dataset.card===key)return;
  panel.dataset.card=key;
  $('#discard-count').textContent=`${count} ใบ`;
  panel.innerHTML=card?`<img src="${cardImagePath(card)}" alt="" draggable="false">
    <div><div class="kd">ไพ่ที่ทิ้งล่าสุด</div>
    <strong>${cardName(card)}</strong> <span class="discard-rank ${RED(card.suit)?'red':''}">${card.suit}${NUM(card.num)}</span></div>`:
    '<p class="kd">ยังไม่มีไพ่ลงกองทิ้ง</p>';
}
function resetCardActions(){
  cardEffects.reset();
  clearTimeout(cardActionTimer);
  cardActionTimer=null;
  lastCardActionId=null;
  cardActionQueue.length=0;
  const tray=$('#card-actions');
  tray.replaceChildren();
  tray.hidden=true;
}
function actionDescription(action){
  const actor=counterName(action.actor),target=counterName(action.target);
  switch(action.type){
    case 'judge':return `${actor} ตัดสิน`;
    case 'equip':return `${actor} สวมอุปกรณ์`;
    case 'delay':return `${actor} วางใส่ ${target}`;
    case 'heal':return action.actor===action.target?`${actor} รักษาตัวเอง`:`${actor} รักษา ${target}`;
    case 'counter':return `${actor} ยกเลิกอุบายต่อ ${target}`;
    case 'counterBack':return `${actor} คืนผลอุบายต่อ ${target}`;
    case 'respond':return action.as==='dodge'
      ?`${actor} ปัด${target?`การโจมตีของ ${target}`:''}`
      :`${actor} ตอบโต้${target?` ${target}`:''}`;
    default:return target?`${actor} ใช้ใส่ ${target}`:`${actor} ใช้`;
  }
}
function showNextCardAction(){
  const action=cardActionQueue.shift();
  if(!action){cardActionTimer=null;return;}
  const tray=$('#card-actions');
  const entry=document.createElement('div');
  const {card}=action;
  entry.className='card-action';
  entry.dataset.kind=action.as;
  const image=document.createElement('img');
  image.src=cardImagePath(card);
  image.alt='';
  const content=document.createElement('div');
  const title=document.createElement('strong');
  title.textContent=`${D[action.as].n} · ${card.suit}${NUM(card.num)}`;
  const description=document.createElement('div');
  const via=action.as!==card.k?` · จาก ${cardName(card)}`:'';
  description.textContent=actionDescription(action)+via;
  content.append(title,description);
  entry.append(image,content);
  tray.prepend(entry);
  if(tray.children.length>2)tray.lastElementChild.remove();
  tray.hidden=false;
  cardEffects.play(action);
  cardActionTimer=setTimeout(showNextCardAction,cardActionQueue.length>2?140:310);
}
function renderCardActions(){
  const actions=G.cardActions||[];
  if(lastCardActionId===null){
    lastCardActionId=actions.at(-3)?.id??0;
  }
  const incoming=actions.filter(action=>action.id>lastCardActionId);
  if(!incoming.length)return;
  lastCardActionId=incoming.at(-1).id;
  cardActionQueue.push(...incoming);
  if(cardActionTimer===null)showNextCardAction();
}
function counterName(id){
  const player=G.players[id];
  if(!player)return '';
  return ONLINE?`${player.name} (${player.hero.n})`:player.name;
}
function showCounterClock(){
  const clock=$('#counter-clock');
  if(clock&&G?.counter?.open)clock.textContent=`${Math.max(0,Math.ceil((G.counter.deadline-Date.now())/1000))} วินาที`;
}
function renderCounter(){
  const panel=$('#counter-panel'),effect=G.counter;
  panel.hidden=!effect||(!effect.open&&effect.kind==='harvest'&&!!G.harvest);
  if(panel.hidden)return;
  const from=counterName(effect.source),to=counterName(effect.target),kind=D[effect.kind].n;
  const detail=effect.judging
    ?`${kind}${from?` ที่ ${from} วางไว้`:''} กำลังตัดสินที่ ${to}`
    :`${from} ใช้ ${kind} ${effect.helpful?'ให้':'ใส่'} ${to}`;
  const status=effect.lastBy===null
    ?(effect.open?'':'การ์ดมีผล')
    :`${counterName(effect.lastBy)} ใช้ล้าง · ${effect.cancelled?'ยกเลิกผล':'คืนผล'}`;
  panel.dataset.cancelled=String(effect.cancelled);
  panel.innerHTML=`<img src="${cardImagePath({k:effect.kind})}" alt="">
    <div><strong>${detail}</strong>${status?`<div class="counter-status">${status}</div>`:''}</div>
    ${effect.open?'<span id="counter-clock" class="counter-clock"></span>':''}`;
  showCounterClock();
}
function choosingHarvest(){
  return G.harvest?.picker===G.human.id&&G.ui.mode==='choice';
}
function toggleGameInfo(open){
  const container=$('#side');
  container.classList.toggle('info-open',open);
  const button=$('#game-info-button');
  button?.setAttribute('aria-expanded',String(open));
  if(open)container.querySelector('.mobile-info').focus();
  else button?.focus();
}
function renderHarvest(){
  const panel=$('#harvest-panel'),harvest=G.harvest;
  panel.hidden=!harvest;
  if(!harvest){delete panel.dataset.cards;return;}
  const choose=choosingHarvest();
  const key=`${harvest.source}:${harvest.picker}:${choose}:${harvest.cards.map(c=>c.id).join(',')}`;
  if(panel.dataset.cards===key)return;
  panel.dataset.cards=key;
  $('#harvest-turn').textContent=choose?'ถึงตาคุณ เลือก 1 ใบ':`${counterName(harvest.picker)} กำลังเลือก`;
  $('#harvest-cards').innerHTML=harvest.cards.map((card,index)=>{
    const rank=`${card.suit}${NUM(card.num)}`;
    const label=`${cardName(card)} ${rank}`;
    const contents=`<img src="${cardImagePath(card)}" alt="" draggable="false"><span>${label}</span>`;
    return choose
      ?`<button type="button" class="harvest-card" title="${D[card.k].d}" onclick="resolveUI(${index})">${contents}</button>`
      :`<div class="harvest-card" title="${D[card.k].d}">${contents}</div>`;
  }).join('');
}
function renderLog(){
  if(!G||!$('#log-panel').open)return;
  const log=$('#log');
  log.innerHTML=G.log.map(([text,style])=>`<div class="${style}">${text}</div>`).join('');
  log.scrollTop=log.scrollHeight;
}
function render(){if(AUTO||!G)return;const u=G.ui,p=G.human;
const medicineReady=p.alive&&!G.over&&p.hand.some(c=>c.k==='heal')&&G.players.some(canReceiveMedicine);
if(!medicineReady||!p.hand.some(c=>c.id===medicineId))medicineId=null;
$('#seats').innerHTML=G.players.map(seatHTML).join('');
const hand=$('#hand'),handPosition=hand.scrollLeft;
hand.innerHTML=p.hand.map(c=>{let cls='';
if(u.mode==='play')cls=u.sel===c?'pick':playable(p,c)?'ok':'dim';
else if(u.mode==='respond')cls=u.filter(c)?'ok':'dim';else if(u.mode==='select')cls=u.picked.includes(c)?'pick':'';
if(c.k==='heal'&&medicineReady&&u.mode!=='select')cls=c.id===medicineId?'pick':'ok';
if(c.id===medicineId)cls='pick';
return cardHTML(c,cls)}).join('')||'<i style="color:#8a7660">ไม่มีการ์ดในมือ</i>';
hand.scrollLeft=handPosition;
let b='';
if(u.mode==='play'){b=`<span id="msg">${u.sel?'เลือกเป้าหมาย (ที่นั่งเรืองแดง)':'เฟสเล่นของคุณ'}</span>`;
if(u.sel)b+=`<button onclick="G.ui.sel=null;render()">ยกเลิก</button>`;
if(u.skill)b+=`<button onclick="resolveUI({type:'skill'})">${u.skill}</button>`;
b+=`<button onclick="resolveUI({type:'end'})">จบเทิร์น</button>`}
else if(u.mode==='respond')b=`<span id="msg">${u.text}</span><button onclick="resolveUI(null)">ไม่ใช้</button>`;
else if(u.mode==='choice')b=choosingHarvest()?'':`<span id="msg">${u.text}</span>`+u.choices.map((label,i)=>`<button onclick="resolveUI(${i})">${label}</button>`).join('');
else if(u.mode==='select'){const n=u.picked.length;b=`<span id="msg">${u.text} (${n})</span><button ${n<u.min||n>u.max?'disabled':''} onclick="resolveUI(G.ui.picked)">ยืนยัน</button>`+(u.cancel?`<button onclick="resolveUI(null)">ยกเลิก</button>`:'')}
else b=`<span id="msg" style="color:#c9b08a">${G.over?'จบเกม':p.alive?'รอผู้เล่นอื่น…':'คุณตายแล้ว — กำลังดูต่อ'}</span>`;
if(medicineId!==null)b+=`<div class="medicine-controls"><span>เลือกผู้รับยาที่กรอบเขียว</span><button onclick="cancelMedicine()">ยกเลิกยา</button></div>`;
else if(medicineReady)b+=`<button class="medicine-button" onclick="chooseMedicine()">ใช้ยา</button>`;
$('#bar').innerHTML=b+`<button style="float:right" onclick="$('#rules').style.display='flex'">กติกา</button>
<button type="button" class="mobile-info" id="game-info-button" aria-controls="side" aria-expanded="${$('#side').classList.contains('info-open')}" onclick="toggleGameInfo(true)">ข้อมูลเกม</button>`+(ONLINE?`<span id="match-status" role="status"></span>`:'');
$('#me').innerHTML=`<b>${p.hero.n}</b> <span class="role" style="background:${ROLE[p.role][1]}">${ROLE[p.role][0]}</span><br>${factionHTML(p.hero)}<h2 class="own-skill-heading">สกิลของคุณ</h2>${skillList(p.hero)}<small>สำรับ ${G.deckCount??G.deck.length} · รอบ ${G.round}</small>`;
renderDiscard();
renderCounter();
renderCardActions();
renderHarvest();
renderLog();
if(G.over){const W={emperor:'จักรพรรดิและขุนนางภักดีชนะ!',rebel:'กบฏชนะ!',spy:'ไส้ศึกชนะ!',draw:'เกมเสมอ',error:'ห้องหยุดทำงาน'}[G.over];
const won=G.over==='emperor'?['emperor','loyal'].includes(p.role):p.role===G.over;
const replay=ONLINE
  ?(G.isHost?`<button onclick="roomCommand('rematch',{draft:G.draft})">เล่นรอบใหม่</button>`:'<p>รอเจ้าของห้องเปิดรอบใหม่</p>')
  :`<button onclick="pickHero(${G.players.length})">เล่นใหม่</button>`;
$('#overBox').innerHTML=`<h1>${W}</h1><p>${G.over==='draw'||G.over==='error'?'':won?'🎉 คุณชนะ':'คุณแพ้'}</p>${replay}${ONLINE?'<button onclick="leaveRoom()">ออกจากห้อง</button><p id="rematch-status" role="status"></p>':''}`;$('#over').style.display='flex'}}

// --- setup ---
function setup(){$('#over').style.display='none';$('#setup').style.display='flex';
$('#setupBox').innerHTML=`<h1>สามก๊ก: ศึกชิงบัลลังก์</h1>
<button onclick="openOnline()">เล่นออนไลน์</button>
${ONLINE_API?'<button onclick="showOnlineServerForm()">ใช้เซิร์ฟเวอร์อื่น</button>':''}
<button onclick="showGeneralGallery()">คลังการ์ดขุนพล</button><p>เล่นกับบอท</p>${[4,5,6,7,8,9,10].map(n=>`<button onclick="pickHero(${n})">${n} คน</button>`).join('')}`}
function openOnline(){
  if(!STATIC_HOST||ONLINE_API){location.href='?online';return;}
  showOnlineServerForm();
}
function showOnlineServerForm(){
  $('#setupBox').innerHTML=`<h1>เล่นออนไลน์</h1>
    <p>ใส่ลิงก์ HTTPS ของเซิร์ฟเวอร์ WAROFTHREE เพื่อสร้างหรือเข้าร่วมห้อง</p>
    <form id="hosted-server-form">
      <label>ลิงก์เซิร์ฟเวอร์เกม <input id="hosted-server" type="url" placeholder="https://" required></label>
      <button>ไปที่ห้องออนไลน์</button>
    </form>
    <p id="hosted-error" role="status"></p><button onclick="setup()">กลับ</button>`;
  const field=$('#hosted-server');
  try {field.value=localStorage.getItem('warofthree-online-server')||'';} catch {}
  $('#hosted-server-form').onsubmit=event=>{
    event.preventDefault();
    let destination;
    try {
      destination=new URL(field.value);
      if(destination.protocol!=='https:'||destination.username||destination.password||destination.origin===location.origin)throw Error();
    } catch {
      $('#hosted-error').textContent='ใส่ลิงก์ HTTPS ของเซิร์ฟเวอร์ WAROFTHREE';
      return;
    }
    try {localStorage.setItem('warofthree-online-server',destination.origin);} catch {}
    destination.searchParams.set('online','');
    const invite=new URLSearchParams(location.search).get('room');
    if(invite&&/^[A-Z0-9]{6}$/.test(invite))destination.searchParams.set('room',invite);
    location.href=destination.href;
  };
}
function heroOptionHTML(hero,action,selected=null){
  const selection=selected===null?'':` aria-pressed="${selected}"`;
  return `<button type="button" class="hero"${selection} onclick="${action}">
    <img class="hero-portrait" src="${generalArt(hero)}" alt=""><b>${hero.n}</b>
    <small>${factionHTML(hero)} · ❤ ${hero.hp}</small>
    <span class="skill">${skillText(hero.id).replaceAll('\n','<br>')}</span>
  </button>`;
}
function pickHero(n){
  $('#over').style.display='none';
  $('#setup').style.display='flex';
  const opts=shuffle([...HEROES]).slice(0,3);
  $('#setupBox').innerHTML=`<h1>เลือกขุนพล 1 จาก 3</h1><div class="pick3">${opts.map(hero=>heroOptionHTML(hero,`start(${n},'${hero.id}')`)).join('')}</div>
    <button onclick="setup()">กลับ</button>`;
}
function start(n,heroId){
  medicineId=null;
  $('#side').classList.remove('info-open');
  resetCardActions();
  $('#setup').style.display='none';
  return game.start(n,[{name:'คุณ',heroId}]);
}
async function selfTest(games=50){
  const sim=createGame({automated:true});
  const counts={};
  for(let i=0;i<games;i++){
    const winner=await sim.start(4+i%7,[]);
    counts[winner]=(counts[winner]||0)+1;
  }
  return counts;
}
if(!AUTO&&!ONLINE){
  setup();
  if(STATIC_HOST&&new URLSearchParams(location.search).has('online'))openOnline();
}
if(!AUTO)setInterval(showCounterClock,200);
