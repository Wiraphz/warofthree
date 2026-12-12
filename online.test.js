'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { createMatchServer } = require('./server');
const { createGame, CARD_IMAGES, D, HEROES } = require('./game');
const { GENERAL_CARDS } = require('./generals');
const { CARD_EFFECTS } = require('./card-effects');
const { readdirSync } = require('node:fs');
const { join } = require('node:path');

async function fixture(t,options={}) {
  const server = createMatchServer({ pause:async()=>{}, counterWindowMs:15, ...options });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base = 'http://127.0.0.1:'+server.address().port;
  return async (path,body,session,options={}) => {
    const headers = {...options.headers};
    if (body) headers['Content-Type']='application/json';
    if (session) headers.Authorization='Bearer '+session.token;
    const response = await fetch(base+'/api/rooms'+path,{headers,method:options.method||(body?'POST':'GET'),body:body?JSON.stringify(body):undefined});
    return { status:response.status, data:response.status===204?null:await response.json(), headers:response.headers };
  };
}

test('Pages can join and watch rooms through a cached cross-origin preflight',async t=>{
  const request=await fixture(t);
  const origin='https://wiraphz.github.io';
  const headers={Origin:origin};
  const created=await request('',{name:'Host',capacity:4,bots:true},null,{headers});
  assert.equal(created.status,201);
  assert.equal(created.headers.get('access-control-allow-origin'),origin);
  const host=created.data;
  const path='/'+host.code;
  assert.equal(host.room.heroOptions.length,3);
  const preflight=await request(path,undefined,null,{method:'OPTIONS',headers:{
    ...headers,'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'authorization,x-room-revision',
  }});
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
  assert.match(preflight.headers.get('access-control-allow-headers'),/X-Room-Revision/i);
  assert.equal(preflight.headers.get('access-control-max-age'),'600');
  const waiting=request(path,undefined,host,{headers:{...headers,'X-Room-Revision':String(host.room.revision)}});
  const guest=await request(path+'/join',{name:'Guest'},null,{headers});
  assert.equal(guest.data.room.heroOptions.length,3);
  assert.equal((await waiting).data.members.length,2);
  const otherOrigin=await request(path,undefined,host,{headers:{Origin:'https://unrelated.example'}});
  assert.equal(otherOrigin.headers.get('access-control-allow-origin'),null);
});

async function selectFromDraft(request,path,session) {
  const {data:view}=await request(path,undefined,session);
  assert.equal(new Set(view.heroOptions).size,3);
  const heroId=view.heroOptions[0];
  const response=await request(path+'/hero',{heroId,draft:view.draft},session);
  assert.equal(response.status,200,response.data.error);
  return {heroId,draft:view.draft};
}

