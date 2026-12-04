import {award, copy, pick, shareImage} from './zabawy-wspolne.js';

const labelCanvas = document.querySelector('#label-canvas');
const saveLabel = document.querySelector('#save-label');
const labelFile = document.querySelector('#label-file');
const labelStatus = document.querySelector('#label-status');

const wineFields = [
  ['wine-name', 'Chardonnay Ostatniego Dnia Miesiąca', 64],
  ['wine-year', 'Q4 2026', 24],
  ['wine-notes', 'Zimna kawa, ostatni rabat i lekka nuta desperacji.', 180],
  ['wine-strength', '14,5% czystego stresu', 42]
].map(([id, sample, limit]) => ({input: document.getElementById(id), sample, limit}));

const themes = {
  reserva: {paper:'#1d1732', ink:'#f7f1ff', copper:'#f86ab4', leaf:'#352452', frames:[[35,2.7],[45,1],[57,1.3]]},
  mlode: {paper:'#152d27', ink:'#f1ffdf', copper:'#b4e470', leaf:'#285c41', frames:[[42,3],[62,1]]},
  jubileusz: {paper:'#352423', ink:'#fff6e2', copper:'#f7bf64', leaf:'#66413b', frames:[[28,1],[40,4],[54,2],[68,1]]}
};
const theme = document.getElementById('label-theme');
const format = document.getElementById('label-format');
const stamp = document.getElementById('label-stamp');
const sets = [
  ['Reserva Targetowa', 'Koniec kwartału', 'Nuta prognozy i długie, niepewne wykończenie.', '14% optymizmu'],
  ['Młode Wino', 'Pierwszy telefon', 'Świeży aromat nowego kontaktu i jeszcze żadnych załączników.', '8% odwagi'],
  ['Rocznik Jubileuszowy', 'Piąty follow-up', 'Dojrzała cisza z wyczuwalną nutą „wróćmy do tego”.', '15% cierpliwości']
];
const serif = 'Inter, Biuro, sans-serif';
const sans = 'Biuro, Arial, sans-serif';
const labelSize = 1080;

function trackedText(ctx, text, center, y, spacing) {
  const letters = Array.from(text);
  const widths = letters.map(letter => ctx.measureText(letter).width);
  const width = widths.reduce((sum, value) => sum + value, 0) + spacing * (letters.length - 1);
  let x = center - width / 2;
  ctx.save();
  ctx.textAlign = 'left';
  letters.forEach((letter, index) => {
    ctx.fillText(letter, x, y);
    x += widths[index] + spacing;
  });
  ctx.restore();
}

function grapeSeal(ctx, {paper, ink, copper, leaf:leafColor}) {
  ctx.save();
  ctx.translate(540, 238);
  ctx.strokeStyle = copper;
  ctx.lineWidth = 1.2;
  for (const radius of [69, 75]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * .81, radius, -.03, 0, 2 * Math.PI);
    ctx.stroke();
  }
  // Dwie krótkie gałązki i żyłkowany liść, rytowane w tym samym tuszu co litery.
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.stroke(new Path2D('M-6 -12 Q-6 -29 9 -46 Q13 -54 8 -56 M-3 -24 Q-16 -38 -29 -35 Q-40 -31 -34 -24 Q-30 -20 -26 -24'));
  const leaf = new Path2D('M0 -25 Q12 -49 34 -46 L29 -37 L36 -38 L28 -30 L32 -30 Q19 -20 0 -25 Z');
  ctx.fillStyle = leafColor;
  ctx.fill(leaf);
  ctx.stroke(leaf);
  ctx.lineWidth = 1.1;
  ctx.stroke(new Path2D('M1 -25 L31 -43 M8 -29 L13 -38 M13 -31 L22 -32 M18 -35 L22 -42'));
  for (const [x, y, radius] of [[-15,-12,11],[6,-12,11],[21,-1,10],[-23,3,10],[-4,3,11],[12,11,11],[-13,17,11],[0,25,10],[1,41,9]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 1.09, -.24, 0, 2 * Math.PI);
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = .85;
    ctx.stroke(new Path2D(`M${x-5} ${y+2} Q${x-5} ${y+9} ${x+1} ${y+9} M${x-7} ${y} Q${x-7} ${y+6} ${x-4} ${y+8}`));
  }
  ctx.restore();
}

