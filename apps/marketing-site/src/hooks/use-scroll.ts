import { useEffect } from "react";
import type { RefObject } from "react";

interface CounterTickInput {
  now: number;
  start: number;
  durationMs: number;
  to: number;
}

export const counterTick = ({ now, start, durationMs, to }: CounterTickInput): number => {
  const p = Math.min(Math.max((now - start) / durationMs, 0), 1);
  const eased = 1 - Math.pow(1 - p, 3);
  if (p >= 1) return to;
  return Math.floor(eased * to);
};

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface MagneticInput {
  cursorX: number;
  cursorY: number;
  rect: Rect;
  strength: number;
}

export const magneticDelta = ({ cursorX, cursorY, rect, strength }: MagneticInput) => {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  return {
    dx: (cursorX - cx) * strength,
    dy: (cursorY - cy) * strength,
  };
};

interface TiltInput {
  cursorX: number;
  cursorY: number;
  rect: Rect;
  max: number;
}

const denormZero = (n: number): number => (n === 0 ? 0 : n);

export const tiltAngles = ({ cursorX, cursorY, rect, max }: TiltInput) => {
  const x = (cursorX - rect.left) / rect.width - 0.5;
  const y = (cursorY - rect.top) / rect.height - 0.5;
  return {
    rotateY: denormZero(x * max),
    rotateX: denormZero(-y * max),
  };
};

export const useReveal = () => {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -80px 0px" },
    );
    const els = document.querySelectorAll<HTMLElement>(".fade-up, .reveal-words");
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
};

interface HScrollProgressInput {
  containerTop: number;
  containerHeight: number;
  viewportHeight: number;
}

export const hScrollProgress = ({
  containerTop,
  containerHeight,
  viewportHeight,
}: HScrollProgressInput): number => {
  const total = containerHeight - viewportHeight;
  if (total <= 0) return 0;
  const scrolled = Math.min(Math.max(-containerTop, 0), total);
  return scrolled / total;
};

export const useHScroll = (ref: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const wrap = ref.current;
    if (!wrap) return;
    const track = wrap.querySelector<HTMLElement>(".hscroll-track");
    if (!track) return;
    const onScroll = () => {
      const rect = wrap.getBoundingClientRect();
      const p = hScrollProgress({
        containerTop: rect.top,
        containerHeight: wrap.offsetHeight,
        viewportHeight: window.innerHeight,
      });
      const maxTx = Math.max(track.scrollWidth - window.innerWidth, 0);
      track.style.transform = `translate3d(${-p * maxTx}px, 0, 0)`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ref]);
};

export const usePinScale = (ref: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    const content = section.querySelector<HTMLElement>(".pin-content");
    if (!content) return;
    const onScroll = () => {
      const rect = section.getBoundingClientRect();
      const total = section.offsetHeight - window.innerHeight;
      const scrolled = Math.min(Math.max(-rect.top, 0), total);
      const p = total > 0 ? scrolled / total : 0;
      const scale = 0.75 + Math.min(p / 0.7, 1) * 0.25;
      content.style.transform = `scale(${scale})`;
      content.style.opacity = "1";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [ref]);
};

export const useMagnetic = (
  ref: RefObject<HTMLElement | null>,
  strength = 0.25,
) => {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const { dx, dy } = magneticDelta({
        cursorX: e.clientX,
        cursorY: e.clientY,
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
        strength,
      });
      el.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    const onLeave = () => {
      el.style.transform = "translate(0, 0)";
    };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [ref, strength]);
};

export const useSpotlight = (containerRef: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const cards = container.querySelectorAll<HTMLElement>(".spotlight-card");
    const handlers: Array<{ el: HTMLElement; fn: (e: MouseEvent) => void }> = [];
    cards.forEach((el) => {
      const fn = (e: MouseEvent) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      };
      el.addEventListener("mousemove", fn);
      handlers.push({ el, fn });
    });
    return () => {
      handlers.forEach(({ el, fn }) => el.removeEventListener("mousemove", fn));
    };
  }, [containerRef]);
};

export const useTilt = (
  containerRef: RefObject<HTMLElement | null>,
  max = 8,
) => {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const cards = container.querySelectorAll<HTMLElement>("[data-tilt]");
    const handlers: Array<{
      el: HTMLElement;
      move: (e: MouseEvent) => void;
      leave: () => void;
    }> = [];
    cards.forEach((el) => {
      const move = (e: MouseEvent) => {
        const r = el.getBoundingClientRect();
        const { rotateX, rotateY } = tiltAngles({
          cursorX: e.clientX,
          cursorY: e.clientY,
          rect: { left: r.left, top: r.top, width: r.width, height: r.height },
          max,
        });
        el.style.transform = `perspective(1000px) rotateY(${rotateY}deg) rotateX(${rotateX}deg)`;
      };
      const leave = () => {
        el.style.transform = "perspective(1000px) rotateY(0deg) rotateX(0deg)";
      };
      el.addEventListener("mousemove", move);
      el.addEventListener("mouseleave", leave);
      handlers.push({ el, move, leave });
    });
    return () => {
      handlers.forEach(({ el, move, leave }) => {
        el.removeEventListener("mousemove", move);
        el.removeEventListener("mouseleave", leave);
      });
    };
  }, [containerRef, max]);
};
