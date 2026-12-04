import {loadCounts} from './glosy.js';

const article = document.getElementById('shared-story');
const title = article.querySelector('h1').textContent;
const story = document.getElementById('shared-story-text').textContent;

function wrap(ctx, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/u)) {
    const combined = line ? line + ' ' + word : word;
    if (ctx.measureText(combined).width <= width) {
      line = combined;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const char of word) {
      if (ctx.measureText(line + char).width > width) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

document.getElementById('story-png').addEventListener('click', () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  const context = canvas.getContext('2d');
  if (!context) return;
  const titleFont = 'bold 60px Georgia';
  const storyFont = '38px Georgia';
  context.font = titleFont;
  const heading = wrap(context, title, 900);
  context.font = storyFont;
  const body = wrap(context, story, 900);
  canvas.height = Math.max(630, 248 + heading.length * 70 + body.length * 52);
  context.fillStyle = '#1d1732';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = '#f86ab4';
  context.lineWidth = 2;
  context.strokeRect(38, 38, canvas.width - 76, canvas.height - 76);
  context.fillStyle = '#f7f1ff';
  context.font = titleFont;
  heading.forEach((line, i) => context.fillText(line, 90, 133 + i * 70));
  context.font = storyFont;
  body.forEach((line, i) => context.fillText(line, 90, 166 + heading.length * 70 + i * 52));
  context.fillStyle = '#f86ab4';
  context.font = '26px Georgia';
  context.fillText('Wina Handlowca · winahandlowca.pl', 90, canvas.height - 86);

  canvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'wina-handlowca-' + article.dataset.story + '.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, 'image/png');
});

loadCounts();