test('four browsers can play in one room with private hands and server-validated prompts',async t=>{
  const request = await fixture(t);
  const created = await request('',{name:'Host',capacity:4,bots:false});
  assert.equal(created.status,201);
  const host = created.data;
  const path = '/'+host.code;
  assert.equal((await request(path+'/start',{},host)).status,409);
  const sessions = [host];
  for(let seat=1;seat<4;seat++){
    const joined = await request(path+'/join',{name:'Player '+seat});
    assert.equal(joined.status,201);
    sessions.push(joined.data);
  }
  assert.equal((await request(path,undefined)).status,401);
  const first=await selectFromDraft(request,path,host);
  assert.equal((await request(path+'/hero',first,sessions[1])).status,409);
  assert.equal((await request(path+'/start',{draft:first.draft},host)).status,409);
  const selections=[first];
  for(const session of sessions.slice(1))selections.push(await selectFromDraft(request,path,session));
  assert.equal((await request(path+'/start',{draft:first.draft},sessions[1])).status,403);
  const started=await request(path+'/start',{draft:first.draft},host);
  assert.equal(started.status,200);
  assert.deepEqual(started.data.match.players.map(p=>p.hero.id),selections.map(p=>p.heroId));
  assert.equal((await request(path+'/join',{name:'Latecomer'})).status,409);
  const playersWhoActed = new Set();
  let rejectedWrongSeat = false;
  let playedCard = false;
  for(let step=0;step<100;step++){
    const views = await Promise.all(sessions.map(async session=>(await request(path,undefined,session)).data));
    for(const [i,view] of views.entries()){
      assert.equal(view.viewer,i);
      for(const player of view.match.players){
        if(player.id===i) assert.equal(player.hand.length,player.handCount);
        else {
          assert.equal(player.hand,undefined);
          if(player.alive&&!view.match.over&&player.role!=='emperor')assert.equal(player.role,null);
        }
      }
    }
    if(views.some(view=>view.match.over))break;
    const index = views.findIndex(view=>view.match.ui.mode!=='idle');
    if(index<0){await delay(2);continue}
    const {ui,players} = views[index].match;
    if(!rejectedWrongSeat){
      const invalid = await request(path+'/action',{type:'end',prompt:ui.id,draft:first.draft},sessions[(index+1)%4]);
      assert.equal(invalid.status,409);
      rejectedWrongSeat = true;
    }
    let action;
    if(ui.mode==='choice') action={type:'choose',choice:Math.max(0,ui.choices.indexOf('ข้าม'))};
    if(ui.mode==='respond') action={type:'pass'};
    if(ui.mode==='select') action={type:'discard',cards:players[index].hand.slice(0,ui.min).map(card=>card.id)};
    if(ui.mode==='play'){
      const card = playedCard?undefined:players[index].hand.find(item=>
        ui.options[item.id]===null&&(['draw2','feast','harvest'].includes(item.k)||['weapon','armor','hoff','hdef'].includes(D[item.k].t)));
      action = card?{type:'use',card:card.id}:{type:'end'};
      if(action.type==='use')playedCard=true;
    }
    const data = {...action,prompt:ui.id,draft:first.draft};
    const response = await request(path+'/action',data,sessions[index]);
    assert.equal(response.status,200,response.data.error);
    assert.equal((await request(path+'/action',data,sessions[index])).status,409);
    playersWhoActed.add(index);
    if(playedCard && playersWhoActed.size===4)break;
  }
  assert.equal(playersWhoActed.size,4);
  assert.ok(playedCard);
});

test('test rooms can fill empty seats with bots',async t=>{
  const request = await fixture(t);
  const {data:host} = await request('',{name:'Tester',capacity:4,bots:true});
  const path='/'+host.code;
  const {heroId,draft}=await selectFromDraft(request,path,host);
  const {status,data} = await request(path+'/start',{draft},host);
  assert.equal(status,200);
  assert.equal(data.match.players.filter(player=>player.bot).length,3);
  assert.equal(data.match.players[0].hero.id,heroId);
});

test('ten seats keep three eligible offers when another player claims an overlapping hero',async t=>{
  const request=await fixture(t);
  const {data:host}=await request('',{name:'Host',capacity:10});
  const path='/'+host.code;
  const sessions=[host];
  for(let seat=1;seat<10;seat++){
    const {data:joined}=await request(path+'/join',{name:'Player '+seat});
    sessions.push(joined);
  }
  const views=await Promise.all(sessions.map(async session=>(await request(path,undefined,session)).data));
  const offers=new Map();
  for(const [seat,view] of views.entries()){
    assert.equal(new Set(view.heroOptions).size,3);
    assert.ok(view.members.every(member=>member.heroOptions===undefined));
    for(const id of view.heroOptions){
      if(!offers.has(id))offers.set(id,[]);
      offers.get(id).push(seat);
    }
  }
  const [claimed,seats]=[...offers].find(([,owners])=>owners.length>1);
  const [winner,other]=seats;
  assert.equal((await request(path+'/hero',{heroId:claimed,draft:1},sessions[winner])).status,200);
  assert.equal((await request(path+'/hero',{heroId:claimed,draft:1},sessions[other])).status,409);
  const {data:replaced}=await request(path,undefined,sessions[other]);
  assert.equal(new Set(replaced.heroOptions).size,3);
  assert.ok(!replaced.heroOptions.includes(claimed));
  assert.ok(views[other].heroOptions.filter(id=>id!==claimed).every(id=>replaced.heroOptions.includes(id)));
});

