import { useEffect, useRef } from 'react';

/**
 * Attaches a `is-revealed` class to the returned ref's element the first
 * time it scrolls into the viewport. Pairs with the `.reveal-on-scroll`
 * utility class in index.css for a subtle, professional fade/slide-in
 * effect instead of everything animating in at once on page load.
 *
 * Respects prefers-reduced-motion by revealing immediately.
 */
const useRevealOnScroll = (options = {}) => {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      node.classList.add('is-revealed');
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.add('is-revealed');
          observer.unobserve(node);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px', ...options }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [options]);

  return ref;
};

export default useRevealOnScroll;
