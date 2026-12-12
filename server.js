'use strict';

const http = require('node:http');
const { randomInt, randomBytes } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { gzip } = require('node:zlib');
const { createGame, HEROES, CARD_IMAGES } = require('./game');
const { GENERAL_CARDS } = require('./generals');

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ...['generals.js','game.js','card-effects.js','client.js','general-gallery.js','online.js'].map(file => ['/'+file,[file,'text/javascript; charset=utf-8']]),
  ...['','thumbs/'].flatMap(prefix=>[
    ...Object.values(CARD_IMAGES).map(file=>[prefix+'cards/',file]),
    ...GENERAL_CARDS.map(card=>[prefix+'generals/',card.file]),
  ].map(([directory,file])=>['/images/'+directory+encodeURIComponent(file),[join('images',directory,file),'image/webp']])),
]);
const pagesOrigin = 'https://wiraphz.github.io';
const roomRoute = /^\/api\/rooms\/([A-Z0-9]{6})(?:\/(join|leave|hero|start|rematch|action))?$/;
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomLifetime = 4 * 60 * 60 * 1000;
const inputWindow = 60_000;

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readBody(req) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 4096) throw new RequestError(413, 'ข้อมูลยาวเกินไป');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {}
  throw new RequestError(400, 'ข้อมูลคำขอไม่ถูกต้อง');
}

function playerName(value) {
  const name = typeof value === 'string' ? value.normalize('NFC').trim() : '';
  if (!/^[\p{L}\p{M}\p{N} _.\-]{1,24}$/u.test(name)) {
    throw new RequestError(400, 'ชื่อใช้ตัวอักษร ตัวเลข เว้นวรรค จุด ขีด และขีดล่างได้ 1–24 ตัว');
  }
  return name;
}