test('an online rematch opens a fresh required draft without changing the room',async t=>{
  const request=await fixture(t,{turnTimeout:2,counterWindowMs:2});
  const {data:host}=await request('',{name:'Host',capacity:4,bots:true});
  const path='/'+host.code;
  const first=await selectFromDraft(request,path,host);
  assert.equal((await request(path+'/rematch',{draft:first.draft},host)).status,409);
  assert.equal((await request(path+'/start',{draft:first.draft},host)).status,200);
  let ended=false;
  for(let i=0;i<240;i++){
    if((await request(path,undefined,host)).data.match.over){ended=true;break;}
    await delay(15);
  }
  assert.ok(ended);
  const reset=await request(path+'/rematch',{draft:first.draft},host);
  assert.equal(reset.status,200);
  assert.equal(reset.data.code,host.code);
  assert.equal(reset.data.draft,first.draft+1);
  assert.equal(reset.data.members[0].heroId,undefined);
  assert.equal(reset.data.ready,false);
  assert.equal(new Set(reset.data.heroOptions).size,3);
  assert.equal((await request(path+'/hero',first,host)).status,409);
  assert.equal((await request(path+'/start',{draft:reset.data.draft},host)).status,409);
  const second=await selectFromDraft(request,path,host);
  assert.equal((await request(path+'/start',{draft:second.draft},host)).status,200);
  assert.equal((await request(path+'/action',{type:'end',prompt:1,draft:first.draft},host)).status,409);
});

test('a waiting room snapshot is sent as soon as another seat joins',async t=>{
  const request=await fixture(t);
  const {data:host}=await request('',{name:'Host',capacity:4});
  const path='/'+host.code;
  const {data:before}=await request(path,undefined,host);
  const waiting=request(path+'?since='+before.revision,undefined,host);
  await delay(10);
  await request(path+'/join',{name:'Guest'});
  const {data:after}=await waiting;
  assert.ok(after.revision>before.revision);
  assert.equal(after.members.length,2);
});

test('replacing an equipped weapon discards the old card and updates the latest discard',async()=>{
  const game = createGame({pause:async()=>{}});
  game.start(4,['h8','h9','h11','h17'].map((heroId,id)=>({name:'Seat '+id,heroId})));
  const state = game.state;
  const emperor = state.cur;
  const weapons = state.deck.filter(card=>D[card.k].t==='weapon').slice(0,2);
  if(weapons.length<2) {
    for(const player of state.players){
      for(const card of [...player.hand]){
        if(weapons.length===2)break;
        if(D[card.k].t==='weapon'){
          player.hand.splice(player.hand.indexOf(card),1);
          weapons.push(card);
        }
      }
    }
  }
  state.deck=state.deck.filter(card=>!weapons.includes(card));
  emperor.hand.push(...weapons);
  const waitForPlay=async()=>{
    for(let n=0;n<50;n++){
      const prompt=game.promptFor(emperor.id);
      if(prompt.mode==='play')return prompt;
      await delay(1);
    }
    assert.fail('The emperor did not reach a play prompt');
  };
  assert.equal(state.lastDiscard,null);
  let prompt=await waitForPlay();
  assert.ok(game.act(emperor.id,{type:'use',card:weapons[0].id,prompt:prompt.id}));
  prompt=await waitForPlay();
  assert.equal(emperor.eq.weapon, weapons[0]);
  assert.equal(state.lastDiscard,null);
  assert.ok(game.act(emperor.id,{type:'use',card:weapons[1].id,prompt:prompt.id}));
  await waitForPlay();
  assert.equal(emperor.eq.weapon,weapons[1]);
  assert.equal(state.discard.at(-1),weapons[0]);
  assert.equal(state.lastDiscard,weapons[0]);
  assert.equal(state.discard.filter(card=>card===weapons[0]).length,1);
  assert.ok(!emperor.hand.includes(weapons[1]));
});

