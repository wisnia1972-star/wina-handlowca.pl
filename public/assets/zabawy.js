import {getData} from './dane.js';
import {startWheel} from './kolo.js';
import {award, copy, download, makeCard, pick, shareImage, shareText} from './zabawy-wspolne.js';

const $ = id => document.getElementById(id);
const change = (id, listener) => $(id).addEventListener('change', listener);
const click = (id, listener) => $(id).addEventListener('click', listener);

function startTranslator(translations) {
  const selector = $('phrase');
  const status = $('translation-status');
  let visible = [];
  const selected = () => visible[selector.selectedIndex];
  const sync = () => {
    $('meaning').textContent = selected()?.meaning || 'Brak zdań.';
    status.textContent = '';
  };
  function filter() {
    visible = translations.filter(item => !$('speaker').value || item.speaker === $('speaker').value);
    selector.replaceChildren(...visible.map(item => new Option(item.speaker + ' · ' + item.phrase)));
    sync();
  }
  change('speaker', filter);
  change('phrase', sync);
  click('next-phrase', () => {
    const indices = visible.map((_, index) => index).filter(index => index !== selector.selectedIndex);
    if (indices.length) selector.selectedIndex = pick(indices);
    sync();
    award('translate');
  });
  click('daily-phrase', () => {
    const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Warsaw', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
    const day = Math.floor(Date.parse(today) / 86400000);
    $('speaker').value = '';
    filter();
    selector.selectedIndex = day % visible.length;
    sync();
    award('translate');
  });
  const quote = () => selected() && selected().phrase + '\n' + selected().meaning;
  click('copy-phrase', async () => {
    if (quote()) status.textContent = await copy(quote()) ? 'Skopiowano do schowka.' : 'Skopiuj zaznaczając tekst.';
  });
  click('share-phrase', () => {if (quote()) shareText(quote(), status);});
  filter();

  $('translation-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button');
    if (button.disabled) return;
    button.disabled = true;
    const data = Object.fromEntries(new FormData(form));
    try {
      const result = await fetch('/api/tlumaczenia', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({...data, accept:form.elements.accept.checked})
      });
      const response = await result.json();
      if (!result.ok) throw Error(response.error);
      form.reset();
      $('translation-submit-status').textContent = 'Propozycja czeka na decyzję redakcji.';
    } catch (error) {
      $('translation-submit-status').textContent = error.message || 'Nie udało się wysłać propozycji.';
    } finally { button.disabled = false; }
  });
}

function startReport({reports, tones}) {
  click('rescue', () => {
    const report = reports[$('report-situation').value];
    const tone = tones[$('report-tone').value];
    const confidence = 35 + Math.floor(Math.random() * 61);
    $('excuse').textContent = [
      'Temat: ' + report.subject, '', 'Cześć,', pick(report.causes),
      pick(tone.phrases), pick(tone.actions), '', 'Dzięki!'
    ].join('\n');
    $('report-score').textContent = 'Szef uwierzy na ' + confidence + '% · skala satyryczna';
    $('excuse-box').hidden = false;
    $('copy-status').textContent = '';
    award('report');
  });
  click('copy-excuse', async () => {
    $('copy-status').textContent = await copy($('excuse').textContent) ? 'Mail skopiowany.' : 'Zaznacz i skopiuj mail ręcznie.';
  });
}

function startCourt(court) {
  const preview = $('verdict-preview');
  function verdict() {
    const lines = ['Winny', 'Zarzut: ' + $('charge').value, pick(court.twists), pick(court.grounds), pick(court.penalties)];
    $('verdict').textContent = 'Winny. ' + lines.slice(2).join(' ');
    const name = $('court-name').value.trim();
    if (name) lines[1] += ' · ' + name;
    makeCard(preview, lines);
    preview.hidden = false;
    $('share-verdict').disabled = false;
    award('verdict');
  }
  startWheel(verdict);
  click('coffee', () => {
    const names = $('team-names').value.split(',').map(name => name.trim().slice(0,40)).filter(Boolean);
    if (names.length < 2) {
      $('court-status').textContent = 'Wpisz co najmniej dwa imiona.';
      return;
    }
    makeCard(preview, ['Kto stawia kawę?', pick(names), 'Wyrok: jedna runda dla zespołu.']);
    preview.hidden = false;
    $('share-verdict').disabled = false;
    $('court-status').textContent = 'Wynik losowania jest na obrazku.';
    award('verdict');
  });
  click('share-verdict', () => preview.toBlob(blob => {
    if (blob) shareImage(blob, 'wina-handlowca-werdykt.png', $('court-status'));
  }, 'image/png'));
}

function startQuiz(quiz) {
  const form = $('quiz-form');
  const image = document.createElement('canvas');
  const imageButton = $('quiz-image');
  for (const [index, [question, options]] of quiz.entries()) {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = question;
    group.append(legend);
    options.forEach((answer, answerIndex) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'question-' + index;
      input.value = answerIndex;
      input.required = true;
      label.append(input, ' ' + answer);
      group.append(label);
    });
    form.append(group);
  }
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'button wine';
  submit.textContent = 'Sprawdź wynik';
  form.append(submit);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const score = quiz.filter((question, index) => Number(data.get('question-' + index)) === question[2]).length;
    const rank = score < 4 ? 'Świeżak' : score < 8 ? 'Koneser Korpomowy' : 'Sommelier Lejka';
    $('quiz-result').textContent = rank + ' · ' + score + '/' + quiz.length;
    makeCard(image, ['Co klient miał na myśli?', rank, score + '/' + quiz.length]);
    imageButton.hidden = false;
    award('quiz');
  });
  form.addEventListener('change', () => {
    imageButton.hidden = true;
    $('quiz-result').textContent = '';
  });
  click('quiz-image', () => image.toBlob(blob => {
    if (blob) download(blob, 'wina-handlowca-wynik.png');
  }, 'image/png'));
}

getData('teksty').then(async data => {
  startCourt(data.court);
  startReport(data);
  startQuiz(data.quiz);
  let additions = [];
  try {
    const response = await fetch('/api/tlumaczenia');
    if (response.ok) additions = (await response.json()).translations;
  } catch { /* The built-in translations remain available. */ }
  startTranslator([...data.translations, ...additions]);
}).catch(() => { $('meaning').textContent = 'Nie udało się wczytać tekstów. Odśwież stronę.'; });