function createMatchServer({ turnTimeout = inputWindow, pause, counterWindowMs } = {}) {
  const rooms = new Map();

  function publish(room){
    room.revision++;
    for(const ready of room.watchers)ready();
  }

  function waitForUpdate(room,res){
    return new Promise(resolve=>{
      const ready=()=>{
        room.watchers.delete(ready);
        clearTimeout(timer);
        res.off('close',ready);
        resolve();
      };
      const timer=setTimeout(ready,15_000);
      room.watchers.add(ready);
      res.once('close',ready);
    });
  }

  function hostOf(room){
    return room.members.find(member=>!member.left);
  }

  function updateHeroOffers(room){
    const claimed=new Set(room.members.map(member=>member.heroId).filter(Boolean));
    for(const member of room.members){
      const available=HEROES.map(hero=>hero.id).filter(id=>!claimed.has(id)||id===member.heroId);
      member.heroOptions=(member.heroOptions||[]).filter(id=>available.includes(id));
      const unoffered=available.filter(id=>!member.heroOptions.includes(id));
      while(member.heroOptions.length<3){
        member.heroOptions.push(unoffered.splice(randomInt(unoffered.length),1)[0]);
      }
    }
  }

  function canStart(room){
    return !room.game&&(room.bots||room.members.length===room.capacity)&&room.members.every(member=>member.heroId);
  }

  function addMember(room, name) {
    const player = { id:room.members.length, name, token:randomBytes(24).toString('hex') };
    room.members.push(player);
    updateHeroOffers(room);
    publish(room);
    return { code:room.code, token:player.token, room:roomView(room,player) };
  }

  function begin(room) {
    room.game = createGame({ pause, counterWindowMs, onChange(state) {
      publish(room);
      const id = state.ui.id;
      if (room.prompt === id) return;
      clearTimeout(room.timer);
      room.prompt = id;
      if (!id) {
        room.deadline = null;
        return;
      }
      room.deadline = Date.now() + turnTimeout;
      room.timer = setTimeout(() => room.game.expire(id), turnTimeout);
      room.timer.unref();
    }});
    room.game.start(room.capacity, room.members).catch(error => {
      console.error('Match stopped:', error);
      clearTimeout(room.timer);
      room.game.state.over = 'error';
      room.game.state.ui = { mode:'idle' };
      publish(room);
    });
  }

  function roomView(room, member) {
    const base = { code:room.code, revision:room.revision, draft:room.draft, viewer:member.id, capacity:room.capacity, bots:room.bots,
      members:room.members.filter(p=>!p.left).map(({ id,name,heroId })=>({id,name,heroId})), host:hostOf(room)===member };
    if (!room.game) return {...base,heroOptions:member.heroOptions,ready:canStart(room)};
    const g = room.game.state;
    const viewer = g.players[member.id];
    const ui = room.game.promptFor(member.id);
    return { ...base, match:{
      players:g.players.map(p=>({
        id:p.id, name:p.name, hero:p.hero, hp:p.hp, max:p.max, alive:p.alive,
        human:p===viewer, bot:!p.human, eq:p.eq, judge:p.judge, handCount:p.hand.length,
        hand:p===viewer?p.hand:undefined,
        role:p===viewer||p.role==='emperor'||!p.alive||g.over?p.role:null,
        distance:p!==viewer&&viewer.alive&&p.alive?room.game.dist(viewer,p):null,
      })),
      current:g.cur?.id, round:g.round, deckCount:g.deck.length, discardCount:g.discard.length,
      lastDiscard:g.lastDiscard, cardActions:g.cardActions, counter:g.counter, harvest:g.harvest, serverTime:Date.now(),
      log:g.log, over:g.over, ui, deadline:ui.id?room.deadline:null,
    }};
  }

  const server = http.createServer(async (req,res) => {
    const url = new URL(req.url,'http://localhost');
    function json(status, data) {
      const body = Buffer.from(JSON.stringify(data));
      res.statusCode=status;
      res.setHeader('Content-Type','application/json; charset=utf-8');
      res.setHeader('Cache-Control','no-store');
      res.appendHeader('Vary','Accept-Encoding');
      if(body.length>=1024&&/(?:^|,)\s*gzip\s*(?!;\s*q=0(?:\.0*)?\s*(?:,|$))(?=;|,|$)/i.test(req.headers['accept-encoding']||'')){
        gzip(body,{level:3},(error,result)=>{
          if(res.destroyed)return;
          if(!error)res.setHeader('Content-Encoding','gzip');
          res.end(error?body:result);
        });
        return;
      }
      res.end(body);
    }
    try {
      const route = roomRoute.exec(url.pathname);
      if(url.pathname==='/api/rooms'||route){
        res.setHeader('Vary','Origin');
        if(req.headers.origin===pagesOrigin){
          res.setHeader('Access-Control-Allow-Origin',pagesOrigin);
          if(req.method==='OPTIONS'){
            res.setHeader('Access-Control-Allow-Methods','GET, POST');
            res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, X-Room-Revision');
            res.setHeader('Access-Control-Max-Age','600');
            res.writeHead(204).end();
            return;
          }
        }
      }
      if(req.method==='GET'&&url.pathname==='/healthz'){json(200,{service:'WAROFTHREE'});return;}
      const asset = assets.get(url.pathname);
      if (req.method==='GET' && asset) {
        const [file,type] = asset;
        const content = await readFile(join(__dirname,file));
        res.writeHead(200,{'Content-Type':type,'Cache-Control':type==='image/webp'?'public, max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'});
        res.end(content);
        return;
      }
      if (req.method==='POST' && url.pathname==='/api/rooms') {
        const body = await readBody(req);
        const { capacity } = body;
        if (!Number.isInteger(capacity)||capacity<4||capacity>10) throw new RequestError(400,'ห้องต้องมี 4–10 ที่นั่ง');
        const name = playerName(body.name);
        if (rooms.size>=100) throw new RequestError(503,'ห้องเต็มบนเซิร์ฟเวอร์');
        let code;
        do { code = Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join(''); } while (rooms.has(code));
        const room = { code, capacity, bots:body.bots===true, members:[], revision:0, draft:1, watchers:new Set(), lastSeen:Date.now() };
        rooms.set(code,room);
        json(201,addMember(room,name));
        return;
      }

      const room = route && rooms.get(route[1]);
      if (!room) throw new RequestError(404,'ไม่พบห้อง');
      const command = route[2];
      if (req.method==='POST' && command==='join') {
        const body = await readBody(req);
        if (room.game || room.members.length>=room.capacity) throw new RequestError(409,'ห้องเต็มหรือเริ่มเกมแล้ว');
        room.lastSeen = Date.now();
        json(201,addMember(room,playerName(body.name)));
        return;
      }
      const token = req.headers.authorization;
      const member = room.members.find(p=>!p.left&&token==='Bearer '+p.token);
      if (!member) throw new RequestError(401,'เซสชันห้องหมดอายุ');
      room.lastSeen = Date.now();
      if (req.method==='GET' && !command) {
        const seen=req.headers['x-room-revision'];
        if((seen??url.searchParams.get('since'))===String(room.revision))await waitForUpdate(room,res);
        if(res.destroyed)return;
        if(member.left||!room.members.includes(member))throw new RequestError(401,'เซสชันห้องหมดอายุ');
        if(seen===String(room.revision)){
          res.writeHead(204,{'Cache-Control':'no-store'}).end();
          return;
        }
        json(200,roomView(room,member));
        return;
      }
      if (req.method!=='POST') throw new RequestError(405,'คำขอนี้ใช้ไม่ได้');
      const body = await readBody(req);
      if (command==='leave') {
        if (!room.game) {
          room.members.splice(member.id,1);
          room.members.forEach((p,id)=>{p.id=id});
          updateHeroOffers(room);
          publish(room);
          if(!room.members.length)rooms.delete(room.code);
        } else if (room.game.state.over) {
          member.left=true;
          publish(room);
          if(!hostOf(room))rooms.delete(room.code);
        }
        json(200,{});
        return;
      } else if (command==='hero') {
        if (room.game||body.draft!==room.draft) throw new RequestError(409,'ชุดขุนพลนี้หมดอายุแล้ว');
        if (!member.heroOptions.includes(body.heroId)) throw new RequestError(409,'เลือกขุนพลจากสามตัวที่สุ่มให้ในรอบนี้');
        member.heroId=body.heroId;
        updateHeroOffers(room);
        publish(room);
      } else if (command==='start') {
        if (hostOf(room)!==member) throw new RequestError(403,'เจ้าของห้องเท่านั้นที่เริ่มเกมได้');
        if (body.draft!==room.draft||!canStart(room)) throw new RequestError(409,'รอให้ผู้เล่นทุกคนเลือกขุนพล');
        begin(room);
      } else if (command==='rematch') {
        if (hostOf(room)!==member) throw new RequestError(403,'เจ้าของห้องเท่านั้นที่เปิดรอบใหม่ได้');
        if (body.draft!==room.draft||!room.game?.state.over) throw new RequestError(409,'ยังเปิดรอบใหม่ไม่ได้');
        clearTimeout(room.timer);
        room.game=null;
        room.prompt=undefined;
        room.deadline=null;
        room.draft++;
        room.members=room.members.filter(p=>!p.left);
        room.members.forEach((p,id)=>{p.id=id;p.heroId=undefined;p.heroOptions=[];});
        updateHeroOffers(room);
        publish(room);
      } else if (command==='action') {
        if (body.draft!==room.draft||!room.game||!room.game.act(member.id,body)) throw new RequestError(409,'คำสั่งนี้ใช้ไม่ได้ในจังหวะปัจจุบัน');
      } else throw new RequestError(404,'ไม่พบคำสั่ง');
      json(200,roomView(room,member));
    } catch (error) {
      if (!error.status) console.error(error);
      json(error.status||500,{ error:error.status?error.message:'เซิร์ฟเวอร์ขัดข้อง' });
    }
  });
  const cleanup = setInterval(() => {
    for (const [code,room] of rooms) {
      if (Date.now()-room.lastSeen<=roomLifetime) continue;
      if (room.game && !room.game.state.over) continue;
      clearTimeout(room.timer);
      rooms.delete(code);
    }
  },60_000);
  cleanup.unref();
  server.once('close',()=> {
    clearInterval(cleanup);
    for (const room of rooms.values()) clearTimeout(room.timer);
  });
  return server;
}

if (require.main===module) {
  const host = process.env.WAROFTHREE_HOST || '127.0.0.1';
  const port = Number(process.env.WAROFTHREE_PORT || process.env.PORT || 3000);
  createMatchServer().listen(port,host,()=>console.log('WAROFTHREE http://'+host+':'+port));
}

module.exports = { createMatchServer };