function controlledGame(options={}){
  const game=createGame({pause:async()=>{},...options});
  game.start(4,['h8','h9','h11','h17'].map((heroId,id)=>({name:'Seat '+id,heroId})));
  return game;
}

function giveCard(state,player,kind){
  for(const pile of [state.deck,...state.players.map(p=>p.hand)]){
    const index=pile.findIndex(c=>c.k===kind);
    if(index<0)continue;
    const [card]=pile.splice(index,1);
    player.hand.push(card);
    return card;
  }
  assert.fail('Missing test card '+kind);
}

async function waitForPrompt(game,player,mode){
  for(let n=0;n<50;n++){
    const prompt=game.promptFor(player.id);
    if(prompt.mode===mode)return prompt;
    await delay(1);
  }
  assert.fail('Expected a '+mode+' prompt');
}

test('medicine works off-turn on self or others and cannot be spent twice or on full HP',async()=>{
  const game=controlledGame();
  const state=game.state;
  const current=state.cur;
  const [healer,patient]=state.players.filter(p=>p!==current);
  const selfCard=giveCard(state,healer,'heal');
  // Give the healer a distinct second medicine.
  healer.hand.splice(healer.hand.indexOf(selfCard),1);
  const otherCard=giveCard(state,healer,'heal');
  healer.hand.push(selfCard);
  const play=await waitForPrompt(game,current,'play');
  assert.equal(game.act(healer.id,{type:'heal',card:selfCard.id,target:healer.id}),false);
  healer.hp-=2;
  patient.hp--;
  assert.ok(game.act(healer.id,{type:'heal',card:selfCard.id,target:healer.id}));
  assert.equal(healer.hp,healer.max-1);
  assert.equal(game.act(healer.id,{type:'heal',card:selfCard.id,target:healer.id}),false);
  assert.ok(game.act(healer.id,{type:'heal',card:otherCard.id,target:patient.id}));
  assert.equal(patient.hp,patient.max);
  assert.equal(state.discard.at(-1),otherCard);
  assert.equal(game.promptFor(current.id).id,play.id);
});

test('another player can revive a dying character without consuming the pending responder card',async()=>{
  const game=controlledGame();
  const state=game.state;
  const attacker=state.cur;
  const patient=state.players[(attacker.id+1)%4];
  const healer=state.players.find(p=>p!==attacker&&p!==patient);
  const attack=giveCard(state,attacker,'slash');
  const spare=giveCard(state,attacker,'heal');
  attacker.hand.splice(attacker.hand.indexOf(spare),1);
  const rescue=giveCard(state,healer,'heal');
  attacker.hand.push(spare);
  const play=await waitForPrompt(game,attacker,'play');
  for(let n=patient.hand.length-1;n>=0;n--){
    if(patient.hand[n].k==='dodge')state.deck.unshift(patient.hand.splice(n,1)[0]);
  }
  patient.hp=1;
  assert.ok(game.act(attacker.id,{type:'use',card:attack.id,target:patient.id,prompt:play.id}));
  const response=await waitForPrompt(game,attacker,'respond');
  assert.equal(patient.hp,0);
  assert.deepEqual(response.cards.includes(spare.id),true);
  assert.ok(game.act(healer.id,{type:'heal',card:rescue.id,target:patient.id}));
  assert.equal(patient.hp,1);
  assert.equal(game.act(attacker.id,{type:'respond',card:spare.id,prompt:response.id}),false);
  await waitForPrompt(game,attacker,'play');
  assert.ok(patient.alive);
  assert.ok(attacker.hand.includes(spare));
  assert.ok(!healer.hand.includes(rescue));
});

