'use strict';

const generalImagePath=(card,full=false)=>`images/${full?'':'thumbs/'}generals/${encodeURIComponent(card.file)}`;
function generalArt(hero){
  const art=GENERAL_CARDS[hero.art];
  return art?generalImagePath(art):null;
}

function showGeneralCard(index){
  const card=GENERAL_CARDS[index];
  if(!card)return;
  const dialog=$('#general-card');
  $('#general-card-name').textContent=card.name;
  $('#general-card-version').textContent=`${card.kingdom} · แบบ ${card.variant}`;
  const image=$('#general-card-art');
  image.src=generalImagePath(card,true);
  image.alt=card.name;
  const skills=$('#general-card-skills');
  skills.replaceChildren();
  for(const skill of card.skills){
    const section=document.createElement('section');
    const title=document.createElement('h3');
    title.textContent=skill.title;
    const description=document.createElement('p');
    description.textContent=skill.thai;
    section.append(title,description);
    skills.append(section);
  }
  if(!dialog.open)dialog.showModal();
}

function renderGeneralGallery(){
  const query=$('#general-search').value.trim().toLocaleLowerCase();
  const kingdom=$('#general-kingdom').value;
  const matches=GENERAL_CARDS.filter(card=>(!kingdom||card.kingdom===kingdom)&&card.name.toLocaleLowerCase().includes(query));
  $('#general-result-count').textContent=`${matches.length} ใบ`;
  const list=$('#general-gallery-list');
  list.replaceChildren();
  for(const card of matches){
    const button=document.createElement('button');
    button.type='button';
    button.className='general-gallery-card';
    button.onclick=()=>showGeneralCard(card.index);
    const image=document.createElement('img');
    image.src=generalImagePath(card);
    image.alt='';
    image.loading='lazy';
    const name=document.createElement('strong');
    name.textContent=card.name;
    const edition=document.createElement('small');
    edition.textContent=`${card.kingdom} · แบบ ${card.variant}`;
    button.append(image,name,edition);
    list.append(button);
  }
}

function showGeneralGallery(){
  const dialog=$('#general-gallery');
  renderGeneralGallery();
  if(!dialog.open)dialog.showModal();
}

$('#general-search').addEventListener('input',renderGeneralGallery);
$('#general-kingdom').addEventListener('change',renderGeneralGallery);
