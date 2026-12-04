const list = document.getElementById('translation-editor-queue');
const status = document.getElementById('translation-editor-status');
const url = '/redakcja/tlumaczenia';

function field(form, label, name, control) {
  const container = document.createElement('label');
  container.textContent = label;
  control.name = name;
  control.required = true;
  container.append(control);
  form.append(container);
  return control;
}

function render(entry) {
  const form = document.createElement('form');
  form.className = 'story';
  const heading = document.createElement('h3');
  heading.textContent = entry.status === 'pending' ? 'Czeka na decyzję' : 'Opublikowane';
  form.append(heading);
  const speaker = field(form, 'Kto mówi?', 'speaker', document.createElement('select'));
  speaker.add(new Option('Klient'));
  speaker.add(new Option('Szef'));
  speaker.value = entry.speaker;
  const phrase = field(form,'Zdanie','phrase',document.createElement('input'));
  phrase.maxLength = 180;
  phrase.value = entry.phrase;
  const meaning = field(form,'Tłumaczenie','meaning',document.createElement('textarea'));
  meaning.maxLength = 400;
  meaning.value = entry.meaning;
  const actions = document.createElement('div');
  actions.className = 'actions';
  for (const [action,label] of [['publish','Publikuj'], ['edit','Popraw'], ['reject',entry.status === 'pending' ? 'Odrzuć' : 'Wycofaj']]) {
    if (action === 'publish' && entry.status === 'published') continue;
    const button = document.createElement('button');
    button.type = 'submit';
    button.value = action;
    button.className = 'button ghost';
    button.textContent = label;
    button.formNoValidate = action === 'reject';
    actions.append(button);
  }
  form.append(actions);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const action = event.submitter?.value;
    if (!action || (action === 'reject' && !confirm('Usunąć propozycję?'))) return;
    for (const button of actions.children) button.disabled = true;
    try {
      const response = await fetch(url,{
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...Object.fromEntries(new FormData(form)), action, id:entry.id, revision:entry.revision})
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      status.textContent = 'Zapisano decyzję.';
      await load();
    } catch (error) {
      status.textContent = error.message || 'Nie udało się zapisać decyzji.';
      for (const button of actions.children) button.disabled = false;
    }
  });
  return form;
}

async function load() {
  const response = await fetch(url);
  if (!response.ok) throw Error('Nie udało się wczytać propozycji.');
  const {translations} = await response.json();
  list.replaceChildren(...translations.map(render));
  if (!translations.length) list.textContent = 'Brak propozycji.';
}

load().catch(error => {status.textContent = error.message;});