test('an attack and its dodge both publish card actions, with dodge on top of the discard pile',async()=>{
  const game=controlledGame();
  const state=game.state;
  const attacker=state.cur;
  const defender=state.players[(attacker.id+1)%4];
  const attack=giveCard(state,attacker,'slash');
  const dodge=giveCard(state,defender,'dodge');
  const hp=defender.hp;
  const play=await waitForPrompt(game,attacker,'play');
  assert.ok(game.act(attacker.id,{type:'use',card:attack.id,target:defender.id,prompt:play.id}));
  const reply=await waitForPrompt(game,defender,'respond');
  assert.equal(state.discard.at(-1),attack);
  assert.ok(state.resolving.has(attack));
  assert.ok(game.act(defender.id,{type:'respond',card:dodge.id,prompt:reply.id}));
  await waitForPrompt(game,attacker,'play');
  assert.equal(defender.hp,hp);
  assert.ok(!defender.hand.includes(dodge));
  assert.equal(state.discard.at(-1),dodge);
  assert.equal(state.lastDiscard,dodge);
  assert.ok(!state.resolving.has(attack));
  assert.deepEqual(state.cardActions.map(({type,actor,target,as,card})=>[type,actor,target,as,card.id]),[
    ['play',attacker.id,defender.id,'slash',attack.id],
    ['respond',defender.id,attacker.id,'dodge',dodge.id],
  ]);
});

test('harvest reveals one card per living seat and wraps from the source in turn order',async()=>{
  const originalRandom=Math.random;
  let game;
  try {
    Math.random=()=>0;
    game=controlledGame();
  } finally {
    Math.random=originalRandom;
  }
  const state=game.state;
  const actor=state.cur;
  assert.equal(actor.id,3);
  state.players[1].alive=false;
  const harvest=giveCard(state,actor,'harvest');
  const play=await waitForPrompt(game,actor,'play');
  for(const player of state.players){
    for(const card of [...player.hand]){
      if(card.k==='nullify')state.deck.unshift(player.hand.splice(player.hand.indexOf(card),1)[0]);
    }
  }
  const order=[actor,state.players[0],state.players[2]];
  assert.ok(game.act(actor.id,{type:'use',card:harvest.id,prompt:play.id}));
  const chosen=[];
  for(const [step,player] of order.entries()){
    const prompt=await waitForPrompt(game,player,'choice');
    assert.equal(state.harvest.source,actor.id);
    assert.equal(state.harvest.picker,player.id);
    assert.equal(state.harvest.cards.length,order.length-step);
    assert.equal(game.promptFor(state.players[1].id).mode,'idle');
    const card=state.harvest.cards.at(-1);
    assert.ok(game.act(player.id,{type:'choose',choice:state.harvest.cards.length-1,prompt:prompt.id}));
    chosen.push([player,card]);
  }
  await waitForPrompt(game,actor,'play');
  assert.equal(state.harvest,null);
  assert.equal(new Set(chosen.map(([,card])=>card.id)).size,3);
  for(const [player,card] of chosen)assert.ok(player.hand.includes(card));
});

