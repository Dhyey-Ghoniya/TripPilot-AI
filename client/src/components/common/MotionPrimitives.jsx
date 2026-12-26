import React, { useEffect, useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { cn } from '../../utils/cn';

const EASE = [0.22, 1, 0.36, 1];

/**
 * GPU-composited viewport reveal (transform + opacity only).
 */
export const Reveal = ({ children, delay = 0, y = 18, duration = 0.5, className = '' }) => {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration, delay: delay / 1000, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Word-by-word masked headline reveal for hero titles.
 */
export const TextReveal = ({ text, className = '', highlightWord = '', highlightClass = 'text-secondary-400', delay = 0 }) => {
  const reduced = useReducedMotion();
  const words = text.split(' ');

  if (reduced) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={cn('inline-flex flex-wrap gap-x-[0.26em] gap-y-1', className)}>
      {words.map((word, index) => {
        const clean = word.replace(/[.,!?]/g, '').toLowerCase();
        const isHighlight = highlightWord && clean === highlightWord.toLowerCase();
        return (
          <span key={`${word}-${index}`} className="inline-block overflow-hidden py-0.5 align-bottom">
            <motion.span
              className={cn('inline-block', isHighlight && highlightClass)}
              initial={{ y: '105%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{
                duration: 0.55,
                delay: delay / 1000 + index * 0.045,
                ease: EASE,
              }}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
};

/**
 * GPU-only container image/card reveal (no clip-path repaints).
 */
export const ClipMaskReveal = ({ children, delay = 0, className = '' }) => {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay: delay / 1000, ease: EASE }}
      className={cn('overflow-hidden rounded-t-xl', className)}
    >
      {children}
    </motion.div>
  );
};

/**
 * Staggered reveal item for grids and lists.
 */
export const StaggerItem = ({ index = 0, children, className = '' }) => (
  <Reveal delay={Math.min(index * 55, 240)} y={16} duration={0.45} className={className}>
    {children}
  </Reveal>
);

/**
 * Lightweight 3D tilt card with rAF-throttled pointer updates and CSS sheen.
 */
export const TiltCard = ({ children, className = '', maxTilt = 5 }) => {
  const reduced = useReducedMotion();
  const cardRef = useRef(null);
  const rafRef = useRef(null);

  const rotateX = useSpring(0, { stiffness: 280, damping: 26 });
  const rotateY = useSpring(0, { stiffness: 280, damping: 26 });

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const handleMouseMove = (e) => {
    if (reduced || !cardRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      rotateY.set((px - 0.5) * maxTilt * 2);
      rotateX.set((0.5 - py) * maxTilt * 2);
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    rotateX.set(0);
    rotateY.set(0);
  };

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transformPerspective: 1000,
        rotateX,
        rotateY,
      }}
      className={cn('group/tilt relative will-change-transform', className)}
    >
      {children}
    </motion.div>
  );
};

/**
 * Subtle magnetic hover interaction for primary call-to-action buttons.
 */
export const MagneticButton = ({ children, className = '', strength = 0.18 }) => {
  const reduced = useReducedMotion();
  const ref = useRef(null);
  const rafRef = useRef(null);
  const x = useSpring(0, { stiffness: 320, damping: 24 });
  const y = useSpring(0, { stiffness: 320, damping: 24 });

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const handleMouseMove = (e) => {
    if (reduced || !ref.current || rafRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      x.set((clientX - (rect.left + rect.width / 2)) * strength);
      y.set((clientY - (rect.top + rect.height / 2)) * strength);
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    x.set(0);
    y.set(0);
  };

  if (reduced) {
    return <div className={cn('inline-block', className)}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x, y }}
      className={cn('inline-block will-change-transform', className)}
    >
      {children}
    </motion.div>
  );
};

export default Reveal;
