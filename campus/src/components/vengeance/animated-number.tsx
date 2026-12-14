/**
 * AnimatedNumber from VengeanceUI (MIT), https://github.com/Ashutoshx11/VengeanceUI
 * Adapted: imports `motion/react` instead of framer-motion, exposes the value
 * to screen readers once (the digit strips are aria-hidden), and renders the
 * plain number under prefers-reduced-motion.
 */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/cn';

export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={cn('tabular-nums', className)}>{value}</span>;
  return (
    <span className={cn('inline-flex items-center tabular-nums', className)} role="img" aria-label={String(value)}>
      <span className="relative flex items-center" aria-hidden>
        {value
          .toString()
          .split('')
          .map((digit, index) => (
            <SingleNumberHolder key={index} value={digit} />
          ))}
      </span>
    </span>
  );
}

function SingleNumberHolder({ value }: { value: string }) {
  const [height, setHeight] = useState<string | null>(null);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (containerRef.current) setHeight(getComputedStyle(containerRef.current).height);
  }, []);

  return (
    <span
      className="relative block"
      style={{ height: height || 'auto', overflowY: 'hidden', overflowX: 'clip' }}
      ref={containerRef}
    >
      {Number.isNaN(Number.parseInt(value)) ? <span>{value}</span> : <RenderStrip value={value} eleHeight={height} />}
    </span>
  );
}

const zeroToNine = Array.from({ length: 10 }, (_, k) => k);

function RenderStrip({ eleHeight, value }: { eleHeight: string | null; value: string }) {
  const h = Number.parseInt(eleHeight?.replace('px', '') || '48');
  const prev = useRef(value);
  const current = Number.parseInt(value);
  const previous = Number.parseInt(prev.current);
  const diff = previous - current;
  const dir = current > previous ? h * diff * -1 : -h * diff;

  useEffect(() => {
    prev.current = value;
  }, [value]);

  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={value}
        initial={{ y: dir }}
        animate={{ y: 0 }}
        exit={{ y: 0, transition: { duration: 0.1 } }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative flex flex-col"
      >
        <span className="absolute bottom-full left-0 flex flex-col items-center">
          {zeroToNine
            .filter((v) => v < current)
            .map((v) => (
              <span key={v}>{v}</span>
            ))}
        </span>
        <span>{value}</span>
        <span className="absolute top-full left-0 flex flex-col items-center">
          {zeroToNine
            .filter((v) => v > current)
            .map((v) => (
              <span key={v}>{v}</span>
            ))}
        </span>
      </motion.span>
    </AnimatePresence>
  );
}