test('a shared counter window accepts off-turn cards, rejects stale clicks, and can be countered',async()=>{
  const game=controlledGame({counterWindowMs:300});
  const state=game.state;
  const actor=state.cur;
  const [one,two]=state.players.filter(p=>p!==actor);
  const trick=giveCard(state,actor,'draw2');
  const first=giveCard(state,one,'nullify');
  one.hand.splice(one.hand.indexOf(first),1);
  const second=giveCard(state,two,'nullify');
  one.hand.push(first);
  // Keep the fixture to two responses so the original effect can resolve immediately.
  for(const player of state.players){
    for(const card of [...player.hand]){
      if(card.k==='nullify'&&card!==first&&card!==second)state.deck.unshift(player.hand.splice(player.hand.indexOf(card),1)[0]);
    }
  }
  const play=await waitForPrompt(game,actor,'play');
  const size=actor.hand.length;
  assert.equal(game.act(one.id,{type:'nullify',card:first.id,window:0}),false);
  assert.ok(game.act(actor.id,{type:'use',card:trick.id,prompt:play.id}));
  const waitCounter=async predicate=>{
    for(let i=0;i<100;i++){
      if(predicate(state.counter))return state.counter;
      await delay(1);
    }
    assert.fail('Expected a shared counter update');
  };
  const original=await waitCounter(c=>c?.open);
  assert.deepEqual([original.source,original.kind,original.target],[actor.id,'draw2',actor.id]);
  for(const player of state.players)assert.equal(game.promptFor(player.id).mode,'idle');
  assert.equal(game.act(two.id,{type:'nullify',card:first.id,window:original.id}),false);
  assert.ok(game.act(one.id,{type:'nullify',card:first.id,window:original.id}));
  const retry=await waitCounter(c=>c?.open&&c.id!==original.id);
  assert.equal(retry.cancelled,true);
  assert.equal(retry.lastBy,one.id);
  assert.equal(game.act(two.id,{type:'nullify',card:second.id,window:original.id}),false);
  assert.ok(game.act(two.id,{type:'nullify',card:second.id,window:retry.id}));
  await waitForPrompt(game,actor,'play');
  assert.equal(state.counter.cancelled,false);
  assert.equal(state.counter.lastBy,two.id);
  assert.equal(actor.hand.length,size+1);
  assert.ok(state.discard.includes(first)&&state.discard.includes(second));
});

test('the WARPIC deck has one image per card type and conserves all 105 cards',async()=>{
  const files = readdirSync(join(__dirname,'images','cards'));
  assert.deepEqual(Object.values(CARD_IMAGES).sort(),files.sort());
  const game = createGame({automated:true});
  for(let i=0;i<35;i++){
    await game.start(4+i%7,[]);
    const state = game.state;
    const cards = [...state.deck,...state.discard,...state.players.flatMap(player=>[
      ...player.hand,...player.judge,...Object.values(player.eq).filter(Boolean),
    ])];
    assert.equal(cards.length,105);
    assert.equal(new Set(cards.map(card=>card.id)).size,105);
    assert.deepEqual([...new Set(cards.map(card=>card.k))].sort(),Object.keys(CARD_IMAGES).sort());
  }
});

test('the gallery keeps every supplied general card and the playable generals map to the displayed names',()=>{
  const files=readdirSync(join(__dirname,'images','generals'));
  assert.equal(GENERAL_CARDS.length,139);
  assert.deepEqual(GENERAL_CARDS.map(card=>card.file).sort(),files.sort());
  for(const [index,card] of GENERAL_CARDS.entries()){
    assert.equal(card.index,index);
    assert.ok(card.skills.length>0);
    assert.ok(card.skills.every(skill=>skill.title&&/\p{Script=Thai}/u.test(skill.thai)));
  }
  assert.equal(new Set(HEROES.map(hero=>hero.art)).size,27);
  assert.ok(HEROES.every(hero=>hero.n===GENERAL_CARDS[hero.art].name));
});

test('all 29 card types have distinct animation and sound settings',()=>{
  const effects=Object.values(CARD_EFFECTS);
  assert.deepEqual(Object.keys(CARD_EFFECTS).sort(),Object.keys(CARD_IMAGES).sort());
  assert.equal(new Set(effects.map(effect=>JSON.stringify(effect))).size,29);
  assert.ok(effects.every(effect=>effect.shape&&effect.color&&effect.notes.length>=3));
});
