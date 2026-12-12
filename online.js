'use strict';

let roomSession;
let roomRevision = -1;
let roomBusy = false;
let roomDeadline;
let roomWatch;
let roomOrigin = '';
function sessionKey() {
  return 'warofthree-room'+(roomOrigin?'@'+roomOrigin:'');
}

async function latestOrigin() {
  if (!ON_PROJECT_PAGES) return '';
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(),6000);
  try {
    const response = await fetch('online-server.json?t='+Date.now(),{
      cache:'no-store',redirect:'error',signal:controller.signal,
    });
    if (!response.ok) throw Error();
    const {origin} = await response.json();
    const url = new URL(origin);
    if (url.protocol!=='https:' || url.origin!==origin) throw Error();
    return origin;
  } finally {
    clearTimeout(timer);
  }
}

function showLobby() {
  $('#over').style.display = 'none';
  $('#setup').style.display = 'flex';
  const invite = new URLSearchParams(location.search).get('room') || '';
  $('#setupBox').innerHTML = `<h1>สามก๊กออนไลน์</h1><button type="button" onclick="showGeneralGallery()">คลังการ์ดขุนพล</button>
    <p><label>ชื่อผู้เล่น <input id="nickname" maxlength="24" autocomplete="nickname"></label></p>
    <form id="join-room">
      <label>รหัสห้อง <input id="room-code" maxlength="6" required autocomplete="off"></label>
      <button>เข้าห้อง</button>
    </form>
    <form id="create-room">
      <p><label>จำนวนที่นั่ง <select id="room-size">${[4,5,6,7,8,9,10].map(n=>`<option>${n}</option>`).join('')}</select></label></p>
      <p><label><input id="room-bots" type="checkbox"> เติมที่ว่างด้วยบอทสำหรับทดสอบ</label></p>
      <button>สร้างห้อง</button> <a href="index.html">ทดสอบออฟไลน์</a>
    </form>
    <p id="room-message" role="status"></p>`;
  $('#room-code').value = /^[A-Z0-9]{6}$/.test(invite) ? invite : '';
  $('#join-room').onsubmit = event => {
    event.preventDefault();
    const code = $('#room-code').value.trim().toUpperCase();
    openRoom('/'+code+'/join',{name:$('#nickname').value});
  };
  $('#create-room').onsubmit = event => {
    event.preventDefault();
    openRoom('',{name:$('#nickname').value,capacity:Number($('#room-size').value),bots:$('#room-bots').checked});
  };
}

