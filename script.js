document.documentElement.classList.add('js');

const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function closeMenu() {
  if (!menuToggle || !siteNav) return;
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Open navigation');
  siteNav.classList.remove('is-open');
  document.body.classList.remove('menu-open');
}

menuToggle?.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
  siteNav?.classList.toggle('is-open', !isOpen);
  document.body.classList.toggle('menu-open', !isOpen);
});

siteNav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });

const revealItems = [...document.querySelectorAll('.reveal')];
const independentRevealItems = [...document.querySelectorAll('.story-copy')];
const scrollLinkedItems = reduceMotion ? [] : revealItems.filter((item) => !independentRevealItems.includes(item));
const wordHeadings = [];

if (!reduceMotion) {
  document.querySelectorAll('.hero h1, .section-shell h2').forEach((heading) => {
    if (heading.closest('#contact')) return;
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    let wordIndex = 0;
    textNodes.forEach((textNode) => {
      if (!textNode.nodeValue.trim()) return;
      const fragment = document.createDocumentFragment();
      textNode.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) fragment.append(document.createTextNode(part));
        else {
          const word = document.createElement('span');
          word.className = 'scroll-word';
          word.textContent = part;
          fragment.append(word);
          wordIndex += 1;
        }
      });
      textNode.replaceWith(fragment);
    });
    wordHeadings.push({ heading, words: [...heading.querySelectorAll('.scroll-word')] });
  });

  scrollLinkedItems.forEach((item) => item.classList.add('scroll-linked'));
}

if ('IntersectionObserver' in window && !reduceMotion) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -32px 0px' });
  independentRevealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

const progressBar = document.querySelector('#progress-bar');
const driftItems = reduceMotion ? [] : document.querySelectorAll('.hero-visual, .snapshot-item, .principle-card, .featured-role, .timeline-card:nth-child(odd), .education-card, .impact-card, .mission-card, .trip-card, .toolkit-column');
const hero = document.querySelector('.hero');
const portrait = document.querySelector('.portrait');
const timeline = document.querySelector('.timeline-list');
let framePending = false;

function clamp(value, min = 0, max = 1) { return Math.max(min, Math.min(max, value)); }

function updateScrollEffects() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
  if (progressBar) progressBar.style.width = `${clamp(progress) * 100}%`;

  if (!reduceMotion) {
    const viewportHeight = window.innerHeight;
    const revealStart = viewportHeight * 0.86;
    const revealEnd = viewportHeight * 0.38;
    const revealDistance = revealStart - revealEnd;

    scrollLinkedItems.forEach((item) => {
      const bounds = item.getBoundingClientRect();
      const itemProgress = clamp((revealStart - bounds.top) / revealDistance);
      item.style.setProperty('--scroll-reveal', itemProgress.toFixed(3));
    });

    wordHeadings.forEach(({ heading, words }) => {
      const bounds = heading.getBoundingClientRect();
      const headingProgress = clamp((revealStart - bounds.top) / revealDistance);
      words.forEach((word, index) => {
        const stagger = words.length > 1 ? (index / (words.length - 1)) * 0.62 : 0;
        const wordProgress = clamp((headingProgress - stagger) / 0.38);
        word.style.setProperty('--word-progress', wordProgress.toFixed(3));
      });
    });

    if (hero && portrait) {
      const bounds = hero.getBoundingClientRect();
      const travel = Math.max(1, bounds.height + viewportHeight);
      const heroProgress = clamp((viewportHeight - bounds.top) / travel);
      portrait.style.setProperty('--portrait-zoom', (1 + heroProgress * 0.045).toFixed(3));
      hero.style.setProperty('--hero-parallax', `${(-heroProgress * 18).toFixed(1)}px`);
    }

    if (timeline) {
      const bounds = timeline.getBoundingClientRect();
      const start = bounds.top + 22;
      const end = Math.max(start + 1, bounds.bottom - 22);
      const timelineProgress = clamp((viewportHeight * 0.72 - start) / (end - start));
      timeline.style.setProperty('--timeline-progress', timelineProgress.toFixed(3));
    }

    const center = viewportHeight * 0.5;
    driftItems.forEach((item) => {
      const bounds = item.getBoundingClientRect();
      const itemCenter = bounds.top + bounds.height * 0.5;
      const drift = Math.max(-6, Math.min(6, (center - itemCenter) * 0.008));
      item.style.setProperty('--scroll-drift', `${drift.toFixed(2)}px`);
    });
  }
  framePending = false;
}

function queueScrollEffects() {
  if (framePending) return;
  window.requestAnimationFrame(updateScrollEffects);
  framePending = true;
}

window.addEventListener('scroll', queueScrollEffects, { passive: true });
window.addEventListener('resize', queueScrollEffects, { passive: true });
updateScrollEffects();
