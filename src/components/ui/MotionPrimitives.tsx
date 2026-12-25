import React, { useRef, useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/* ============================================================================
   DreamConnect Motion Primitives (React + Motion + Tailwind CSS)
   - Forest emerald, mint & sunrise gold visual identity
   - Honors prefers-reduced-motion & Day/Night theme transitions automatically
   ============================================================================ */

export const AuroraBackground: React.FC<{ children?: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <div className={`relative overflow-x-clip app-canvas ${className}`}>
      {/* Soft Nature / Aurora Ambient Glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : {
                  x: [0, 26, -18, 0],
                  y: [0, -18, 16, 0],
                  scale: [1, 1.06, 0.97, 1],
                }
          }
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-40 -left-24 h-[460px] w-[460px] rounded-full bg-emerald-500/15 dark:bg-emerald-500/18 blur-[120px]"
        />
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : {
                  x: [0, -28, 20, 0],
                  y: [0, 20, -14, 0],
                  scale: [1, 0.95, 1.07, 1],
                }
          }
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 right-0 h-[420px] w-[420px] rounded-full bg-amber-300/18 dark:bg-teal-400/14 blur-[120px]"
        />
        <div className="absolute inset-0 bg-tech-grid opacity-75" />
      </div>

      <div className="relative z-10">{children}</div>
    </div>
  );
};

export const MagneticButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'emerald' | 'ghost';
  }
> = ({ children, className = '', variant = 'primary', ...props }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const prefersReduced = useReducedMotion();
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
    setPos({ x: dx, y: dy });
  };

  const reset = () => setPos({ x: 0, y: 0 });

  const styles =
    variant === 'primary'
      ? 'bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-[#041d15] shadow-md'
      : variant === 'emerald'
      ? 'bg-amber-400 hover:bg-amber-300 text-[#041d15] shadow-sm'
      : 'surface-panel hover:border-emerald-500/40';

  return (
    <motion.button
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={reset}
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors cursor-pointer ${styles} ${className}`}
      {...(props as any)}
    >
      {children}
    </motion.button>
  );
};

export const Tilt3DCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  glowColor?: 'emerald' | 'gold' | 'teal' | 'violet' | 'cyan' | 'lime';
}> = ({ children, className = '', glowColor = 'emerald' }) => {
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    setSpot({ x: px, y: py });
    setTilt({
      rotateX: ((py - 50) / 50) * -4,
      rotateY: ((px - 50) / 50) * 4,
    });
  };

  const handleLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const spotRgba =
    glowColor === 'gold'
      ? 'rgba(251,191,36,0.12)'
      : glowColor === 'teal' || glowColor === 'cyan'
      ? 'rgba(45,212,191,0.12)'
      : glowColor === 'violet'
      ? 'rgba(139,92,246,0.12)'
      : 'rgba(16,185,129,0.12)';

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleLeave}
      animate={tilt}
      transition={{ type: 'spring', stiffness: 220, damping: 20 }}
      style={{
        transformStyle: 'preserve-3d',
        backgroundImage: `radial-gradient(280px circle at ${spot.x}% ${spot.y}%, ${spotRgba}, transparent 75%)`,
      }}
      className={`relative rounded-2xl surface-panel hover:border-emerald-500/35 transition-colors ${className}`}
    >
      {children}
    </motion.div>
  );
};

export const TextReveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className = '' }) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const AnimatedCounter: React.FC<{
  value: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}> = ({ value, suffix = '', durationMs = 950, className = '' }) => {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    let start = 0;
    const stepTime = 20;
    const totalSteps = Math.max(1, Math.round(durationMs / stepTime));
    const increment = value / totalSteps;
    const timer = setInterval(() => {
      start += increment;
      if (start >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(Math.floor(start));
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [value, durationMs, prefersReduced]);

  return (
    <span className={className}>
      {display.toLocaleString()}
      {suffix}
    </span>
  );
};

export const BentoGrid: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 ${className}`}>{children}</div>
);

export const BentoCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  colSpan?: string;
}> = ({ children, className = '', colSpan = '' }) => (
  <Tilt3DCard className={`p-6 overflow-hidden ${colSpan} ${className}`}>{children}</Tilt3DCard>
);

export const SkeletonCard: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`rounded-2xl surface-panel p-5 space-y-3 animate-pulse ${className}`}>
    <div className="h-4 w-1/3 rounded surface-inset" />
    <div className="h-3 w-4/5 rounded surface-inset" />
    <div className="h-3 w-2/3 rounded surface-inset" />
    <div className="h-8 w-full rounded-xl surface-inset mt-4" />
  </div>
);

export const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
};
