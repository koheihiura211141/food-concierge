// Content stays visible if animation APIs are unavailable. Observe only home sections.
export function revealHomeSections(main) {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches || !window.IntersectionObserver || !main.animate) return;
  const sections = [...main.querySelectorAll(':scope > section.section')];
  if (!sections.length) return;
  const animations = new Set();
  const stop = () => {
    observer.disconnect();
    for (const animation of animations) animation.cancel();
    animations.clear();
    preference.removeEventListener('change', onChange);
  };
  const onChange = event => { if (event.matches) stop(); };
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      sections.splice(sections.indexOf(entry.target), 1);
      // Keep anchor navigation and keyboard focus immediate.
      if (!entry.target.matches(':target') && !entry.target.contains(document.activeElement)) {
        const animation = entry.target.animate([
          { opacity: 0, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 250, easing: 'ease-out' });
        animations.add(animation);
        animation.finished.then(() => {
          animations.delete(animation);
          if (!sections.length && !animations.size) stop();
        }, () => animations.delete(animation));
      }
      if (!sections.length && !animations.size) stop();
    }
  }, { threshold: 0 });
  preference.addEventListener('change', onChange);
  sections.forEach(section => observer.observe(section));
}
