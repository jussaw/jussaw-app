'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

export const SECTIONS = [
  { id: 'hero', label: 'jussaw' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'hobbies', label: 'Hobbies' },
  { id: 'terminal', label: 'Terminal' },
] as const;

// Input that means the reader is scrolling on their own, which ends a pin set by pinSection.
// A nav click's own pointer/key events fire before its click handler, so they cannot undo it.
const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown'] as const;

export interface ActiveSection {
  activeIndex: number;
  /**
   * Marks a section active because the reader asked to go there, and holds it until they
   * scroll on their own. The trigger line alone cannot always land on the target: a section
   * shorter than 40% of the viewport has the next section's top above the line once it is
   * scrolled to the top, and near the end of the page it may not reach the top at all.
   */
  pinSection: (index: number) => void;
}

export function useActiveSection(): ActiveSection {
  const [activeIndex, setActiveIndex] = useState(0);
  const rafRef = useRef(0);
  const pinnedRef = useRef<number | null>(null);

  useEffect(() => {
    const getActive = (): number => {
      // The trigger line sits 40% down from the top of the viewport.
      // The last section whose top is at or above this line is the active one.
      const triggerLine = window.scrollY + window.innerHeight * 0.4;
      let active = 0;
      SECTIONS.forEach(({ id }, i) => {
        const el = document.getElementById(id);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top <= triggerLine) active = i;
      });
      const atBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (atBottom) active = SECTIONS.length - 1;
      return active;
    };

    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setActiveIndex(pinnedRef.current ?? getActive());
      });
    };

    const releasePin = () => {
      pinnedRef.current = null;
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    USER_SCROLL_EVENTS.forEach((type) =>
      window.addEventListener(type, releasePin, { passive: true }),
    );
    return () => {
      window.removeEventListener('scroll', onScroll);
      USER_SCROLL_EVENTS.forEach((type) => window.removeEventListener(type, releasePin));
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const pinSection = useCallback((index: number) => {
    pinnedRef.current = index;
    cancelAnimationFrame(rafRef.current);
    setActiveIndex(index);
  }, []);

  return { activeIndex, pinSection };
}