function drawStationery(palette) {
  const {paper, ink, copper} = palette;
  const base = document.createElement('canvas');
  base.width = base.height = labelSize;
  const ctx = base.getContext('2d');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, labelSize, labelSize);
  // Stałe usłojenie papieru zapobiega migotaniu podczas wpisywania.
  let seed = 37;
  function nextFraction() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  ctx.fillStyle = 'rgba(222,210,255,.07)';
  for (let dot = 0; dot < 6000; dot++) {
    ctx.fillRect(nextFraction() * labelSize, nextFraction() * labelSize, 1.2, 1);
  }
  ctx.strokeStyle = ink;
  for (const [inset, line] of palette.frames) {
    ctx.lineWidth = line;
    ctx.strokeRect(inset, inset, labelSize - inset * 2, labelSize - inset * 2);
  }
  for (let corner = 0; corner < 4; corner++) {
    ctx.save();
    ctx.translate(540, 540);
    ctx.rotate(corner * Math.PI / 2);
    ctx.translate(-540, -540);
    ctx.fillStyle = paper;
    ctx.fillRect(54, 54, 59, 59);
    ctx.stroke(new Path2D('M57 122 V95 C88 94 94 86 95 57 H122 M65 103 Q94 98 103 65 M68 69 L77 73 L73 77 Z'));
    ctx.restore();
  }
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = '600 22px ' + sans;
  trackedText(ctx, 'WINA HANDLOWCA', 540, 131, 7);
  grapeSeal(ctx, palette);
  ctx.strokeStyle = copper;
  ctx.lineWidth = 1;
  ctx.stroke(new Path2D('M222 238 H444 M636 238 H858 M263 633 H521 M559 633 H817 M406 920 H674'));
  ctx.fillStyle = ink;
  ctx.fill(new Path2D('M534 633 L540 628 L546 633 L540 638 Z'));
  ctx.font = '500 18px ' + sans;
  trackedText(ctx, 'NUTY SMAKOWE', 540, 682, 4);
  ctx.font = '400 23px ' + serif;
  ctx.fillText('winahandlowca.pl', 540, 976);
  return base;
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/u)) {
    if (!word) continue;
    const candidate = line ? line + ' ' + word : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    // Jedno długie słowo również mieści się w ramce.
    for (const character of word) {
      const part = line + character;
      if (line && ctx.measureText(part).width > maxWidth) {
        lines.push(line);
        line = character;
      } else {
        line = part;
      }
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawFitted(ctx, text, {y, height, width, startSize, family, style = ''}) {
  let lines = [];
  let size = startSize;
  let lineHeight = 0;
  while (size >= 12) {
    ctx.font = `${style} ${size}px ${family}`.trim();
    lines = wrapText(ctx, text, width);
    lineHeight = size * 1.18;
    if (lines.length * lineHeight <= height) break;
    size -= 1;
  }
  ctx.textBaseline = 'middle';
  const firstY = y + height / 2 - (lines.length - 1) * lineHeight / 2;
  lines.forEach((line, index) => ctx.fillText(line, 540, firstY + index * lineHeight, width));
}

function startLabel() {
  if (!labelCanvas || !saveLabel || !labelFile || !labelStatus || wineFields.some(field => !field.input)) return;
  labelCanvas.width = labelCanvas.height = labelSize;
  const ctx = labelCanvas.getContext('2d');
  if (!ctx) {
    saveLabel.disabled = true;
    labelStatus.textContent = 'Ta przeglądarka nie obsługuje podglądu etykiety.';
    return;
  }
  let stationery = drawStationery(themes[theme.value]);
  let version = 0;
  let readyImage;
  let fileUrl = '';
  let readyBlob;
  let downloadPending = false;

  function clearFile() {
    labelFile.hidden = true;
    labelFile.removeAttribute('href');
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = '';
    readyBlob = undefined;
  }

  function labelValues() {
    return wineFields.map(({input, sample}) => input.value.trim() || sample);
  }

  function renderLabel() {
    const currentVersion = ++version;
    clearFile();
    labelStatus.textContent = '';
    const [name, year, notes, strength] = labelValues();
    const {paper, ink, copper} = themes[theme.value];
    labelCanvas.height = format.value === 'portrait' ? 1350 : 1080;
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, labelCanvas.width, labelCanvas.height);
    ctx.save();
    ctx.translate(0, (labelCanvas.height - 1080) / 2);
    ctx.drawImage(stationery, 0, 0);
    ctx.textAlign = 'center';
    ctx.fillStyle = copper;
    drawFitted(ctx, year, {y:329, height:53, width:740, startSize:34, family:serif, style:'italic'});
    ctx.fillStyle = ink;
    drawFitted(ctx, name, {y:393, height:213, width:823, startSize:88, family:serif});
    drawFitted(ctx, notes, {y:699, height:120, width:800, startSize:35, family:serif, style:'italic'});
    drawFitted(ctx, strength, {y:837, height:65, width:775, startSize:32, family:sans});
    if (stamp.value) {
      ctx.save();
      ctx.translate(540, 303);
      ctx.rotate(-.08);
      ctx.fillStyle = copper;
      ctx.strokeStyle = copper;
      ctx.lineWidth = 2;
      ctx.font = 'bold 24px ' + sans;
      ctx.textBaseline = 'middle';
      const width = Math.min(420, ctx.measureText(stamp.value).width) + 32;
      ctx.strokeRect(-width / 2, -18, width, 36);
      ctx.fillText(stamp.value, 0, 0, 420);
      ctx.restore();
    }
    ctx.restore();
    labelCanvas.setAttribute('aria-label', [name, year, notes, strength, stamp.value, 'winahandlowca.pl'].filter(Boolean).map(part => part.replace(/[.!?]+$/, '')).join('. '));
    // Utworzenie obrazu przed kliknięciem pozwala od razu przekazać pobranie do telefonu.
    readyImage = new Promise(resolve => labelCanvas.toBlob(blob => {
      if (currentVersion === version && blob) {
        readyBlob = blob;
        fileUrl = URL.createObjectURL(blob);
      }
      resolve();
    }, 'image/png'));
  }

  wineFields.forEach(({input, sample, limit}) => {
    input.maxLength = limit;
    if (!input.placeholder) input.placeholder = sample;
    input.addEventListener('input', renderLabel);
  });

  function triggerDownload() {
    const name = wineFields[0].input.value.trim() || wineFields[0].sample;
    const slug = name.toLocaleLowerCase('pl').replace(/ł/g, 'l').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = `wina-handlowca-${slug || 'etykieta'}.png`;
    document.body.append(link);
    link.click();
    link.remove();
    labelFile.href = fileUrl;
    labelFile.target = '_blank';
    labelFile.rel = 'noopener';
    labelFile.removeAttribute('download');
    labelFile.hidden = false;
    labelStatus.textContent = 'PNG gotowy. Możesz też otworzyć obraz i zapisać go ręcznie.';
    award('label');
  }

  saveLabel.addEventListener('click', async event => {
    event.preventDefault();
    if (downloadPending) return;
    downloadPending = true;
    try {
      if (!fileUrl) {
        const requestedVersion = version;
        await readyImage;
        if (version !== requestedVersion) return;
      }
      if (!fileUrl) {
        labelStatus.textContent = 'Nie udało się przygotować PNG. Spróbuj ponownie.';
        renderLabel();
        labelStatus.textContent = 'Spróbuj ponownie pobrać etykietę.';
        return;
      }
      triggerDownload();
    } finally {
      downloadPending = false;
    }
  });
  function apply(values) {
    values.forEach((value, index) => {
      wineFields[index].input.value = value.slice(0, wineFields[index].limit);
    });
    renderLabel();
  }

  theme.addEventListener('change', () => {
    stationery = drawStationery(themes[theme.value]);
    renderLabel();
  });
  format.addEventListener('change', renderLabel);
  stamp.addEventListener('change', renderLabel);
  document.getElementById('label-random').addEventListener('click', () => apply(pick(sets)));
  document.getElementById('share-label').addEventListener('click', async () => {
    const requested = version;
    if (!readyBlob) await readyImage;
    if (requested === version && readyBlob) {
      award('label');
      await shareImage(readyBlob, 'wina-handlowca-etykieta.png', labelStatus);
    }
  });

  const shareField = document.getElementById('gift-link');
  document.getElementById('label-gift').addEventListener('click', async () => {
    const gift = {values:labelValues(), theme:theme.value, format:format.value, stamp:stamp.value};
    const bytes = new TextEncoder().encode(JSON.stringify(gift));
    const encoded = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
    const url = new URL('/zabawy/', location.origin);
    url.hash = 'butelka=' + encoded;
    shareField.value = url.href;
    shareField.hidden = false;
    award('gift');
    labelStatus.textContent = await copy(url.href) ? 'Link skopiowany.' : 'Skopiuj link z pola poniżej.';
    shareField.focus();
    shareField.select();
  });

  const giftSection = document.getElementById('butelka-dla-kolegi');
  const giftControl = document.getElementById('gift-open');
  const giftStatus = document.getElementById('gift-status');

  function loadGift() {
    if (!location.hash.startsWith('#butelka=')) return;
    giftSection.hidden = false;
    try {
      const encoded = location.hash.slice('#butelka='.length);
      if (!/^[a-zA-Z0-9_-]{1,2500}$/.test(encoded)) throw Error();
      const bytes = Uint8Array.from(atob(encoded.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0));
      const gift = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes));
      if (!gift || !Array.isArray(gift.values) || gift.values.length !== wineFields.length ||
          !gift.values.every((value, index) => typeof value === 'string' && value.length <= wineFields[index].limit) ||
          !Object.hasOwn(themes, gift.theme) || !['square','portrait'].includes(gift.format) ||
          !Array.from(stamp.options).some(option => option.value === gift.stamp)) throw Error();
      giftControl.disabled = false;
      giftStatus.textContent = 'Ktoś zostawił Ci butelkę z własną etykietą.';
      giftControl.onclick = () => {
        giftControl.disabled = true;
        giftStatus.textContent = 'Korek puszcza…';
        giftSection.classList.add('gift-opening');
        setTimeout(() => {
          theme.value = gift.theme;
          format.value = gift.format;
          stamp.value = gift.stamp;
          stationery = drawStationery(themes[theme.value]);
          apply(gift.values);
          award('gift');
          giftStatus.textContent = 'Butelka otwarta. Zobacz etykietę.';
          const heading = document.querySelector('#etykieta h2');
          heading.tabIndex = -1;
          heading.focus();
          heading.scrollIntoView({block:'start'});
          giftSection.classList.remove('gift-opening');
        }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700);
      };
      giftSection.scrollIntoView({block:'start'});
    } catch {
      giftControl.disabled = true;
      giftStatus.textContent = 'Ten link do butelki jest nieprawidłowy.';
    }
  }

  const storyId = new URL(location.href).searchParams.get('historia');
  if (storyId && /^[a-z0-9-]{1,80}$/.test(storyId) && !location.hash.startsWith('#butelka=')) {
    fetch('/api/historie').then(response => response.json()).then(data => {
      const story = data.stories.find(item => item.id === storyId);
      if (story && wineFields.every(({input}) => !input.value)) apply([story.title, '', story.body, '']);
    }).catch(() => { labelStatus.textContent = 'Nie udało się wczytać historii do etykiety.'; });
  }
  loadGift();
  window.addEventListener('hashchange', loadGift);
  renderLabel();
  if (document.fonts) {
    Promise.allSettled([
      document.fonts.load('40px ' + serif), document.fonts.load('italic 40px ' + serif),
      document.fonts.load('400 22px ' + sans), document.fonts.load('600 22px ' + sans)
    ]).then(() => document.fonts.ready).then(() => {
      stationery = drawStationery(themes[theme.value]);
      renderLabel();
    });
  }
}

startLabel();
