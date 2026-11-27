const stage = document.querySelector('.bottle-stage');
const bottle = stage.querySelector('#bottle');
const reflection = stage.querySelector('#reflection');
const hint = stage.querySelector('#hint');
const trigger = stage.querySelector('#bottle-trigger');
const exhibit = stage.querySelector('.bottle-exhibit');
const card = stage.querySelector('#reward');
const heading = stage.querySelector('#bottle-heading');
const reasons = Array.from(card.querySelectorAll('.bottle-reason'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const precisePointer = matchMedia('(hover: hover) and (pointer: fine)');
let clicks = 0;
let current = 0;
let revealTimer;
let openControl = bottle;

function showReason(index) {
  reasons[current].hidden = true;
  current = (index + reasons.length) % reasons.length;
  reasons[current].hidden = false;
}

stage.querySelector('#previous').addEventListener('click', () => showReason(current - 1));
stage.querySelector('#next').addEventListener('click', () => showReason(current + 1));
card.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showReason(current + (event.key === 'ArrowRight' ? 1 : -1));
  }
});

function pose(x, y) {
  bottle.style.setProperty('--rx', `${-10 * y}deg`);
  bottle.style.setProperty('--ry', `${18 * x}deg`);
  bottle.style.setProperty('--rz', `${-4 + 5 * x}deg`);
  stage.style.setProperty('--scene-x', `${-3 * x}px`);
  stage.style.setProperty('--scene-y', `${-2 * y}px`);
  reflection.setAttribute('transform', `translate(${8 * x} 0)`);
}

stage.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || reducedMotion.matches || !precisePointer.matches) return;
  const bounds = stage.getBoundingClientRect();
  pose(2 * (event.clientX - bounds.left) / bounds.width - 1,
       2 * (event.clientY - bounds.top) / bounds.height - 1);
});
stage.addEventListener('pointerleave', () => pose(0, 0));

function closeBottle() {
  clearTimeout(revealTimer);
  clicks = 0;
  card.hidden = true;
  stage.classList.remove('revealed');
  exhibit.inert = false;
  openControl.focus({preventScroll: true});
  bottle.classList.remove('open', 'started');
  bottle.style.removeProperty('--lift');
  bottle.setAttribute('aria-label', 'Odkorkuj butelkę');
  bottle.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-expanded', 'false');
  hint.textContent = 'Kliknij butelkę, aby odkorkować (0/3)';
  showReason(0);
}

function uncork(event) {
  if (clicks === 3) return;
  openControl = event.currentTarget;
  clicks++;
  bottle.classList.add('started');
  bottle.style.setProperty('--lift', `${-4 * clicks}px`);
  hint.textContent = `Kliknij butelkę, aby odkorkować (${clicks}/3)`;
  if (clicks < 3) return;
  bottle.classList.add('open');
  bottle.setAttribute('aria-label', 'Zamknij butelkę');
  hint.textContent = 'Butelka otwarta (3/3)';
  revealTimer = setTimeout(() => {
    card.hidden = false;
    stage.classList.add('revealed');
    bottle.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-expanded', 'true');
    heading.focus({preventScroll: true});
    exhibit.inert = true;
    heading.scrollIntoView({block: 'nearest'});
  }, reducedMotion.matches ? 0 : 350);
}

bottle.addEventListener('click', uncork);
trigger.addEventListener('click', uncork);

stage.querySelector('#close').addEventListener('click', closeBottle);
