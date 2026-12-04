import {drawReactions, loadCounts} from './glosy.js';
import {startBottle} from './butelka.js';

const $ = id => document.getElementById(id);
const dateFormat = new Intl.DateTimeFormat('pl-PL', {timeZone:'Europe/Warsaw', dateStyle:'long'});
const reportUrl = id => '/zglos-naruszenie/?historia=' + encodeURIComponent(id);

function el(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function card(story, featured = false) {
  const node = el('article', '', 'story');
  if (!featured) node.id = 'historia-' + story.id;
  node.tabIndex = -1;
  node.append(el('h3', story.title), el('p', story.body));
  const attribution = [story.author, story.date && dateFormat.format(new Date(story.date))].filter(Boolean).join(' · ');
  if (attribution) node.append(el('p', attribution, 'meta'));

  const foot = el('div', '', 'story-foot');
  const reaction = el('div');
  reaction.dataset.reaction = story.id;
  const link = el('a', 'Otwórz historię', 'story-link');
  link.href = '/historia/' + story.id + '/';
  const report = el('a', 'Zgłoś', 'report-link');
  report.href = reportUrl(story.id);
  report.setAttribute('aria-label', 'Zgłoś naruszenie w historii „' + story.title + '”');
  foot.append(reaction, link, report);
  node.append(foot);
  return node;
}

function showCatalogue({categories, stories}) {
  let active = '';
  let order = 'newest';
  let randomId;
  let counts = {};
  const scores = story => Object.values(counts[story.id] || {znam:story.znam, boli:story.boli, zasluzyl:story.zasluzyl})
    .reduce((sum, count) => sum + count, 0);

  const featured = stories.find(story => story.featured);
  if (featured) {
    $('featured-story').append(card(featured, true));
    $('featured').hidden = false;
  }

  function render() {
    const available = active ? stories.filter(story => story.category === active) : stories;
    let visible = available;
    if (order === 'best') visible = [...available].sort((a,b) => scores(b) - scores(a));
    if (order === 'random' && available.length) {
      const candidates = available.filter(story => story.id !== randomId);
      const pool = candidates.length ? candidates : available;
      const selection = pool[Math.floor(Math.random() * pool.length)];
      randomId = selection.id;
      visible = [selection];
    }
    $('stories').replaceChildren(...visible.map(story => card(story)));
    $('data-status').textContent = visible.length ? '' : 'Brak historii w tym szczepie.';
    for (const button of $('szczepy').children) button.setAttribute('aria-pressed', String(button.dataset.id === active));
    for (const button of $('story-order').children) button.setAttribute('aria-pressed', String(button.dataset.order === order));
    const category = categories.find(item => item.id === active);
    $('selection').hidden = !category;
    $('grape-name').textContent = category?.name || '';
    $('grape-note').textContent = category?.note || '';
    drawReactions();
  }

  for (const group of [{id:'',name:'Wszystkie'}, ...categories]) {
    const button = el('button', group.name, 'grape');
    button.type = 'button';
    button.dataset.id = group.id;
    button.setAttribute('aria-controls', 'stories');
    button.addEventListener('click', () => {active = group.id; render();});
    $('szczepy').append(button);
    if (group.id) $('submit-grape').add(new Option(group.name, group.id));
  }
  for (const button of $('story-order').children) {
    button.addEventListener('click', () => {
      order = button.dataset.order;
      render();
      if (order === 'best') loadCounts().then(latest => {
        counts = latest;
        if (order === 'best') render();
      });
    });
  }

  function followHash() {
    const story = stories.find(item => '#historia-' + item.id === location.hash);
    if (!story) return;
    active = story.category;
    order = 'newest';
    render();
    requestAnimationFrame(() => {
      const node = $('historia-' + story.id);
      node?.focus({preventScroll:true});
      node?.scrollIntoView({block:'center'});
    });
  }

  render();
  followHash();
  window.addEventListener('hashchange', followHash);
  loadCounts().then(latest => { counts = latest; });
}

const form = $('submit-story');
let submissionId;
form.addEventListener('input', () => { submissionId = undefined; });
form.addEventListener('submit', async event => {
  event.preventDefault();
  const status = $('send-status');
  const submit = $('send-story');
  if (submit.disabled) return;
  const input = new FormData(form);
  submissionId ||= crypto.randomUUID();
  submit.disabled = true;
  status.textContent = 'Wysyłanie…';
  try {
    const res = await fetch('/api/zgloszenie', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...Object.fromEntries(input), accept:form.elements.accept.checked, submissionId})
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.received) throw Error(data.error || 'Brak potwierdzenia. Spróbuj ponownie.');
    form.reset();
    submissionId = undefined;
    status.textContent = 'Historia czeka na decyzję redakcji.';
  } catch (err) {
    status.textContent = err.message === 'Failed to fetch' ? 'Brak połączenia. Twoja historia pozostała w polu.' : err.message;
  } finally {
    submit.disabled = false;
  }
});

fetch('/api/historie').then(response => {
  if (!response.ok) throw Error();
  return response.json();
}).then(catalogue => {
  showCatalogue(catalogue);
  if (catalogue.stories.length) startBottle(catalogue.stories, reportUrl);
}).catch(() => {
  $('data-status').textContent = 'Nie udało się wczytać Karty Win. Odśwież stronę.';
  $('hint').textContent = 'Historie niedostępne. Odśwież stronę.';
});
