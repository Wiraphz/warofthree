'use strict';
const SUITS=['♠','♥','♣','♦'],RED=s=>s==='♥'||s==='♦',NUM=n=>({1:'A',11:'J',12:'Q',13:'K'}[n]||n);
const ROLE={emperor:['จักรพรรดิ','#d32f2f'],loyal:['ภักดี','#e0b000'],rebel:['กบฏ','#2e9d4a'],spy:['ไส้ศึก','#1e88e5']};
const ROLES={4:[1,1,1,1],5:[1,1,2,1],6:[1,1,3,1],7:[1,2,3,1],8:[1,2,4,1],9:[1,3,4,1],10:[1,3,4,2]};
const EQ=['weapon','armor','hdef','hoff'];
const D={
slash:{n:'ตี',c:'斩',t:'basic',d:'โจมตีคนในระยะ เทิร์นละครั้ง ไม่ปัด = เสียเลือด 1'},
dodge:{n:'ปัด',c:'挡',t:'basic',d:'ใช้ตอบโต้การตี/ตีหมู่ทิ้งdoge'},
heal:{n:'ยา',c:'药',t:'basic',d:'ใช้ได้ทุกเทิร์น ฟื้น 1 HP ให้ตัวเองหรือผู้เล่นคนอื่นที่เลือดไม่เต็ม รวมถึงคนใกล้ตาย'},
steal:{n:'ขโมย',c:'掠',t:'trick',d:'เอาการ์ด 1 ใบของคนระยะ 1'},
raze:{n:'เผาเสบียง',c:'焚',t:'trick',d:'ทิ้งการ์ด 1 ใบของใครก็ได้'},
draw2:{n:'จั่ว2',c:'募',t:'trick',d:'จั่ว 2 ใบ'},
arrows:{n:'ตีหมู่ทิ้งdoge',c:'箭',t:'trick',d:'ผู้เล่นอื่นทุกคนต้องปัด ไม่งั้นเสียเลือด 1'},
horde:{n:'ตีหมู่ทิ้งโจมตี',c:'蛮',t:'trick',d:'ผู้เล่นอื่นทุกคนต้องลงตี ไม่งั้นเสียเลือด 1'},
duel:{n:'ดวล',c:'斗',t:'trick',d:'ผลัดกันลงตี ใครลงไม่ได้เสียเลือด 1'},
nullify:{n:'ล้าง',c:'破',t:'trick',d:'ยกเลิกผลการ์ดอุบายต่อผู้เล่นหนึ่งคน หรือตอบโต้การ์ดล้าง'},
feast:{n:'ฮีลทั้งวง',c:'宴',t:'trick',d:'ทุกคนฟื้นเลือด 1'},
harvest:{n:'เก็บเกี่ยวยุ้งฉาง',c:'获',t:'trick',d:'เปิดไพ่เท่าจำนวนผู้เล่นที่ยังอยู่ คนลงเลือกก่อน แล้ววนตามลำดับเทิร์น เลือกคนละ 1 ใบ'},
borrow:{n:'ยืมมือตี',c:'借',t:'trick',d:'ผู้ถืออาวุธเลือกทิ้งอาวุธ หรือให้คุณจั่ว 1 ใบ'},
jail:{n:'ใบ้',c:'囚',t:'delay',d:'วางใส่คนอื่น ตัดสินไม่ใช่ ♥ = ข้ามเฟสเล่น'},
bolt:{n:'อสนีบาต',c:'雷',t:'delay',d:'วางที่ตัวเอง ตัดสิน ♠2-9 เสียเลือด 3 ไม่งั้นส่งต่อ'},
xbow:{n:'หน้าไม้กล',c:'弩',t:'weapon',r:1,d:'ระยะ 1 · ตีได้ไม่จำกัด'},
blade:{n:'เจาะเกราะ',c:'剑',t:'weapon',r:2,d:'ระยะ 2 · ตีโดยไม่สนเกราะ'},
spear:{n:'ทวนงู',c:'矛',t:'weapon',r:3,d:'ระยะ 3'},
halberd:{n:'ง้าวทลายทัพ',c:'戟',t:'weapon',r:4,d:'ระยะ 4'},
bow:{n:'ธนูกิเลน',c:'弓',t:'weapon',r:5,d:'ระยะ 5 · ตีโดนที่ระยะ 3 ขึ้นไป จั่ว 1 ใบ'},
twin:{n:'ดาบคู่หยินหยาง',c:'剑',t:'weapon',r:2,d:'ระยะ 2 · ตีโดนแล้วถ้าสองฝ่ายมีเลือดเท่ากัน จั่ว 1 ใบ'},
frost:{n:'ดาบน้ำแข็ง',c:'冰',t:'weapon',r:2,d:'ระยะ 2 · ตีโดนคนที่มีไพ่เกิน HP ให้สุ่มทิ้งไพ่ในมือเขา 1 ใบ'},
dragon:{n:'ง้าวมังกรเขียว',c:'刀',t:'weapon',r:3,d:'ระยะ 3 · ตีถูกปัดขณะคุณมือว่าง จั่ว 1 ใบ'},
axe:{n:'ขวานผ่าศิลา',c:'斧',t:'weapon',r:3,d:'ระยะ 3 · ตีคนที่ HP เต็ม ทำความเสียหายเพิ่ม 1'},
trident:{n:'ทวนสองคม',c:'戟',t:'weapon',r:3,d:'ระยะ 3 · ตีระยะ 2 ขึ้นไปถูกปัด ทิ้งไพ่เพื่อสุ่มทิ้งไพ่เขา 1 ใบ'},
scale:{n:'เกราะเกล็ด',c:'甲',t:'armor',d:'ต้องปัด: ตัดสินได้สีแดง = ปัดให้'},
shield:{n:'โล่หนัง',c:'盾',t:'armor',d:'ตีสีดำไม่มีผล'},
hplus:{n:'ม้าหนี',c:'驹',t:'hdef',d:'คนอื่นมองคุณไกลขึ้น 1'},
hminus:{n:'ม้าบุก',c:'骑',t:'hoff',d:'คุณมองคนอื่นใกล้ลง 1'},
};
const DECK={slash:30,dodge:15,heal:8,steal:5,raze:6,draw2:4,arrows:1,horde:3,duel:3,nullify:4,feast:1,harvest:2,borrow:2,jail:3,bolt:2,xbow:2,blade:1,spear:1,halberd:1,bow:1,twin:1,frost:1,dragon:1,axe:1,trident:1,scale:2,shield:1,hplus:1,hminus:1};
const CARD_IMAGES={
slash:'ตี.webp',dodge:'Doge.webp',heal:'ยา.webp',steal:'ขโมย.webp',
raze:'Burning Bridges.webp',draw2:'จั่ว2.webp',arrows:'ตีหมู่ทิ้งdoge.webp',
horde:'ตีหมู่ทิ้งโจมตี.webp',duel:'Duel.webp',nullify:'ล้าง.webp',
feast:'ฮีลทั้งวง.webp',harvest:'เก็บเกี่ยวยุ้งฉาง.webp',borrow:'ยืมมือตี.webp',
jail:'ใบ้.webp',bolt:'Lightning.webp',xbow:'Zhuge Crossbow.webp',
blade:'เจาะเกราะ.webp',spear:'Serpent Spear.webp',halberd:'Sky Piercing Halberd.webp',
bow:'Kirin Bow.webp',twin:'YinYangSword.webp',frost:'FrostSword.webp',
dragon:'Green Dragon Blade.webp',axe:'Rock Cleaving Axe.webp',trident:'Two-bladed Trident.webp',
scale:'Eight Trigrams Formation.webp',shield:'NioShield.webp',hplus:'ม้าหนี.webp',hminus:'ม้าบุก.webp',
};
const cardName=c=>D[c.k].n;
const HEROES=[
{id:'h0',n:'โจโฉ',en:'Cao Cao',k:'วุย',hp:4,
  skill:'รับการ์ดที่สร้างความเสียหายแก่ตนเอง และขอการ์ดหลบจากขุนพลวุยก๊กเมื่อเป็นจักรพรรดิ'},
{id:'h1',n:'สุมาอี้',en:'Sima Yi',k:'วุย',hp:3,
  skill:'เปลี่ยนผลการตัดสิน และขโมยการ์ดจากผู้สร้างความเสียหายแก่ตน'},
{id:'h2',n:'แฮหัวตุ้น',en:'Xiahou Dun',k:'วุย',hp:4,
  skill:'ตัดสินการ์ดเพื่อตอบโต้ผู้ที่สร้างความเสียหาย'},
{id:'h3',n:'เตียวเลี้ยว',en:'Zhang Liao',k:'วุย',hp:4,
  skill:'ขโมยการ์ดจากผู้เล่นอื่นแทนการจั่วปกติ'},
{id:'h4',n:'เคาทู',en:'Xu Chu',k:'วุย',hp:4,
  skill:'ลดจำนวนการ์ดที่จั่วเพื่อเพิ่มความเสียหายจากการโจมตีและดวล'},
{id:'h5',n:'กุยแก',en:'Guo Jia',k:'วุย',hp:3,
  skill:'รับการ์ดตัดสินของตน และจั่วการ์ดเมื่อได้รับความเสียหาย สามารถแบ่งให้ผู้อื่นได้'},
{id:'h6',n:'เอียนลี',en:'Zhen Ji',k:'วุย',hp:3,
  skill:'ใช้การ์ดดำแทนการหลบ และมีโอกาสจั่วการ์ดเพิ่มต่อเนื่อง'},
{id:'h7',n:'เล่าปี่',en:'Liu Bei',k:'จ๊ก',hp:4,
  skill:'มอบการ์ดให้ผู้อื่นเพื่อฟื้นเลือด และขอการ์ดโจมตีจากขุนพลจ๊กก๊กเมื่อเป็นจักรพรรดิ'},
{id:'h8',n:'กวนอู',en:'Guan Yu',k:'จ๊ก',hp:4,
  skill:'ใช้การ์ดสีแดงแทนการโจมตี'},
{id:'h9',n:'เตียวหุย',en:'Zhang Fei',k:'จ๊ก',hp:4,
  skill:'ใช้การ์ดโจมตีได้ไม่จำกัดจำนวนต่อเทิร์น'},
{id:'h10',n:'จูกัดเหลียง / ขงเบ้ง',en:'Zhuge Liang',k:'จ๊ก',hp:3,
  skill:'จัดเรียงการ์ดบนกองจั่ว และไม่ตกเป็นเป้าหมายของโจมตีหรือดวลเมื่อไม่มีการ์ดในมือ'},
{id:'h11',n:'จูล่ง',en:'Zhao Yun',k:'จ๊ก',hp:4,
  skill:'สลับการ์ดโจมตีกับการ์ดหลบได้'},
{id:'h12',n:'ม้าเฉียว',en:'Ma Chao',k:'จ๊ก',hp:4,
  skill:'ลดระยะทาง และมีโอกาสทำให้การโจมตีไม่สามารถหลบได้'},
{id:'h13',n:'หวงเย่อิง',en:'Huang Yueying',k:'จ๊ก',hp:3,
  skill:'จั่วเพิ่มเมื่อใช้อุบายแบบไม่หน่วงเวลา และไม่ติดข้อจำกัดระยะทางของอุบายบางชนิด'},
{id:'h14',n:'ซุนกวน',en:'Sun Quan',k:'ง่อ',hp:4,
  skill:'ทิ้งการ์ดเพื่อจั่วใหม่ และได้รับประโยชน์เพิ่มเติมเมื่อขุนพลง่อก๊กช่วยรักษาขณะใกล้ตาย'},
{id:'h15',n:'กำเหลง',en:'Gan Ning',k:'ง่อ',hp:4,
  skill:'ใช้การ์ดดำเป็นอุบายทำลายการ์ด'},
{id:'h16',n:'ลิบอง',en:'Lü Meng',k:'ง่อ',hp:4,
  skill:'ไม่ต้องทิ้งการ์ดส่วนเกินหากไม่ได้ใช้การ์ดโจมตีในช่วงเล่นการ์ด'},
{id:'h17',n:'อุยกาย',en:'Huang Gai',k:'ง่อ',hp:4,
  skill:'เสียพลังชีวิต 1 หน่วยเพื่อจั่ว 2 ใบ'},
{id:'h18',n:'จิวยี่',en:'Zhou Yu',k:'ง่อ',hp:3,
  skill:'จั่วเพิ่ม และให้เป้าหมายทายดอกไพ่ หากผิดจะได้รับความเสียหาย'},
{id:'h19',n:'ไต้เกี้ยว',en:'Da Qiao',k:'ง่อ',hp:3,
  skill:'ใช้การ์ดข้าวหลามตัดสร้างอุบายข้ามช่วงเล่น และเบี่ยงการโจมตีไปยังผู้อื่น'},
{id:'h20',n:'ลกชุน',en:'Lu Xun',k:'ง่อ',hp:3,
  skill:'ป้องกันอุบายบางชนิด และจั่วเพิ่มเมื่อสูญเสียการ์ดใบสุดท้ายในมือ'},
{id:'h21',n:'ซุนช่างเซียง',en:'Sun Shangxiang',k:'ง่อ',hp:3,
  skill:'จั่วเมื่อสูญเสียอุปกรณ์ และสามารถฟื้นเลือดร่วมกับขุนพลชาย'},
{id:'h22',n:'ฮัวโต้',en:'Hua Tuo',k:'อิสระ',hp:3,
  skill:'ใช้การ์ดแดงช่วยชีวิตผู้อื่นนอกเทิร์น และทิ้งการ์ดเพื่อรักษา'},
{id:'h23',n:'ลิโป้',en:'Lü Bu',k:'อิสระ',hp:4,
  skill:'คู่ต่อสู้ต้องใช้การ์ดหลบหรือโจมตีเพิ่มในการตอบโต้'},
{id:'h24',n:'เตียวเสี้ยน',en:'Diao Chan',k:'อิสระ',hp:3,
  skill:'บังคับขุนพลชายสองคนให้ดวลกัน และจั่วเพิ่มท้ายเทิร์น'},
{id:'h25',n:'ฮัวหยง',en:'Hua Xiong',k:'อิสระ',hp:6,
  skill:'มีเลือดสูง แต่ผู้ที่สร้างความเสียหายด้วยการโจมตีสีแดงสามารถรับผลประโยชน์'},
{id:'h26',n:'อ้วนสุด',en:'Yuan Shu',k:'อิสระ',hp:4,
  skill:'จั่วการ์ดในช่วงเริ่มเทิร์นจักรพรรดิ ลดขีดจำกัดการ์ดของจักรพรรดิ และดึงเป้าหมายการโจมตีตามเงื่อนไข'}];
