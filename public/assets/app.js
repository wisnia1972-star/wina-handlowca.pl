import {getData,preview} from './dane.js';
import {drawReactions,loadCounts} from './glosy.js';
import {startWheel} from './kolo.js';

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
  // Keep the preserved carousel wording and the live catalogue on the same report links.
  document.querySelectorAll('#reasons [data-reaction]').forEach(node=>{
    const a=el('a','Zgłoś wpis','report-link');a.href=reportUrl(node.dataset.reaction);node.after(a);
  });
}
function tools({translations,excuses,verdicts}){
  const picker=$('phrase');
  translations.forEach((line,i)=>picker.add(new Option(line.speaker+' · '+line.phrase,String(i))));
  function translate(){ $('meaning').textContent=translations[picker.selectedIndex].meaning }
  picker.addEventListener('change',translate);
  $('next-phrase').addEventListener('click',()=>{picker.selectedIndex=(picker.selectedIndex+1)%translations.length;translate()});
  translate();startWheel(verdicts);
  let old=-1;
  $('rescue').addEventListener('click',()=>{
    old=old<0?Math.floor(Math.random()*excuses.length):(old+1+Math.floor(Math.random()*Math.max(1,excuses.length-1)))%excuses.length;
    $('excuse').textContent=excuses[old];$('excuse-box').hidden=false;$('copy-status').textContent='';
  });
  $('copy-excuse').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText($('excuse').textContent);$('copy-status').textContent='Skopiowano do schowka.'}
    catch{
      const selection=getSelection(), range=document.createRange();range.selectNodeContents($('excuse'));selection.removeAllRanges();selection.addRange(range);
      let copied=false;try{copied=document.execCommand('copy')}catch{}
      $('copy-status').textContent=copied?'Skopiowano do schowka.':'Tekst zaznaczony. Wybierz „Kopiuj” w menu urządzenia.';
    }
  });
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
getData('historie').then(showCatalogue).catch(()=>{$('data-status').textContent='Nie udało się wczytać Karty Win. Odśwież stronę.'});
getData('teksty').then(tools).catch(()=>{$('meaning').textContent='Nie udało się wczytać tekstów. Odśwież stronę.'});
loadCounts();