async function roomRequest(path,body,session=roomSession,watch) {
  const headers = {};
  if (session) headers.Authorization = 'Bearer '+session.token;
  if (body) headers['Content-Type'] = 'application/json';
  if (watch) headers['X-Room-Revision'] = String(roomRevision);
  const controller = watch || new AbortController();
  const timeout = setTimeout(()=>controller.abort(new DOMException('หมดเวลารอเซิร์ฟเวอร์','TimeoutError')),watch?22000:12000);
  try {
    const response = await fetch(roomOrigin+'/api/rooms'+path,{
      method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,
      redirect:'error',signal:controller.signal,
    });
    if(response.status===204)return null;
    const data = await response.json();
    if (!response.ok) {
      const error = new Error(data.error);
      error.status = response.status;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

function roomMessage(text) {
  const element = G?.over ? $('#rematch-status') : $('#room-message') || $('#match-status');
  if (element) element.textContent = text;
}

async function openRoom(path, body) {
  await lobbyReady;
  if (roomBusy || roomSession) return;
  roomBusy = true;
  try {
    roomMessage('กำลังเชื่อมต่อ…');
    if (!roomOrigin) roomOrigin = await latestOrigin();
    let result;
    try {
      result = await roomRequest(path,body,null);
    } catch (error) {
      if (error.status || !ON_PROJECT_PAGES) throw error;
      const updated = await latestOrigin();
      if (updated===roomOrigin) throw error;
      roomOrigin = updated;
      result = await roomRequest(path,body,null);
    }
    const {room,...session} = result;
    roomSession = session;
    try { sessionStorage.setItem(sessionKey(),JSON.stringify(roomSession)); } catch {}
    roomRevision = -1;
    if(room)applyRoom(room,session);
    else await refreshRoom();
  } catch (error) {
    roomMessage(error.status?error.message:'ติดต่อเซิร์ฟเวอร์เกมไม่ได้ ลองอีกครั้ง');
  } finally {
    roomBusy = false;
  }
}

function leaveRoom(notify=true) {
  const session=roomSession;
  if(notify&&session)roomRequest('/'+session.code+'/leave',{},session).catch(()=>{});
  roomSession = undefined;
  roomWatch?.abort();
  roomRevision = -1;
  roomDeadline = undefined;
  medicineId = null;
  $('#side').classList.remove('info-open');
  resetCardActions();
  G = undefined;
  try { sessionStorage.removeItem(sessionKey()); } catch {}
  showLobby();
}

function showWaitingRoom(room) {
  const selected = room.members.find(p=>p.id===room.viewer).heroId;
  const heroes=room.heroOptions.map(id=>HEROES.find(hero=>hero.id===id));
  const readyCount=room.members.filter(p=>p.heroId).length;
  $('#over').style.display='none';
  $('#setup').style.display='flex';
  $('#setupBox').innerHTML = `<h1>ห้อง ${room.code}</h1>
    <button type="button" onclick="showGeneralGallery()">คลังการ์ดขุนพล</button>
    <button id="invite-link">คัดลอกลิงก์เข้าห้อง</button>
    <p>${room.members.length} / ${room.capacity} ผู้เล่น${room.bots?' · เติมที่ว่างด้วยบอท':''}</p>
    <ul>${room.members.map(p=>`<li>${p.name}${p.id===0?' · เจ้าของห้อง':''}${p.heroId?' · '+HEROES.find(h=>h.id===p.heroId).n:''}</li>`).join('')}</ul>
    <h2>เลือกขุนพล 1 จาก 3</h2>
    <div class="pick3" id="room-hero">${heroes.map(hero=>heroOptionHTML(hero,`roomCommand('hero',{heroId:'${hero.id}',draft:${room.draft}})`,hero.id===selected)).join('')}</div>
    <p>${readyCount} / ${room.members.length} คนเลือกแล้ว</p>
    ${room.host?`<button id="start-room" ${room.ready?'':'disabled'}>เริ่มเกม</button>`:'<p>รอเจ้าของห้องเริ่มเกม</p>'}
    <button onclick="leaveRoom()">กลับ</button>
    <p id="room-message" role="status"></p>`;
  if (room.host) $('#start-room').onclick = () => roomCommand('start',{draft:room.draft});
  $('#invite-link').onclick = async () => {
    const link = new URL(location.href);
    link.searchParams.set('room',room.code);
    try {
      await navigator.clipboard.writeText(link.href);
      roomMessage('คัดลอกลิงก์แล้ว');
    } catch {
      roomMessage(link.href);
    }
  };
}

function applyRoom(room,session) {
  if (session!==roomSession || room.revision<=roomRevision) return;
  roomRevision = room.revision;
  if (!room.match) {
    if(G){
      resetCardActions();
      medicineId=null;
      $('#side').classList.remove('info-open');
      roomDeadline=undefined;
      G=undefined;
    }
    showWaitingRoom(room);
    return;
  }
  const match = room.match;
  if(match.counter?.open)match.counter.deadline=Date.now()+Math.max(0,match.counter.deadline-match.serverTime);
  const hand = match.players[room.viewer].hand;
  const ui = match.ui;
  ui.picked = [];
  if (ui.id && ui.id===G?.ui.id) {
    ui.sel = hand.find(card=>card.id===G.ui.sel?.id);
    ui.as = ui.sel?.k;
    ui.picked = hand.filter(card=>G.ui.picked.some(old=>old.id===card.id)).slice(0,ui.max);
  }
  if (ui.mode==='respond') ui.filter = card=>ui.cards.includes(card.id);
  G = {...match,ui,human:match.players[room.viewer],cur:match.players[match.current],draft:room.draft,isHost:room.host};
  roomDeadline = match.deadline;
  $('#setup').style.display = 'none';
  render();
  showClock();
}

function showClock() {
  const status = $('#match-status');
  if (!status || !roomDeadline) return;
  status.textContent = ' · '+Math.max(0,Math.ceil((roomDeadline-Date.now())/1000))+' วินาที';
}

async function refreshRoom(watch=false) {
  const session = roomSession;
  if (!session) return false;
  const controller=watch?new AbortController():null;
  if(controller)roomWatch=controller;
  try {
    const room = await roomRequest('/'+session.code,undefined,session,controller);
    if(room)applyRoom(room,session);
    showClock();
    return true;
  } catch (error) {
    if (session!==roomSession||error.name==='AbortError') return false;
    if (error.status===401 || error.status===404) leaveRoom(false);
    roomMessage(error.status?error.message:'กำลังเชื่อมต่อใหม่…');
    return false;
  } finally {
    if(roomWatch===controller)roomWatch=null;
  }
}

async function roomCommand(command,body) {
  const session = roomSession;
  if (!session || roomBusy) return;
  roomBusy = true;
  try {
    applyRoom(await roomRequest('/'+session.code+'/'+command,body,session),session);
  } catch (error) {
    if (session===roomSession) roomMessage(error.status?error.message:'กำลังเชื่อมต่อใหม่…');
  } finally {
    roomBusy = false;
  }
}

function sendMatchAction(action) {
  return roomCommand('action',{...action,draft:G.draft});
}

async function startLobby() {
  showLobby();
  roomMessage('กำลังตรวจสอบเซิร์ฟเวอร์…');
  try {
    roomOrigin = await latestOrigin();
    try { roomSession = JSON.parse(sessionStorage.getItem(sessionKey())); } catch {}
    roomMessage('');
  } catch {
    roomMessage('โหลดที่อยู่เซิร์ฟเวอร์ไม่ได้ กดสร้างห้องหรือเข้าห้องเพื่อลองอีกครั้ง');
  }
  setInterval(showClock,250);
  async function pollRoom() {
    const connected=await refreshRoom(true);
    setTimeout(pollRoom,connected?0:750);
  }
  pollRoom();
}
const lobbyReady = ONLINE ? startLobby() : null;
