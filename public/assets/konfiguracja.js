import {getData} from './dane.js';
async function configureContact() {
  const service = await getData('serwis').catch(()=>({}));
  const ready = /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(service.email || '');
  for (const node of document.querySelectorAll('[data-admin]')) node.textContent = service.administrator || 'administrator (dane do uzupełnienia przed publikacją)';
  for (const node of document.querySelectorAll('[data-retention]')) node.textContent = String(service.retentionDays || 90);
  const story = (new URL(location.href)).searchParams.get('historia') || '';
  const safeId = /^[a-z0-9-]{1,80}$/.test(story) ? story : '';
  const subject = 'Zgłoszenie naruszenia'+(safeId?' · '+safeId:'')+' · Wina Handlowca';
  const text = 'Wpis: '+(safeId?'https://winahandlowca.pl/historia/'+safeId+'/':'[podaj link lub tytuł wpisu]')+'\nPowód zgłoszenia: ';
  for (const node of document.querySelectorAll('[data-contact]')) {
    if (ready) {
      const a = document.createElement('a');
      a.textContent = service.email;
      a.href = 'mailto:'+service.email;
      if (node.hasAttribute('data-report')) a.href += '?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(text);
      node.replaceChildren(a);
    } else node.textContent = 'adres redakcji (do uzupełnienia przed publikacją)';
  }
  const ref = document.getElementById('report-id');
  if (ref && safeId) ref.textContent = 'Zgłoszenie dotyczy wpisu „'+safeId+'”.';
}
configureContact();