const guideCards=typeof module!=='undefined'&&module.exports?require('./generals').GENERAL_CARDS:GENERAL_CARDS;
const heroArtwork=[77,78,79,80,81,82,83,61,62,63,64,65,66,67,69,70,71,72,73,74,75,76,85,86,87,88,136];
for(const [index,hero] of HEROES.entries()){
  hero.art=heroArtwork[index];
  hero.n=guideCards[hero.art].name;
  hero.en=hero.n;
}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const ACTIVE_SKILLS={
  h0:'รวบรวมกำลัง · เปิดไพ่หลังรอดจากความเสียหายจากการ์ดครั้งแรกของเทิร์น เก็บหากประเภทตรงกัน\nคำสั่งรักษาวัง · จักรพรรดิขอวุยก๊กทิ้งไพ่เพื่อให้ตีที่โดนเบาลง 1',
  h1:'ตัดทางถอย · หลังรอดจากความเสียหายครั้งแรกในเทิร์น เลือกทิ้งอุปกรณ์ผู้โจมตี ให้เขาจั่ว 1\nอ่านลาง · ทิ้งไพ่เพื่อเปิดไพ่ตัดสิน 2 ใบแล้วเลือกผล',
  h2:'ตีฝ่าวงล้อม · รอดจากความเสียหายแล้วเลือกตัดสิน แดงจั่ว 1 ดำให้ผู้โจมตีทิ้งไพ่หรือให้คุณจั่ว 2',
  h3:'จู่โจมเสบียง · ช่วงจั่วเลือกจั่ว 1 แล้วสุ่มรับไพ่จากคนในระยะ 1 และส่งไพ่ของคุณให้เขา',
  h4:'เร่งกำลัง · จั่วลด 1 เพื่อให้ตีใบแรกในเทิร์นแรงขึ้น 1',
  h5:'ร่องรอยคำทำนาย · วางไพ่ตัดสินของตนกลับบนกองได้\nพินัยกรรมถึงสหาย · เมื่อรอดจากความเสียหายครั้งแรกในเทิร์น เลือกจั่วไพ่ให้ตนและอีกคน',
  h6:'ม่านราตรี · นอกเทิร์น ทิ้งการ์ดพื้นฐานสีดำแทนปัดได้หนึ่งครั้งต่อเทิร์น\nแสงจันทร์เหนือสายน้ำ · เริ่มเทิร์น เปิดไพ่ 2 ใบ เลือกเก็บสีดำได้ 1 ใบ',
  h7:'รวบรวมพี่น้อง · ตอนเริ่มช่วงเล่น หากเป็นจักรพรรดิ ขอตีจากขุนพลจ๊กก๊กหนึ่งคน ผู้ให้จั่ว 1 ใบ',
  h9:'คำรามเปิดทาง · หากตีใบแรกถูกปัด ใช้ตีเพิ่มได้อีกหนึ่งใบ',
  h10:'แผนสามชั้น · เริ่มเทิร์น ดูไพ่บนกอง 3 ใบ จัดลำดับและเลือกส่งลงล่างได้ 1\nประตูเมืองเปิด · จั่ว 1 ครั้งแรกที่ถูกตีหรือดวลขณะมือว่างในแต่ละเทิร์น',
  h12:'ควบม้าตะลุย · ระยะตีลด 1 หากไม่ได้สวมม้าเร็ว\nกองม้ากดดัน · เป้าหมายตีครั้งแรกที่อยู่ไกลทิ้งการ์ด 1 ใบได้ ถ้าไม่ทิ้งและปัดสำเร็จ ม้าเฉียวจั่ว 1',
  h13:'ต่อยอดกลศึก · จั่ว 2 ใบหลังใช้อุบายทันทีใบที่สองในช่วงเล่น',
  h14:'พันธะง่อก๊ก · เมื่อเป็นจักรพรรดิและรอดจากใกล้ตาย ขุนพลง่อก๊กคนแรกที่ใช้ยาช่วยได้จั่ว 1',
  h16:'ตั้งค่ายเงียบ · ขีดจำกัดมือ +2 หากช่วงเล่นไม่ได้ใช้หรือตอบตี',
  h18:'บัญชาทัพน้ำ · เลือกจั่วเพิ่ม 1 หากเริ่มช่วงจั่วด้วยไพ่ไม่เกินหนึ่งใบ',
  h19:'หลบเข้าแนวคุ้มกัน · ทิ้งอุปกรณ์ที่สวมเพื่อให้ตีครั้งนั้นแรงสูงสุด 1 ได้ครั้งเดียวต่อเทิร์น',
  h20:'ซ่อนเสบียง · ทิ้งไพ่ในมือเพื่อยกเลิกขโมยครั้งแรกในเทิร์น\nจุดค่ายต่อเนื่อง · ตอบด้วยไพ่ใบสุดท้ายในเทิร์นคนอื่นแล้วเลือกจั่ว 1',
  h21:'พลิกคลังอาวุธ · เมื่อเสียอุปกรณ์ที่สวมใบแรกในเทิร์น เลือกจั่ว 1 ใบ หรือจั่ว 2 หากเสียเพราะสวมทับ',
  h22:'ยาฉุกเฉิน · นอกเทิร์น ทิ้งอุบายสีแดงจากมือเพื่อช่วยผู้อื่นที่ใกล้ตาย',
  h23:'ศึกกดดัน · คนที่ปัดตีแรกต้องทิ้งไพ่หรือให้คุณจั่ว เมื่ออีกฝ่ายแพ้ดวลกับคุณ จั่ว 1 ได้ครั้งเดียวต่อเทิร์น',
  h24:'จันทร์หลบเมฆ · เลือกจั่ว 1 เมื่อจบเทิร์นด้วยการ์ดในมือน้อยกว่า HP',
  h25:'ช่องโหว่หน้าแนว · ครั้งแรกในเทิร์นที่รอดจากตีแดง ผู้ใช้ตีเลือกเปิดไพ่ 2 ใบและเก็บ 1 ใบได้',
  h26:'เรียกบรรณาการ · ต้นเทิร์นจักรพรรดิ มอบไพ่ให้เขาเพื่อจั่ว 2 และลดขีดจำกัดมือเขา 1\nตั้งตนขวางทาง · เมื่อมือมากกว่า HP ทิ้งไพ่รับตีแทนผู้อื่นได้ครั้งเดียวต่อเทิร์น',
};
const PLAY_SKILLS={
  h7:['แบ่งเสบียง','เลือกมอบการ์ด 1–2 ใบ หากให้สองใบ ผู้รับที่เลือดไม่เต็มฟื้น 1 HP หรือคุณจั่ว 1 เมื่อผู้รับเลือดเต็ม'],
  h8:['คมง้าวแดง','ใช้อุปกรณ์สีแดงจากมือเป็นตี หากทำความเสียหายให้จั่ว 1'],
  h11:['ทวนฝ่ากระบวนทัพ','ใช้สิทธิ์จากการปัดตีสำเร็จในระยะ เปลี่ยนปัดหนึ่งใบเป็นตี'],
  h13:['เส้นทางลับ','ทิ้งไพ่ 1 ใบ เพิ่มระยะขโมยครั้งถัดไปเป็น 2'],
  h14:['คัดเสบียง','ทิ้งไพ่ 1–2 ใบแล้วจั่วคืน ทิ้งสองสีจั่วเพิ่มอีก 1'],
  h15:['ปล้นใต้ธงดำ','ทิ้งไพ่ดำ ให้เป้าหมายระยะ 1 ทิ้งไพ่จากมือหรืออุปกรณ์ หากทิ้งอุปกรณ์คุณจั่ว 1'],
  h17:['ยอมเจ็บล่อศัตรู','เสีย 1 HP จั่ว 2 ใบ และลดระยะตีครั้งแรกลง 1'],
  h18:['อ่านใจคู่ศึก','ให้เป้าหมายทายสีไพ่บนสุด ทายถูกได้ไพ่ ทายผิดคุณได้และเขาทิ้งไพ่หรือเสีย 1 HP'],
  h19:['สารลวง','ใช้ไพ่ ♦ จากมือเป็นใบ้กับผู้เล่นในระยะ 1'],
  h21:['สัญญาร่วมรบ','ทิ้งอุปกรณ์เพื่อรักษาขุนพลชายระยะ 1 และจั่ว 1'],
  h22:['รักษาตามอาการ','ทิ้งไพ่เพื่อฟื้น 1 HP หากทิ้งโพแดงช่วยคนอื่นให้จั่ว 1'],
  h24:['ยุแยกทัพ','ทิ้งไพ่แล้วขอตีจากขุนพลชายคนแรก หากปฏิเสธ คุณกับขุนพลชายคนที่สองจั่วคนละ 1'],
};
const FEMALE=new Set(['h6','h13','h19','h21','h24']);
function skillText(id){
  const play=PLAY_SKILLS[id];
  return [ACTIVE_SKILLS[id],play?.join(' · ')].filter(Boolean).join('\n')||'รอเพิ่มสกิล';
}
function createGame({automated=false,pause=ms=>new Promise(resolve=>setTimeout(resolve,ms)),onChange=()=>{},counterWindowMs=4000}={}) {
const AUTO=automated;
const sleep=AUTO?()=>Promise.resolve():pause;
const render=()=>onChange(G);
let promptId=0;
let counterId=0;
let pendingCounter=null;
const GAMEOVER={};let G;

function log(t,cls=''){G.log.push([t,cls]);if(G.log.length>150)G.log.shift()}
function cname(c,as){return (as&&as!==c.k?`${D[as].n}(${cardName(c)})`:cardName(c))+` ${c.suit}${NUM(c.num)}`}
function draw(p,n){
  for(let i=0;i<n;i++){
    if(!G.deck.length){
      const recyclable=G.discard.filter(c=>!G.resolving.has(c));
      if(!recyclable.length)return;
      G.discard=G.discard.filter(c=>G.resolving.has(c));
      G.deck=shuffle(recyclable);
    }
    p.hand.push(G.deck.pop());
  }
}
function topCards(n){const hand=[];draw({hand},n);return hand}
function original(c){return c.original||c}
function discardCards(...cards){
  if(!cards.length)return;
  const physicalCards=cards.map(original);
  G.discard.push(...physicalCards);
  G.lastDiscard=physicalCards.at(-1);
}
function cardAction(type,player,c,target=null,as=c.k){
  if(AUTO)return;
  const {id,k,suit,num}=original(c);
  G.cardActions.push({id:++G.cardActionId,type,actor:player.id,target:target?.id??null,as,card:{id,k,suit,num}});
  if(G.cardActions.length>48)G.cardActions.shift();
}
function showCards(hand){log(`ไพ่ที่เปิด: ${hand.map(c=>cname(c)).join(', ')}`)}

async function judge(p){
  const sima=alive().find(t=>t.hero.id==='h1');
  let card;
  if(sima?.hand.length&&sima.simaCycle!==sima.cycle){
    const paid=await pickCard(sima,`อ่านลาง — ทิ้งไพ่เพื่อเลือกผลตัดสินของ ${p.name}?`,sima.hand,null);
    if(paid){
      sima.simaCycle=sima.cycle;
      await discardCard(sima,paid);
      const options=topCards(2);
      if(options.length)showCards(options);
      card=(await pickCard(sima,'เลือกผลตัดสิน',options,0,false))||options[0];
      const unused=options.find(item=>item!==card);
      if(unused)G.deck.unshift(unused);
    }
  }
  card ||= topCards(1)[0];
  if(!card)return null;
  discardCards(card);
  cardAction('judge',p,card);
  log(`${p.name} ตัดสิน: ${cname(card)}`);
  render();
  await sleep(400);
  return card;
}

async function finishJudgment(p,c){
  if(p.alive&&c&&p.hero.id==='h5'&&G.discard.includes(c)&&firstThisTurn(p,'tiandu')&&await confirm(p,'ร่องรอยคำทำนาย — วางไพ่ตัดสินบนกองจั่ว?')){
    G.discard.splice(G.discard.indexOf(c),1);
    G.deck.push(c);
  }
}
const alive=()=>G.players.filter(x=>x.alive);
function others(p){const a=G.players,i=a.indexOf(p),r=[];for(let k=1;k<a.length;k++){const x=a[(i+k)%a.length];if(x.alive)r.push(x)}return r}
const aliveFrom=p=>[p,...others(p)].filter(x=>x.alive);
function dist(a,b){const al=alive(),i=al.indexOf(a),j=al.indexOf(b),n=al.length,cw=(j-i+n)%n;let d=Math.min(cw,n-cw);if(b.eq.hdef)d++;if(a.eq.hoff)d--;return Math.max(1,d)}
const range=p=>p.eq.weapon?D[p.eq.weapon.k].r:1;
const attackDistance=(p,t)=>Math.max(1,dist(p,t)-(p.hero.id==='h12'&&!p.eq.hoff?1:0)-(p.kurou&&p.slashUsed===0?1:0));
const cardsOf=t=>[...t.hand,...EQ.map(s=>t.eq[s]).filter(Boolean)];
const isSlash=(p,c)=>c.k==='slash';
const isDodge=(p,c)=>c.k==='dodge';
const canSlash=p=>p.slashUsed<(p.extraSlash?2:1)||p.eq.weapon?.k==='xbow';
function firstThisTurn(p,key){
  p.triggers ||= {};
  if(p.triggers[key]===G.turnId)return false;
  p.triggers[key]=G.turnId;
  return true;
}

async function choose(p,text,choices,fallback=null){
  if(p.human&&!AUTO)return waitHuman(p,'choice',{text,choices});
  return fallback;
}

async function confirm(p,text,willing=true){
  return await choose(p,text,['ใช้','ข้าม'],willing?0:1)===0;
}

async function pickOne(p,text,items,label,fallback=0,cancel=true){
  if(!items.length)return null;
  const labels=items.map(label);
  if(cancel)labels.push('ข้าม');
  const index=await choose(p,text,labels,fallback);
  return items[index]||null;
}

async function pickCard(p,text,cards,fallback=0,cancel=true){
  const healIds=new Set(p.hand.filter(c=>c.k==='heal').map(c=>c.id));
  const picked=await pickOne(p,text,[...cards],c=>cname(c),fallback,cancel);
  return picked&&healIds.has(picked.id)&&!p.hand.includes(picked)?null:picked;
}
const pickPlayer=(p,text,players,fallback=0,cancel=true)=>pickOne(p,text,players,t=>t.name,fallback,cancel);

async function pickOpponentCard(p,t,text,includeJudgment=false){
  const options=EQ.map(slot=>t.eq[slot]).filter(Boolean);
  if(includeJudgment)options.push(...t.judge);
  if(t.hand.length)options.push('hand');
  const selected=await pickOne(p,text,options,c=>c==='hand'?'สุ่ม 1 ใบจากมือ':cname(c),0,false);
  const card=selected||options[0];
  return card==='hand'?t.hand[Math.random()*t.hand.length|0]:card;
}

async function discardCard(p,c){
  const equipped=EQ.some(slot=>p.eq[slot]===c);
  removeCard(p,c);
  discardCards(c);
  log(`${p.name} ทิ้ง ${cname(c)}`);
  if(equipped)await lostEquipment(p);
}

function skillTargets(p){
  const all=others(p);
  switch(p.hero.id){
    case'h8':case'h11':return targets(p,'slash');
    case'h19':return targets(p,'jail').filter(t=>dist(p,t)===1);
    case'h15':return all.filter(t=>dist(p,t)===1&&cardsOf(t).length);
    case'h21':return all.filter(t=>!FEMALE.has(t.hero.id)&&t.hp<t.max&&dist(p,t)===1);
    case'h22':return aliveFrom(p).filter(t=>t.hp<t.max);
    case'h24':return all.filter(t=>!FEMALE.has(t.hero.id));
    default:return all;
  }
}

function activeSkill(p){
  const id=p.hero.id;
  if(p.skillUsed||!PLAY_SKILLS[id])return null;
  const list=skillTargets(p);
  if(id==='h17')return PLAY_SKILLS[id][0];
  if(id==='h18')return list.length?PLAY_SKILLS[id][0]:null;
  if(id==='h21')return list.length&&cardsOf(p).some(c=>EQ.includes(D[c.k].t))?PLAY_SKILLS[id][0]:null;
  if(!list.length||!p.hand.length)return null;
  if(id==='h8'&&!p.hand.some(c=>RED(c.suit)&&EQ.includes(D[c.k].t)))return null;
  if(id==='h11'&&(!p.longdanReady||!p.hand.some(c=>c.k==='dodge')))return null;
  if(id==='h19'&&!p.hand.some(c=>c.suit==='♦'))return null;
  if(id==='h15'&&!p.hand.some(c=>!RED(c.suit)))return null;
  if(id==='h24'&&list.length<2)return null;
  return PLAY_SKILLS[id][0];
}

async function useSkill(p){
  const id=p.hero.id;
  const name=activeSkill(p);
  if(!name)return;
  const targetList=skillTargets(p);
  let target, second, cost, extra;
  if(['h7','h8','h11','h15','h18','h19','h21','h22','h24'].includes(id)){
    target=await pickPlayer(p,name+' — เลือกเป้าหมาย',targetList);
    if(!target)return;
  }
  if(id==='h24'){
    second=await pickPlayer(p,name+' — เลือกขุนพลคนที่สอง',targetList.filter(t=>t!==target));
    if(!second)return;
  }
  if(!['h17','h18'].includes(id)){
    let cards=p.hand;
    if(id==='h8')cards=cards.filter(c=>RED(c.suit)&&EQ.includes(D[c.k].t));
    if(id==='h11')cards=cards.filter(c=>c.k==='dodge');
    if(id==='h19')cards=cards.filter(c=>c.suit==='♦');
    if(id==='h15')cards=cards.filter(c=>!RED(c.suit));
    if(id==='h21')cards=cardsOf(p).filter(c=>EQ.includes(D[c.k].t));
    cost=await pickCard(p,name+' — เลือกการ์ด',cards);
    if(!cost)return;
    if(['h7','h14'].includes(id))extra=await pickCard(p,name+' — เลือกใบที่สองหรือข้าม',cards.filter(c=>c!==cost),null);
  }
  if(cost&&!cardsOf(p).includes(cost))return;
  if(id==='h21'||id==='h22'){
    if(target.hp>=target.max)return;
  }
  p.skillUsed=true;
  log(`${p.name} ใช้${name}`);
  if(id==='h8'||id==='h11'||id==='h19'){
    await useCard(p,cost,target,id==='h19'?'jail':'slash');
    return;
  }
  if(id==='h7'){
    for(const card of extra?[cost,extra]:[cost]){removeCard(p,card);target.hand.push(card)}
    if(extra){if(target.hp<target.max)target.hp++;else draw(p,1)}
    return;
  }
  if(cost)await discardCard(p,cost);
  if(id==='h13')p.route=true;
  if(id==='h14'){
    if(extra)await discardCard(p,extra);
    draw(p,extra?2+Number(RED(extra.suit)!==RED(cost.suit)):1);
  }
  if(id==='h15'){
    const forced=(await pickCard(target,'ปล้นใต้ธงดำ — เลือกการ์ดที่จะทิ้ง',cardsOf(target),0,false))||cardsOf(target)[0];
    if(forced){const equipped=EQ.some(slot=>target.eq[slot]===forced);await discardCard(target,forced);if(equipped)draw(p,1)}
  }
  if(id==='h17'){
    p.hp--;
    if(p.hp<=0)await dying(p,null);
    if(p.alive){draw(p,2);p.kurou=true}
  }
  if(id==='h18'){
    const guessed=(await choose(target,'อ่านใจคู่ศึก — ทายสีไพ่บนสุด',['แดง','ดำ'],Math.random()<.5?0:1))??0;
    const hand=[];draw({hand},1);
    if(hand.length){
      const card=hand[0];log(`ไพ่ที่เปิด: ${cname(card)}`);
      if(RED(card.suit)===(guessed===0))target.hand.push(card);
      else {
        p.hand.push(card);
        const payment=await pickCard(target,'ทิ้งไพ่ 1 ใบหรือข้ามเพื่อเสีย 1 HP',target.hand);
        if(payment)await discardCard(target,payment);
        else{target.hp--;if(target.hp<=0)await dying(target,null)}
      }
    }
  }
  if(id==='h21'){target.hp=Math.min(target.max,target.hp+1);draw(p,1)}
  if(id==='h22'){target.hp=Math.min(target.max,target.hp+1);if(target!==p&&cost.suit==='♥')draw(p,1)}
  if(id==='h24'){
    const card=await pickCard(target,'ยุแยกทัพ — มอบตีหรือข้าม',target.hand.filter(c=>c.k==='slash'),null);
    if(card){removeCard(target,card);p.hand.push(card)}else{draw(second,1);draw(p,1)}
  }
}

async function lostEquipment(p,replacing=false){
  if(p.hero.id==='h21'&&p.alive&&firstThisTurn(p,'xiaoji')&&await confirm(p,'พลิกคลังอาวุธ — จั่วการ์ด?')){
    draw(p,replacing?2:1);
    log(`${p.name} ใช้พลิกคลังอาวุธ`);
  }
}

function openGate(p){
  if(p.hero.id==='h10'&&!p.hand.length&&firstThisTurn(p,'gate')){
    draw(p,1);
    log(`${p.name} ใช้ประตูเมืองเปิด`);
  }
}
function removeCard(t,c){const i=t.hand.indexOf(c);if(i>=0){t.hand.splice(i,1);return}for(const s of EQ)if(t.eq[s]===c)t.eq[s]=null}
function targets(p,k){const o=others(p);switch(k){
case'heal':return p.alive?aliveFrom(p).filter(t=>t.hp<t.max):[];
case'slash':return canSlash(p)?o.filter(t=>attackDistance(p,t)<=range(p)):[];
case'steal':return o.filter(t=>dist(p,t)<=(p.route?2:1)&&(cardsOf(t).length||t.judge.length));
case'raze':return o.filter(t=>cardsOf(t).length||t.judge.length);
case'borrow':return o.filter(t=>t.eq.weapon);
case'duel':return o;
case'jail':return o.filter(t=>!t.judge.some(c=>c.k==='jail'));}return null}
function canUseNoTarget(p,k){switch(k){
case'draw2':case'arrows':case'horde':case'feast':case'harvest':return true;case'bolt':return !p.judge.some(c=>c.k==='bolt')}
return EQ.includes(D[k].t)}

// --- bot reasoning: susp>0 looks rebel, <0 looks loyal ---
function hostile(a,b){if(a===b)return;if(b.role==='emperor')a.susp+=2;else if(b.susp>0)a.susp--;else if(b.susp<0)a.susp++;a.susp=Math.max(-5,Math.min(5,a.susp))}
function friendly(a,b){if(b.role==='emperor')a.susp--;else a.susp+=Math.sign(b.susp);a.susp=Math.max(-5,Math.min(5,a.susp))}
function enemy(p,q){if(p===q)return false;const emp=q.role==='emperor',r=p.role;
if(r==='emperor')return q.susp>0||(q.susp===0&&G.round>12);
if(r==='loyal')return !emp&&(q.susp>0||(q.susp===0&&G.round>12));
if(r==='rebel')return emp||q.susp<0||(q.susp===0&&G.round>8);
if(alive().some(x=>x!==p&&x.susp>0))return !emp&&q.susp>0;
return alive().some(x=>x!==p&&x.role!=='emperor')?!emp:emp}
function ally(p,q){if(p===q)return true;const emp=q.role==='emperor',r=p.role;
if(r==='emperor'||r==='loyal')return emp||q.susp<0;if(r==='rebel')return !emp&&q.susp>0;
return emp&&alive().some(x=>x!==p&&x.susp>0)}

function recover(p,t,card){
  const saving=t.hp<=0&&G.dying?.dying===t;
  t.hp=Math.min(t.max,t.hp+1);
  if(saving&&p!==t){
    friendly(p,t);
    if(p.hero.k==='ง่อ'&&card.k==='heal')G.dying.wuHelper ||= p;
  }
}

function discardRequired(p,modifier){
  return Math.max(0,p.hand.length-Math.max(0,p.hp+modifier));
}

function updatePromptAfterHeal(){
  const u=G.ui;
  if(u.mode==='play')u.skill=activeSkill(u.player);
  if(u.mode==='select'){
    const count=discardRequired(u.player,u.discardModifier);
    if(!count){resolveUI([]);return;}
    u.min=u.max=count;
    u.text=`ทิ้งการ์ด ${count} ใบ`;
    u.picked=u.picked.filter(card=>u.player.hand.includes(card)).slice(0,count);
  }
  if(u.mode==='respond'&&(u.dying?.hp>0||!u.player.hand.some(u.filter))){
    resolveUI(null);
    return;
  }
  render();
}

function useMedicine(p,c,t){
  if(G.over||!p?.alive||!t?.alive||t.hp>=t.max||c?.k!=='heal'||!p.hand.includes(c))return false;
  removeCard(p,c);
  discardCards(c);
  recover(p,t,c);
  cardAction('heal',p,c,t);
  log(`${p.name} ใช้ ${cname(c)} รักษา ${t.name} · ฟื้น 1 HP`);
  updatePromptAfterHeal();
  return true;
}

async function respond(p,need,text,src,ctx={}){
const qingguo=need==='dodge'&&p.hero.id==='h6'&&G.cur!==p&&p.triggers?.qingguo!==G.turnId;
const jijiu=need==='heal'&&p.hero.id==='h22'&&G.cur!==p&&ctx.dying!==p&&!ctx.jijiu.has(p);
const f=c=>need==='slash'?isSlash(p,c)
:need==='dodge'?(isDodge(p,c)||(qingguo&&D[c.k].t==='basic'&&!RED(c.suit)))
:c.k===need||(jijiu&&D[c.k].t==='trick'&&RED(c.suit));
if(!p.hand.some(f))return null;let c;
if(p.human&&!AUTO)c=await waitHuman(p,'respond',{text,filter:f,dying:ctx.dying});
else{if(need==='heal'&&!ally(p,ctx.dying))return null;c=p.hand.find(f)}
if(!c)return null;
if(qingguo&&c.k!=='dodge')firstThisTurn(p,'qingguo');
if(jijiu&&c.k!=='heal')ctx.jijiu.add(p);
removeCard(p,c);discardCards(c);
if(need==='heal')recover(p,ctx.dying,c);
cardAction(need==='heal'?'heal':'respond',p,c,need==='heal'?ctx.dying:src,need);
if(need==='slash'&&G.cur===p&&G.phase==='play')p.playedSlash=true;
log(`${p.name} ลง ${cname(c,need)}`);render();await sleep(250);
if(p.hero.id==='h20'&&G.cur!==p&&!p.hand.length&&firstThisTurn(p,'lianying')&&await confirm(p,'จุดค่ายต่อเนื่อง — จั่ว 1 ใบ?'))draw(p,1);
return c}
function openCounter(effect){
  return new Promise(resolve=>{
    const id=++counterId;
    const deadline=Date.now()+counterWindowMs;
    const timer=setTimeout(()=>settleCounter(null),counterWindowMs);
    pendingCounter={id,deadline,timer,resolve};
    G.counter={...effect,id,deadline,open:true};
    render();
  });
}

function settleCounter(pick){
  const pending=pendingCounter;
  if(!pending)return;
  pendingCounter=null;
  clearTimeout(pending.timer);
  pending.resolve(pick);
}

function answerCounter(id,action){
  const pending=pendingCounter;
  const player=G.players[id];
  if(!pending||action.window!==pending.id||Date.now()>=pending.deadline||!player?.human||!player.alive||G.over)return false;
  const card=player.hand.find(c=>c.id===action.card&&c.k==='nullify');
  if(!card)return false;
  settleCounter({player,card});
  return true;
}

function botCounter(target,helpful,cancelled,lastBy){
  for(const player of aliveFrom(target)){
    if((player.human&&!AUTO)||player.id===lastBy)continue;
    const protect=ally(player,target), oppose=enemy(player,target);
    if(helpful?(cancelled?protect:oppose):(cancelled?oppose:protect)){
      const card=player.hand.find(c=>c.k==='nullify');
      if(card)return {player,card};
    }
  }
  return null;
}

async function nullified(t,c,src,helpful=false,judging=false){
  if(!t.alive)return true;
  let cancelled=false,lastBy=null;
  const afterResponse=[];
  const effect={kind:c.k,source:src?.id??null,target:t.id,judging,helpful};
  while(true){
    const hasHuman=!AUTO&&alive().some(p=>p.human&&p.hand.some(card=>card.k==='nullify'));
    const answer=hasHuman?await openCounter({...effect,cancelled,lastBy}):null;
    const next=answer||botCounter(t,helpful,cancelled,lastBy);
    if(!next)break;
    const {player,card}=next;
    removeCard(player,card);
    discardCards(card);
    cancelled=!cancelled;
    cardAction(cancelled?'counter':'counterBack',player,card,t);
    lastBy=player.id;
    log(`${player.name} ใช้ ${cname(card)} · ${cancelled?'ยกเลิก':'คืนผล'} ${D[c.k].n} ต่อ ${t.name}`);
    if(player.hero.id==='h20'&&G.cur!==player&&!player.hand.length&&firstThisTurn(player,'lianying'))afterResponse.push(player);
  }
  if(G.counter?.open||lastBy!==null){
    G.counter={...effect,cancelled,lastBy,open:false};
    render();
  }
  for(const player of afterResponse){
    if(await confirm(player,'จุดค่ายต่อเนื่อง — จั่ว 1 ใบ?'))draw(player,1);
  }
  return cancelled;
}
async function tryDodge(t,src,text,c){
if(t.eq.armor?.k==='scale'&&!(c?.k==='slash'&&src?.eq.weapon?.k==='blade')){
const j=await judge(t);
const red=j&&RED(j.suit);
if(red){log('เกราะเกล็ดปัดให้');cardAction('respond',t,t.eq.armor,src,'dodge');render()}
await finishJudgment(t,j);
if(red)return true}
return !!await respond(t,'dodge',text,src)}

async function damage(src,t,n,card){if(!t.alive||n<=0)return;t.hp-=n;log(`💥 ${t.name} เสียเลือด ${n}${src?' จาก '+src.name:''}`);render();
if(t.hp<=0){await dying(t,src);if(!t.alive)return}else await sleep(300);
if(t.hero.id==='h0'&&src&&src!==t&&card&&firstThisTurn(t,'rally')&&await confirm(t,'รวบรวมกำลัง — เปิดไพ่หากตรงประเภท?')){
const top=topCards(1)[0];
if(top){
showCards([top]);const type=c=>EQ.includes(D[c.k].t)?'equipment':D[c.k].t;
if(type(top)===type(card))t.hand.push(top);else G.deck.unshift(top)
}}
if(t.hero.id==='h1'&&src?.alive&&src!==t&&firstThisTurn(t,'cut')){
const gear=EQ.map(slot=>src.eq[slot]).filter(Boolean);
const card=await pickCard(t,'ตัดทางถอย — เลือกอุปกรณ์ผู้โจมตี',gear,null);
if(card){await discardCard(src,card);draw(src,1)}
}
if(t.hero.id==='h2'&&src?.alive&&src!==t&&firstThisTurn(t,'ganglie')&&await confirm(t,'ตีฝ่าวงล้อม — ตัดสินไพ่?')){
const judged=await judge(t);
if(judged&&RED(judged.suit))draw(t,1);
else if(judged){
const card=await pickCard(src,'ตีฝ่าวงล้อม — ทิ้งไพ่หรือให้แฮหัวตุ้นจั่ว 2',src.hand,null);
if(card)await discardCard(src,card);else draw(t,2)
}
await finishJudgment(t,judged)
}
if(t.hero.id==='h5'&&firstThisTurn(t,'legacy')&&await confirm(t,'พินัยกรรมถึงสหาย — จั่วไพ่ให้ตนและอีกคน?')){
draw(t,n>=2?2:1);
const ally=await pickPlayer(t,'เลือกผู้เล่นให้จั่ว 1 ใบ',others(t),0,false);
if(ally)draw(ally,1)
}
if(t.hero.id==='h25'&&src?.alive&&card?.k==='slash'&&RED(card.suit)&&firstThisTurn(t,'yaowu')&&await confirm(src,'ช่องโหว่หน้าแนว — เปิดไพ่ 2 ใบเพื่อเลือกเก็บ 1 ใบ?')){
const hand=[];draw({hand},2);if(!hand.length)return;
log(`ไพ่ที่เปิด: ${hand.map(c=>cname(c)).join(', ')}`);
const kept=hand.length===1?0:(await choose(src,'เลือกไพ่จากช่องโหว่หน้าแนว',hand.map(c=>cname(c)),0)??0);
src.hand.push(hand[kept]);if(hand.length===2)G.deck.unshift(hand[1-kept]);
}}
async function dying(t,src){log(`⚠️ ${t.name} ใกล้ตาย!`);
const context=G.dying={dying:t,jijiu:new Set()};
try{
for(const x of aliveFrom(G.cur)){
while(t.hp<=0){
const remedy=await respond(x,'heal',`${t.name} ใกล้ตาย (เลือด ${t.hp}) — ใช้ยาช่วย?`,null,context);
if(!remedy)break;
}
if(t.hp>0){
const {wuHelper}=context;
if(wuHelper&&t.hero.id==='h14'&&t.role==='emperor'&&firstThisTurn(t,'aid')){draw(wuHelper,1);log(`${wuHelper.name} จั่วจากพันธะง่อก๊ก`)}
return
}}
}finally{G.dying=null}
t.alive=false;log(`☠️ ${t.name} ตาย — บทบาท: ${ROLE[t.role][0]}`);
discardCards(...cardsOf(t),...t.judge);t.hand=[];t.eq={};t.judge=[];checkWin();
if(src&&src.alive){if(t.role==='rebel'){draw(src,3);log(`${src.name} ฆ่ากบฏ ได้จั่ว 3`)}
else if(t.role==='loyal'&&src.role==='emperor'){discardCards(...cardsOf(src));src.hand=[];src.eq={};log('จักรพรรดิฆ่าขุนนางภักดี ต้องทิ้งการ์ดทั้งหมด')}}}
function checkWin(){const al=alive(),emp=G.players.find(x=>x.role==='emperor');let w=null;
if(!emp.alive)w=al.length===1&&al[0].role==='spy'?'spy':'rebel';else if(!al.some(x=>x.role==='rebel'||x.role==='spy'))w='emperor';
if(w){G.over=w;throw GAMEOVER}}

async function redirectSlash(p,t){
  const yuan=others(p).find(x=>x!==t&&x.hero.id==='h26'&&x.hand.length>x.hp&&attackDistance(p,x)<=range(p));
  if(!yuan||!firstThisTurn(yuan,'tongji'))return t;
  const paid=await pickCard(yuan,`ตั้งตนขวางทาง — ทิ้งไพ่เพื่อรับตีแทน ${t.name}?`,yuan.hand,null);
  if(!paid)return t;
  await discardCard(yuan,paid);
  log(`${yuan.name} รับตีแทน ${t.name}`);
  return yuan;
}

async function doSlash(p,t,c){
t=await redirectSlash(p,t);
const weapon=p.eq.weapon?.k;
let dmg=1+(weapon==='axe'&&t.hp===t.max?1:0)+(p.luoyi&&p.slashUsed===1?1:0);
if(t.hero.id==='h19'&&t.triggers?.liuli!==G.turnId){
const paid=await pickCard(t,'หลบเข้าแนวคุ้มกัน — ทิ้งอุปกรณ์เพื่อลดความเสียหายสูงสุดเหลือ 1?',EQ.map(slot=>t.eq[slot]).filter(Boolean),null);
if(paid){firstThisTurn(t,'liuli');await discardCard(t,paid);dmg=Math.min(dmg,1)}
}
if(t.hero.id==='h0'&&t.role==='emperor'&&t.hujiaCycle!==t.cycle){
const helper=await pickPlayer(t,'คำสั่งรักษาวัง — ขอขุนพลวุยก๊กช่วย?',others(t).filter(x=>x.hero.k==='วุย'),null);
if(helper){
t.hujiaCycle=t.cycle;
const paid=await pickCard(helper,`ทิ้งไพ่เพื่อลดความเสียหายที่ ${t.name} จะได้รับจากตี?`,helper.hand,ally(helper,t)?0:null);
if(paid){await discardCard(helper,paid);dmg=Math.max(0,dmg-1)}
}}
openGate(t);
let cavalry=p.hero.id==='h12'&&p.slashUsed===1&&dist(p,t)>=2;
if(cavalry&&t.hand.length){
const paid=await pickCard(t,'กองม้ากดดัน — ทิ้งการ์ดเพื่อกันม้าเฉียวจั่วเมื่อคุณปัดสำเร็จ',t.hand,null);
if(paid){await discardCard(t,paid);cavalry=false}
}
if(t.eq.armor?.k==='shield'&&!RED(c.suit)&&p.eq.weapon?.k!=='blade'){log('โล่หนังกันตีสีดำ');return}
const need=1;
for(let i=0;i<need;i++)if(!await tryDodge(t,p,`${p.name} ตีคุณ — ปัด?`,c)){
if(dmg>0&&weapon==='frost'&&t.hand.length>t.hp&&t.hand.length)await discardCard(t,t.hand[Math.random()*t.hand.length|0]);
if(dmg>0&&((weapon==='bow'&&dist(p,t)>=3)||(weapon==='twin'&&p.hp===t.hp)))draw(p,1);
await damage(p,t,dmg,c);return dmg>0}
if(t.hero.id==='h11'&&attackDistance(t,p)<=range(t))t.longdanNext=true;
if(weapon==='dragon'&&!p.hand.length)draw(p,1);
if(weapon==='trident'&&dist(p,t)>=2&&t.hand.length){
const cost=await pickCard(p,'ทวนสองคม — ทิ้งไพ่เพื่อให้เป้าหมายเสียไพ่ 1 ใบ?',p.hand,null);
if(cost){await discardCard(p,cost);await discardCard(t,t.hand[Math.random()*t.hand.length|0])}
}
if(cavalry)draw(p,1);
if(p.hero.id==='h9'&&p.slashUsed===1)p.extraSlash=true;
if(p.hero.id==='h23'&&p.slashUsed===1){
const paid=await pickCard(t,'ศึกกดดัน — ทิ้งไพ่หรือให้ลิโป้จั่ว 1',t.hand,null);
if(paid)await discardCard(t,paid);else draw(p,1)
}
log(`${t.name} ปัดได้`)}
async function equip(p,card,slot){
  const previous=p.eq[slot];
  p.eq[slot]=card;
  cardAction('equip',p,card);
  if(previous){
    discardCards(previous);
    log(`${p.name} เปลี่ยนเป็น ${cardName(card)} และทิ้ง ${cname(previous)}`);
    render();
    await lostEquipment(p,true);
  }else log(`${p.name} สวม ${cardName(card)}`);
}

async function harvest(p){
  const order=aliveFrom(p);
  const pool=topCards(order.length);
  if(!pool.length)return;
  showCards(pool);
  G.harvest={source:p.id,picker:p.id,cards:pool};
  try {
    for(const player of order){
      if(!pool.length)break;
      G.harvest.picker=player.id;
      render();
      if(!player.human)await sleep(450);
      const index=await choose(player,'เก็บเกี่ยวยุ้งฉาง — เลือกไพ่ 1 ใบ',pool.map(card=>cname(card)),0);
      const [picked]=pool.splice(index??0,1);
      player.hand.push(picked);
      log(`${player.name} เก็บ ${cname(picked)}`);
    }
  } finally {
    discardCards(...pool);
    G.harvest=null;
    render();
  }
}

async function useCard(p,c,t,as){as=as||c.k;
G.counter=null;
if(as==='heal'){useMedicine(p,c,t||p);return}
removeCard(p,c);const d=D[as];
if(EQ.includes(d.t)){await equip(p,c,d.t);return}
if(d.t==='delay'){(t||p).judge.push({...c,k:as,original:c,source:p.id});cardAction('delay',p,c,t||p,as);log(`${p.name} วาง ${d.n}${t?' ใส่ '+t.name:''}`);if(t)hostile(p,t);return}
const played=original(c);
G.resolving.add(played);
discardCards(played);
cardAction('play',p,c,t,as);
log(`${p.name} ใช้ ${cname(c,as)}${t?' ใส่ '+t.name:''}`);render();
try{switch(as){
case'slash':{
p.slashUsed++;p.playedSlash=true;hostile(p,t);
const landed=await doSlash(p,t,c.k===as?c:{...c,k:as});
if(landed&&p.hero.id==='h8'&&c.k!=='slash')draw(p,1);
break}
case'draw2':if(!await nullified(p,c,p,true))draw(p,2);break;
case'harvest':if(!await nullified(p,c,p,true))await harvest(p);break;
case'borrow':{
if(await nullified(t,c,p)||!t.eq.weapon)break;
const choice=await choose(t,'ยืมมือตี — ทิ้งอาวุธหรือให้ผู้ใช้จั่ว 1 ใบ',['ทิ้งอาวุธ','ให้อีกฝ่ายจั่ว'],1);
if(choice===0)await discardCard(t,t.eq.weapon);else draw(p,1);
break}
case'steal':case'raze':{
if(as==='steal'){
p.route=false;
if(t.hero.id==='h20'&&firstThisTurn(t,'hide')){
const paid=await pickCard(t,'ซ่อนเสบียง — ทิ้งไพ่ 1 ใบเพื่อยกเลิกขโมย?',t.hand,null);
if(paid){await discardCard(t,paid);break}
}}
hostile(p,t);if(await nullified(t,c,p))break;
const x=await pickOpponentCard(p,t,as==='steal'?'ขโมย — เลือกการ์ด':'เผาเสบียง — เลือกการ์ด',true);
if(!x)break;
const equipmentLost=EQ.some(slot=>t.eq[slot]===x);
const judged=t.judge.indexOf(x);if(judged>=0)t.judge.splice(judged,1);else removeCard(t,x);
if(as==='steal'){p.hand.push(original(x));log(`${p.name} ได้การ์ดจาก ${t.name}`)}else{discardCards(x);log(`${t.name} เสีย ${cardName(original(x))}`)}if(equipmentLost)await lostEquipment(t);break}
case'duel':{hostile(p,t);openGate(t);if(await nullified(t,c,p))break;let a=t,b=p;
while(true){if(!await respond(a,'slash',`ดวลกับ ${b.name}: ลงตี?`,b)){await damage(b,a,1,c);if(b.hero.id==='h23'&&firstThisTurn(b,'wushuang'))draw(b,1);break}[a,b]=[b,a]}break}
case'arrows':case'horde':for(const x of others(p)){if(!x.alive||!p.alive||await nullified(x,c,p))continue;
const ok=as==='arrows'?await tryDodge(x,p,`${p.name} ใช้ตีหมู่ทิ้งdoge — ปัด?`):await respond(x,'slash',`${p.name} ใช้ตีหมู่ทิ้งโจมตี — ลงตี?`,p);if(!ok)await damage(p,x,1,c)}break;
case'feast':for(const x of aliveFrom(p))if(x.hp<x.max&&!await nullified(x,c,p,true))x.hp++;break}
}finally{G.resolving.delete(played)}
if(p.alive&&p.hero.id==='h13'&&d.t==='trick'&&++p.tricksPlayed===2){draw(p,2);log(`${p.name} ใช้ต่อยอดกลศึก`)}}

function passBolt(p,d){const n=others(p).find(x=>!x.judge.some(c=>c.k==='bolt'))||p;n.judge.push(d);log(`อสนีบาตย้ายไปที่ ${n.name}`)}
async function turn(p){G.cur=p;G.counter=null;G.turnId++;p.cycle++;G.phase='start';Object.assign(p,{slashUsed:0,extraSlash:false,luoyi:false,playedSlash:false,tricksPlayed:0,skillUsed:false,kurou:false,route:false,discardModifier:0,longdanReady:p.longdanNext,longdanNext:false});
log(`— เทิร์นของ ${p.name} —`,'turn');render();await sleep(300);let skip=false;
const yuan=p.role==='emperor'?others(p).find(x=>x.hero.id==='h26'):null;
if(yuan?.hand.length){
const tribute=await pickCard(yuan,'เรียกบรรณาการ — มอบไพ่ให้จักรพรรดิ?',yuan.hand,null);
if(tribute){removeCard(yuan,tribute);p.hand.push(tribute);draw(yuan,2);p.discardModifier--;log(`${yuan.name} ใช้เรียกบรรณาการ`)}
}
if(p.hero.id==='h6'&&await confirm(p,'แสงจันทร์เหนือสายน้ำ — เปิดไพ่ 2 ใบ?')){
const cards=topCards(2);
if(cards.length)showCards(cards);
const black=cards.filter(c=>!RED(c.suit));
if(!black.length)G.deck.push(...cards.reverse());
else{
const kept=(await pickCard(p,'เลือกการ์ดสีดำ',black,0,false))||black[0];p.hand.push(kept);
G.deck.unshift(...cards.filter(c=>c!==kept).reverse())
}}
if(p.hero.id==='h10'&&await confirm(p,'แผนสามชั้น — จัดเรียงไพ่บนกอง?')){
const cards=topCards(3);
const bottom=await pickCard(p,'เลือกใบที่จะวางใต้กองหรือข้าม',cards,null);
if(bottom){cards.splice(cards.indexOf(bottom),1);G.deck.unshift(bottom)}
const order=[];
while(cards.length>1){
const next=(await pickCard(p,'เลือกการ์ดที่จะอยู่ลำดับถัดไปบนกอง',cards,0,false))||cards[0];
order.push(next);cards.splice(cards.indexOf(next),1)
}
G.deck.push(...[...order,...cards].reverse());
}
G.phase='judge';
for(const d of [...p.judge].reverse()){if(!p.alive)return;p.judge.splice(p.judge.indexOf(d),1);
if(await nullified(p,d,G.players[d.source],false,true)){if(d.k==='bolt')passBolt(p,d);else discardCards(d);continue}
const j=await judge(p);
if(d.k==='jail'){discardCards(d);if(j&&j.suit!=='♥'){skip=true;log(`${p.name} ถูกใบ้ ข้ามเฟสเล่น`)}else log('รอดจากใบ้')}
else if(j?.suit==='♠'&&j.num>=2&&j.num<=9){discardCards(d);log('⚡ อสนีบาตผ่า!');await damage(null,p,3,null)}else passBolt(p,d);
await finishJudgment(p,j)}
if(!p.alive)return;
G.phase='draw';
if(p.hero.id==='h4')p.luoyi=await confirm(p,'เร่งกำลัง — จั่วลด 1 เพื่อเพิ่มพลังตีแรก?',p.hand.some(c=>c.k==='slash'));
const bonus=p.hero.id==='h18'&&p.hand.length<=1&&await confirm(p,'บัญชาทัพน้ำ — จั่วเพิ่ม 1 ใบ?');
const raid=p.hero.id==='h3'?await pickPlayer(p,'จู่โจมเสบียง — เลือกเป้าหมายระยะ 1 หรือจั่วตามปกติ',others(p).filter(t=>dist(p,t)===1&&t.hand.length),null):null;
draw(p,raid?1:2-Number(p.luoyi)+Number(bonus));
if(raid){
const taken=raid.hand.splice(Math.random()*raid.hand.length|0,1)[0];p.hand.push(taken);
const give=(await pickCard(p,'จู่โจมเสบียง — เลือกไพ่ที่จะส่งคืน',p.hand,0,false))||taken;
removeCard(p,give);raid.hand.push(give);log(`${p.name} ใช้จู่โจมเสบียงกับ ${raid.name}`)
}
render();
if(!skip){
G.phase='play';
if(p.hero.id==='h7'&&p.role==='emperor'){
const candidates=others(p).filter(t=>t.hero.k==='จ๊ก');
if(candidates.length){
const index=await choose(p,'รวบรวมพี่น้อง — ขอตีจากขุนพลจ๊กก๊ก',[...candidates.map(t=>t.name),'ไม่ขอ'],0);
const helper=index===null?null:candidates[index];
if(helper){
const cards=helper.hand.filter(c=>c.k==='slash');
if(cards.length){
const selected=await choose(helper,`${p.name} ขอการ์ดตี`,[...cards.map(c=>cname(c)),'ไม่ให้'],ally(helper,p)?0:null);
if(selected!==null&&cards[selected]){removeCard(helper,cards[selected]);p.hand.push(cards[selected]);draw(helper,1);log(`${helper.name} มอบตีให้ ${p.name}`)}
}}
}}
if(p.human&&!AUTO)await humanPlay(p);else await botPlay(p)}
if(!p.alive)return;
G.phase='discard';
const quiet=p.hero.id==='h16'&&!skip&&!p.playedSlash?2:0;
const discardModifier=quiet+p.discardModifier;
const ex=discardRequired(p,discardModifier);
if(ex>0){const ds=p.human&&!AUTO?await waitHuman(p,'select',{text:`ทิ้งการ์ด ${ex} ใบ`,min:ex,max:ex,discardModifier}):botDiscard(p,ex);
for(const c of ds){removeCard(p,c);discardCards(c)}
if(ds.length)log(`${p.name} ทิ้ง ${ds.length} ใบ`)}
G.phase='end';
if(p.hero.id==='h24'&&p.hand.length<p.hp&&await confirm(p,'จันทร์หลบเมฆ — จั่ว 1 ใบ?'))draw(p,1)
}

const VAL={heal:7,dodge:5,nullify:5,slash:4};
const botDiscard=(p,n)=>[...p.hand].sort((a,b)=>(VAL[a.k]||2)-(VAL[b.k]||2)).slice(0,n);
async function botPlay(p){
if((p.hero.id==='h17'&&p.hp>=3&&p.hand.length<=3)||(p.hero.id==='h14'&&p.hand.length>=4))await useSkill(p);
for(let g=0;g<40&&p.alive;g++){
const a=botChoose(p);if(!a)break;await sleep(450);await useCard(p,a.c,a.t,a.as);render()}}
function botChoose(p){const H=p.hand,has=k=>H.find(c=>c.k===k),en=others(p).filter(t=>enemy(p,t));let c;
if(p.hp<p.max&&(c=has('heal')))return{c};
if(c=has('heal')){const t=others(p).find(x=>x.hp<=1&&x.hp<x.max&&ally(p,x));if(t)return{c,t}}
for(c of H)if(EQ.includes(D[c.k].t)&&!p.eq[D[c.k].t])return{c};
if(c=has('draw2'))return{c};
if((c=has('feast'))&&p.hp<p.max)return{c};
for(const k of['steal','raze','duel','jail'])if(c=has(k)){const t=targets(p,k).find(x=>en.includes(x));if(t)return{c,t}}
if(en.length)for(const k of['arrows','horde'])if(c=has(k))return{c};
const sl=H.find(x=>x.k==='slash');
const st=targets(p,'slash').filter(x=>en.includes(x)).sort((a,b)=>a.hp-b.hp);
if(sl&&st.length)return{c:sl,t:st[0],as:'slash'};
if(c=has('harvest'))return{c};
if(c=has('borrow')){const t=targets(p,'borrow').find(x=>en.includes(x));if(t)return{c,t}}
if((c=has('bolt'))&&canUseNoTarget(p,'bolt')&&Math.random()<.3)return{c};return null}

// --- human input ---
function waitHuman(p,mode,o){return new Promise(r=>{G.ui={id:++promptId,player:p,mode,...o,picked:[],resolve:r};render()})}
function resolveUI(v){const r=G.ui.resolve;G.ui={mode:'idle'};r(v);render()}
async function humanPlay(p){while(p.alive){const a=await waitHuman(p,'play',{skill:activeSkill(p)});if(a.type==='end')break;
if(a.type==='use')await useCard(p,a.card,a.target,a.as);
if(a.type==='skill')await useSkill(p);
render()}}
function start(n,seats){
const r=ROLES[n],roles=shuffle([...Array(r[0]).fill('emperor'),...Array(r[1]).fill('loyal'),...Array(r[2]).fill('rebel'),...Array(r[3]).fill('spy')]);
const pool=shuffle(HEROES.filter(h=>!seats.some(seat=>seat.heroId===h.id)));
const deck=[];for(const k in DECK)for(let j=0;j<DECK[k];j++){const id=deck.length;const slot=id*37%108;deck.push({id,k,suit:SUITS[slot%4],num:Math.floor(slot/4)%13+1})}
G={deck:shuffle(deck),discard:[],resolving:new Set(),lastDiscard:null,cardActions:[],cardActionId:0,log:[],ui:{mode:'idle'},round:1,turnId:0,over:null,players:roles.map((role,id)=>{const seat=seats[id];const hero=seat?.heroId?HEROES.find(h=>h.id===seat.heroId):pool.pop();
const max=hero.hp+(role==='emperor'?1:0);return{id,hero,role,name:seat?.name||hero.n,max,hp:max,hand:[],eq:{},judge:[],alive:true,human:!!seat,susp:0,cycle:0}})};
G.players.forEach(p=>draw(p,4));return main()}
async function main(){const n=G.players.length,e=G.players.findIndex(x=>x.role==='emperor');let i=e;
try{for(let t=0;t<2000;t++){if(i===e&&t)G.round++;if(G.players[i].alive)await turn(G.players[i]);i=(i+1)%n}}catch(x){if(x!==GAMEOVER)throw x}G.over ||= "draw";render();return G.over}
function promptFor(id) {
  const prompt = G.ui;
  if (prompt.player?.id !== id) return {mode:'idle'};
  const {mode,text,min,max,player} = prompt;
  const result = {id:prompt.id,mode,text,min,max};
  if (mode === 'choice') result.choices = prompt.choices;
  if (mode === 'respond') result.cards = player.hand.filter(prompt.filter).map(card=>card.id);
  if (mode === 'play') {
    result.skill = prompt.skill;
    result.options = Object.create(null);
    for (const card of player.hand) {
      const list = targets(player,card.k);
      if (list?.length) result.options[card.id] = list.map(target=>target.id);
      else if (!list && canUseNoTarget(player,card.k)) result.options[card.id] = null;
    }
  }
  return result;
}

function act(id, action) {
  if(action.type==='nullify')return answerCounter(id,action);
  if(action.type==='heal'){
    if(!Number.isInteger(action.card)||!Number.isInteger(action.target))return false;
    const player=G.players[id];
    if(!player?.human)return false;
    return useMedicine(player,player.hand.find(c=>c.id===action.card),G.players[action.target]);
  }
  const prompt = promptFor(id);
  if (prompt.mode === 'idle' || action.prompt !== prompt.id) return false;
  const player = G.ui.player;
  if (prompt.mode === 'play') {
    if (action.type === 'end') resolveUI({type:'end'});
    else if (action.type === 'skill' && prompt.skill) resolveUI({type:'skill'});
    else if (action.type === 'use' && Number.isInteger(action.card) && Object.hasOwn(prompt.options,action.card)) {
      const allowed = prompt.options[action.card];
      if (allowed ? !allowed.includes(action.target) : action.target != null) return false;
      const card = player.hand.find(item=>item.id===action.card);
      resolveUI({type:'use',card,target:G.players[action.target]});
    } else return false;
  } else if (prompt.mode === 'respond') {
    if (action.type === 'pass') resolveUI(null);
    else if (action.type === 'respond' && prompt.cards.includes(action.card)) {
      resolveUI(player.hand.find(card=>card.id===action.card));
    } else return false;
  } else if (prompt.mode === 'choice') {
    if (action.type !== 'choose' || !Number.isInteger(action.choice) || !Object.hasOwn(prompt.choices,action.choice)) return false;
    resolveUI(action.choice);
  } else {
    if (action.type !== 'discard' || !Array.isArray(action.cards)) return false;
    const ids = new Set(action.cards);
    if (ids.size !== action.cards.length || ids.size < prompt.min || ids.size > prompt.max) return false;
    const chosen = player.hand.filter(card=>ids.has(card.id));
    if (chosen.length !== ids.size) return false;
    resolveUI(chosen);
  }
  return true;
}

function expire(promptId) {
  const prompt = G.ui;
  if (prompt.id !== promptId) return;
  if (prompt.mode === 'select') resolveUI(botDiscard(prompt.player,prompt.min));
  if (prompt.mode === 'respond') resolveUI(null);
  if (prompt.mode === 'choice') resolveUI(null);
  if (prompt.mode === 'play') resolveUI({type:'end'});
}

return {start, targets, dist, canUseNoTarget, resolveUI, promptFor, act, expire, get state(){return G}};
}
if(typeof module!=="undefined"&&module.exports)module.exports={createGame,HEROES,D,ROLE,EQ,CARD_IMAGES};
