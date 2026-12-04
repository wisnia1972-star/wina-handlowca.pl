const queue = document.getElementById('editor-queue');
const status = document.getElementById('editor-status');
const confirmations = {reject:'Odrzucić i usunąć zgłoszenie?', withdraw:'Wycofać historię i usunąć jej reakcje?'};
const messages = {edit:'Poprawka zapisana.', publish:'Historia opublikowana.', reject:'Zgłoszenie usunięte.', withdraw:'Historia wycofana.', feature:'Wybrano Wino tygodnia.'};

function field(form, label, name, control) {
  const wrapper = document.createElement('label');
  wrapper.textContent = label;
  control.name = name;
  wrapper.append(control);
  form.append(wrapper);
  return control;
}

function button(label, action, disabled = false) {
  const node = document.createElement('button');
  node.type = 'submit';
  node.value = action;
  node.className = 'button ghost';
  node.textContent = label;
  node.disabled = disabled;
  if (confirmations[action]) node.formNoValidate = true;
  return node;
}

function render(story, categories) {
  const form = document.createElement('form');
  form.className = 'story';
  const heading = document.createElement('h3');
  heading.textContent = story.status === 'pending' ? 'Czeka na decyzję' : story.featured ? 'Wina tygodnia' : 'Opublikowana';
  form.append(heading);
  const title = field(form, 'Tytuł', 'title', document.createElement('input'));
  title.value = story.title;
  title.required = true;
  title.maxLength = 120;
  const author = field(form, 'Pseudonim', 'author', document.createElement('input'));
  author.value = story.author || '';
  author.maxLength = 40;
  const category = field(form, 'Szczep', 'category', document.createElement('select'));
  for (const item of categories) category.add(new Option(item.name, item.id));
  category.value = story.category;
  const body = field(form, 'Historia', 'story', document.createElement('textarea'));
  body.value = story.body;
  body.rows = 5;
  body.required = true;
  body.minLength = 15;
  body.maxLength = 1600;
  const actions = document.createElement('div');
  actions.className = 'actions';
  if (story.status === 'pending') {
    actions.append(button('Publikuj', 'publish'), button('Popraw', 'edit'), button('Odrzuć', 'reject'));
  } else {
    actions.append(button('Popraw', 'edit'), button('Ustaw jako Wino tygodnia', 'feature', Boolean(story.featured)), button('Wycofaj', 'withdraw'));
  }
  form.append(actions);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const action = event.submitter?.value;
    if (!action || (confirmations[action] && !confirm(confirmations[action]))) return;
    const data = {...Object.fromEntries(new FormData(form)), action, id:story.id, revision:story.revision};
    const enabled = [...actions.querySelectorAll('button:not(:disabled)')];
    enabled.forEach(control => {control.disabled = true;});
    try {
      const response = await fetch('/redakcja/api', {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      status.textContent = messages[action];
      await load();
    } catch (error) {
      status.textContent = error.message || 'Nie udało się zapisać zmiany.';
      enabled.forEach(control => {control.disabled = false;});
    }
  });
  return form;
}

async function load() {
  const response = await fetch('/redakcja/api');
  if (!response.ok) throw Error('Nie udało się wczytać panelu.');
  const {stories, categories} = await response.json();
  queue.replaceChildren(...stories.map(story => render(story, categories)));
}

load().catch(error => {status.textContent = error.message;});
