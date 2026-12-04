import {drawReactions} from './glosy.js';

const storageKey = 'wh-bottle-seen';
const slowOpening = 7000;
const fastOpening = 3000;
const acceleration = 1000;
const corkFlight = 320;

export function startBottle(stories, reportUrl) {
  const stage = document.querySelector('.bottle-stage');
  const bottle = stage.querySelector('#bottle');
  const trigger = stage.querySelector('#bottle-trigger');
  const hint = stage.querySelector('#hint');
  const status = stage.querySelector('#bottle-status');
  const exhibit = stage.querySelector('.bottle-exhibit');
  const reward = stage.querySelector('#reward');
  const heading = stage.querySelector('#bottle-heading');
  const reaction = stage.querySelector('#bottle-reaction');
  const shareStatus = stage.querySelector('#share-status');
  const shareLink = stage.querySelector('#share-link');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const precisePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let started;
  let deadline;
  let frame;
  let revealTimer;
  let story;
  let openControl = bottle;
  let seen = new Set();

  function clearShare() {
    shareLink.hidden = true;
    shareStatus.textContent = '';
  }

  function drawStory() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(saved)) seen = new Set(saved);
    } catch { /* The in-memory cycle still works. */ }

    let available = stories.filter(item => !seen.has(item.id));
    if (!available.length) {
      seen.clear();
      available = stories;
    }
    story = available[Math.floor(Math.random() * available.length)];
    seen.add(story.id);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...seen]));
    } catch { /* The in-memory cycle still works. */ }

    clearShare();
    heading.textContent = story.title;
    stage.querySelector('#bottle-story').textContent = story.body;
    stage.querySelector('#report-story').href = reportUrl(story.id);
    reaction.replaceChildren();
    reaction.dataset.reaction = story.id;
    drawReactions();
  }

  function reveal() {
    cancelAnimationFrame(frame);
    drawStory();
    reward.hidden = false;
    stage.classList.add('revealed');
    exhibit.inert = true;
    bottle.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-expanded', 'true');
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: 'nearest'});
  }

  function animate(now) {
    if (!reducedMotion.matches) {
      const remaining = deadline - now;
      if (remaining <= corkFlight) {
        bottle.classList.add('open');
      } else {
        const progress = (now - started) / (deadline - started - corkFlight);
        bottle.style.setProperty('--lift', `${-12 * progress}px`);
      }
    }
    frame = requestAnimationFrame(animate);
  }

  function uncork(event) {
    if (!reward.hidden) return;
    const now = performance.now();

    if (started === undefined) {
      openControl = event.currentTarget;
      started = now;
      deadline = now + slowOpening;
      bottle.classList.add('started');
      bottle.setAttribute('aria-label', 'Przyspiesz odkorkowanie');
      hint.textContent = 'Przyspiesz odkorkowanie';
      status.textContent = 'Korek się podnosi.';
      frame = requestAnimationFrame(animate);
    } else {
      deadline = Math.min(deadline, Math.max(started + fastOpening, now, deadline - acceleration));
    }

    clearTimeout(revealTimer);
    revealTimer = setTimeout(reveal, Math.max(0, deadline - performance.now()));
  }

  function closeBottle() {
    reward.hidden = true;
    stage.classList.remove('revealed');
    exhibit.inert = false;
    bottle.classList.remove('started', 'open');
    bottle.style.removeProperty('--lift');
    bottle.setAttribute('aria-label', 'Odkorkuj butelkę');
    bottle.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-expanded', 'false');
    hint.textContent = 'Odkorkuj butelkę';
    status.textContent = '';
    started = undefined;
    openControl.focus({preventScroll: true});
  }

  async function shareStory() {
    const shared = story;
    const url = new URL('/', location.origin);
    url.hash = 'historia-' + shared.id;
    const href = url.href;
    clearShare();

    if (navigator.share) {
      try {
        await navigator.share({title: shared.title, url: href});
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(href);
      if (story === shared && !reward.hidden) shareStatus.textContent = 'Link skopiowany.';
    } catch {
      if (story !== shared || reward.hidden) return;
      shareLink.value = href;
      shareLink.hidden = false;
      shareStatus.textContent = 'Skopiuj link z pola poniżej.';
      shareLink.focus();
      shareLink.select();
    }
  }

  function pose(x, y) {
    bottle.style.setProperty('--rx', `${-10 * y}deg`);
    bottle.style.setProperty('--ry', `${18 * x}deg`);
    bottle.style.setProperty('--rz', `${-4 + 5 * x}deg`);
    stage.style.setProperty('--scene-x', `${-3 * x}px`);
    stage.style.setProperty('--scene-y', `${-2 * y}px`);
    stage.querySelector('#reflection').setAttribute('transform', `translate(${8 * x} 0)`);
  }

  stage.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reducedMotion.matches || !precisePointer.matches || exhibit.inert) return;
    const bounds = stage.getBoundingClientRect();
    pose(2 * (event.clientX - bounds.left) / bounds.width - 1,
         2 * (event.clientY - bounds.top) / bounds.height - 1);
  });
  stage.addEventListener('pointerleave', () => pose(0, 0));
  bottle.addEventListener('click', uncork);
  trigger.addEventListener('click', uncork);
  stage.querySelector('#close').addEventListener('click', closeBottle);
  stage.querySelector('#next-story').addEventListener('click', () => {
    drawStory();
    heading.focus({preventScroll: true});
    reward.scrollTop = 0;
  });
  stage.querySelector('#share-story').addEventListener('click', shareStory);
  bottle.disabled = false;
  trigger.disabled = false;
}
