import catalogue from '../../public/data/historie.json' with {type:'json'};
import service from '../../public/data/serwis.json' with {type:'json'};
import {json,readPost} from '../../functions-lib/http.js';

export async function onRequest({request,env}) {
  if (request.method!=='POST') return json({error:'Niedozwolona metoda.'},405,{Allow:'POST'});
  const {body,error} = await readPost(request);
  if (error) return error;
  if (body._gotcha) return json({received:true});
  const category = catalogue.categories.find(item=>item.id===body.category);
  const story = typeof body.story==='string' ? body.story.trim() : '';
  if (!category || story.length<15 || story.length>1600 || body.accept!==true) return json({error:'Wybierz szczep, podaj historię (15–1600 znaków) i zaakceptuj dokumenty.'},422);
  if (!service.administrator?.trim() || !service.email?.includes('@') || !/^[a-zA-Z0-9_-]+$/.test(env.FORMSPREE_ID||'')) return json({error:'Redakcja jeszcze nie uruchomiła formularza. Treść pozostaje w polu.'},503);
  try {
    const result = await fetch('https://formspree.io/f/'+env.FORMSPREE_ID,{
      method:'POST',redirect:'error',headers:{'Content-Type':'application/json','Accept':'application/json','Referer':new URL(request.url).origin+'/'},
      body:JSON.stringify({szczep:category.name,historia:story,akceptacja:'Regulamin i Polityka Prywatności – 1.0',_subject:'Dolej swoją winę · '+category.name}),
      signal:AbortSignal.timeout(12000)
    });
    const ack = await result.json().catch(()=>null);
    if (!result.ok || !ack || ack.ok===false || ack.errors?.length || ack.error) return json({error:'Operator formularza nie potwierdził przyjęcia. Zachowaj treść i spróbuj później.'},502);
    return json({received:true});
  } catch {
    return json({error:'Brak potwierdzenia od operatora. Twoja historia pozostała w polu.'},502);
  }
}
