import {preview} from './dane.js';
let counts = null;
const prefix = 'wh-v1.';
const busy = new Set();
const mine = new Set();
const messages = new Map();
let volatileId = null, refreshTimer;
const read = key => {try{return localStorage.getItem(prefix+key)}catch{return null}};
const write = (key,value) => {try{localStorage.setItem(prefix+key,value)}catch{/* Cookie covers persistence when local storage is unavailable. */}};

function update(host) {
  const story = host.dataset.reaction;
  let button = host.querySelector('button');
  if (!button) {
    button = document.createElement('button');
    button.type='button'; button.className='reaction';
    button.addEventListener('click',()=>vote(story));
    const label=document.createElement('span'),number=document.createElement('small');
    button.append(label,number);
    const msg=document.createElement('span');msg.className='vote-msg';msg.setAttribute('role','status');
    host.append(button,msg);
  }
  const voted = mine.has(story) || read('v.'+story)==='1';
  button.setAttribute('aria-pressed',String(voted));
  button.disabled = voted || busy.has(story);
  button.firstChild.textContent = busy.has(story)?'Zapisuję…':voted?'Dolano!':'Dolewam!';
  const count = counts?.[story];
  button.lastChild.textContent = typeof count==='number' ? String(voted ? Math.max(1,count) : count) : '—';
  button.lastChild.setAttribute('aria-label',typeof count==='number'?'Liczba głosów: '+button.lastChild.textContent:'Licznik chwilowo niedostępny');
  host.lastChild.textContent = messages.get(story) || '';
}
export function drawReactions() {
  document.querySelectorAll('[data-reaction]').forEach(update);
}

export async function loadCounts() {
  if (!preview) {
    try {
      const res = await fetch('/api/glosy');
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!data.counts) throw Error();
      counts=data.counts;
    } catch { /* Keep the last confirmed values if available. */ }
  }
  drawReactions();
}

async function vote(story) {
  if (preview) {
    messages.set(story,'Głosowanie działa na stronie po podłączeniu Cloudflare.');
    drawReactions(); return;
  }
  if (busy.has(story) || mine.has(story) || read('v.'+story)==='1') return;
  busy.add(story);messages.delete(story);drawReactions();
  try {
    let id = read('browser') || volatileId;
    if (!id) {
      id=crypto.randomUUID();volatileId=id;write('browser',id);
    }
    const res=await fetch('/api/glosy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({story,browserId:id})});
    const data=await res.json().catch(()=>({}));
    if (!res.ok || !data.accepted) throw Error(data.error || 'Brak potwierdzenia. Spróbuj ponownie.');
    mine.add(story);write('v.'+story,'1');
    messages.set(story,'Twój głos został zapisany.');
    // One confirmed vote is a lower bound while the distributed total is propagating.
    clearTimeout(refreshTimer);refreshTimer=setTimeout(loadCounts,125000);
  } catch (err) {messages.set(story,err.message==='Failed to fetch'?'Brak połączenia. Spróbuj ponownie.':err.message)}
  finally {busy.delete(story);drawReactions()}
}
window.addEventListener('storage',event=>{if(event.key?.startsWith(prefix+'v.')) drawReactions()});
