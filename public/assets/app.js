import {getData,preview} from './dane.js';
import {drawReactions,loadCounts} from './glosy.js';
import {startBottle} from './butelka.js';

const $ = id => document.getElementById(id);
function el(tag,text='',name='') {
  const node=document.createElement(tag);
  if(text) node.textContent=text;
  if(name) node.className=name;
  return node;
}
function reportUrl(id) {
  return preview ? '#podglad-zglos-naruszenie' : '/zglos-naruszenie/?historia='+encodeURIComponent(id);
}
function showCatalogue({categories,stories}) {
  let active;
  function card(story) {
    const node=el('article','','story');
    node.id='historia-'+story.id;node.tabIndex=-1;
    node.append(el('h4',story.title),el('p',story.body));
    const foot=el('div','','story-foot'),reaction=el('div');
    reaction.dataset.reaction=story.id;
    const link=el('a','Link do wpisu','story-link');link.href='#'+node.id;
    const report=el('a','Zgłoś','report-link');report.href=reportUrl(story.id);report.setAttribute('aria-label','Zgłoś naruszenie w historii „'+story.title+'”');
    foot.append(reaction,link,report);node.append(foot);return node;
  }
  function select(id) {
    const category=categories.find(item=>item.id===id);
    if(!category || id===active)return;
    active=id;
    for(const tab of $('szczepy').children)tab.setAttribute('aria-pressed',String(tab.dataset.id===id));
    $('grape-name').textContent=category.name;$('grape-note').textContent=category.note;
    $('stories').replaceChildren(...stories.filter(story=>story.category===id).map(card));
    drawReactions();
  }
  for(const group of categories) {
    const button=el('button',group.name,'grape');button.type='button';button.dataset.id=group.id;
    button.setAttribute('aria-controls','stories');button.addEventListener('click',()=>select(group.id));
    $('szczepy').append(button);$('submit-grape').add(new Option(group.name,group.id));
  }
  function followHash() {
    if(!location.hash.startsWith('#historia-'))return;
    const story=stories.find(item=>'#historia-'+item.id===location.hash);
    if(!story)return;
    select(story.category);
    requestAnimationFrame(()=>{const node=$('historia-'+story.id);node.focus({preventScroll:true});node.scrollIntoView({block:'center'})});
  }
  select(categories[0].id);followHash();window.addEventListener('hashchange',followHash);
}
const form=$('submit-story');
form.addEventListener('submit',async event=>{
  event.preventDefault();
  const status=$('send-status'),submit=$('send-story');
  if(submit.disabled)return;
  if(preview){status.textContent='To podgląd. Wysyłka działa po podłączeniu skrzynki w Cloudflare.';return}
  const input=new FormData(form);
  submit.disabled=true;status.textContent='Wysyłanie…';
  try{
    const res=await fetch('/api/zgloszenie',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({category:input.get('category'),story:input.get('story'),accept:form.elements.accept.checked,_gotcha:input.get('_gotcha')})});
    const data=await res.json().catch(()=>({}));
    if(!res.ok||!data.received)throw Error(data.error||'Brak potwierdzenia. Zachowaj treść i spróbuj później.');
    form.reset();status.textContent='Zgłoszenie przyjęte do rozpatrzenia. Dziękujemy!';
  }catch(err){status.textContent=err.message==='Failed to fetch'?'Brak połączenia. Twoja historia pozostała w polu.':err.message}
  finally{submit.disabled=false}
});
getData('historie').then(catalogue => {
  showCatalogue(catalogue);
  startBottle(catalogue.stories, reportUrl);
}).catch(() => {
  $('data-status').textContent = 'Nie udało się wczytać Karty Win. Odśwież stronę.';
  $('hint').textContent = 'Historie niedostępne. Odśwież stronę.';
});
loadCounts();
