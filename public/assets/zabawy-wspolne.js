const badges = {
  label: 'Koneser etykiet',
  gift: 'Poczta butelkowa',
  verdict: 'Protokolant sprzedaży',
  translate: 'Tłumacz korpomowy',
  report: 'Sommelier Kryzysowy',
  quiz: 'Absolwent lejka'
};
let earned = [];
try {
  const saved = JSON.parse(localStorage.getItem('wh-badges'));
  if (Array.isArray(saved)) earned = saved.filter(key => Object.hasOwn(badges, key));
} catch { /* Use badges for the current page. */ }

function renderBadges() {
  const list = document.getElementById('badge-list');
  if (!list) return;
  list.replaceChildren(...Object.entries(badges).map(([key, title]) => {
    const item = document.createElement('li');
    item.textContent = title + (earned.includes(key) ? ' · zdobyta' : ' · do zdobycia');
    return item;
  }));
}
renderBadges();

export function award(key) {
  if (earned.includes(key)) return;
  earned.push(key);
  try { localStorage.setItem('wh-badges', JSON.stringify(earned)); } catch {}
  renderBadges();
}

export function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.className = 'clipboard-helper';
    document.body.append(field);
    const previous = document.activeElement;
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      previous?.focus();
    }
  }
}

export async function shareText(text, status) {
  if (navigator.share) {
    try {
      await navigator.share({text});
      status.textContent = 'Udostępniono.';
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  status.textContent = await copy(text) ? 'Skopiowano do schowka.' : 'Zaznacz tekst i skopiuj go ręcznie.';
}

export function makeCard(canvas, lines) {
  canvas.width = 1080;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1d1732';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#f86ab4';
  ctx.lineWidth = 3;
  ctx.strokeRect(38, 38, 1004, 554);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7f1ff';
  lines.forEach((text, index) => {
    ctx.font = index === 0 ? 'bold 55px Georgia' : '32px Georgia';
    ctx.fillText(text, 540, 147 + index * 64, 900);
  });
  ctx.fillStyle = '#f86ab4';
  ctx.font = '26px Georgia';
  ctx.fillText('Wina Handlowca · winahandlowca.pl', 540, 543);
  canvas.setAttribute('aria-label', lines.join('. '));
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function shareImage(blob, name, status) {
  const file = new File([blob], name, {type:'image/png'});
  if (navigator.canShare?.({files:[file]})) {
    try {
      await navigator.share({files:[file]});
      status.textContent = 'Udostępniono PNG.';
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  download(blob, name);
  status.textContent = 'PNG pobrany. Możesz dołączyć go do wiadomości.';
}
