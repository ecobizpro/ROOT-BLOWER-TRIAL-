import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    MathJax?: {
      typesetPromise?: (elements?: HTMLElement[]) => Promise<void>;
      typesetClear?: (elements?: HTMLElement[]) => void;
    };
  }
}

interface MathFormulaProps {
  tex: string;
  display?: boolean;
  className?: string;
}

/**
 * Renders LaTeX formulas using MathJax 3 (SVG output).
 * Automatically re-typesets whenever `tex` changes and retries briefly
 * if the async MathJax script is still loading.
 */
export function MathFormula({
  tex,
  display = false,
  className = '',
}: MathFormulaProps) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let cancelled = false;
    let retries = 0;

    const renderMath = () => {
      if (cancelled || !ref.current) return;
      ref.current.textContent = display ? `$$${tex}$$` : `$${tex}$`;

      const mj = window.MathJax;
      if (mj?.typesetPromise) {
        mj.typesetClear?.([ref.current]);
        mj.typesetPromise([ref.current]).catch(() => {
          // Keep raw fallback silently if typeset is interrupted
        });
      } else if (retries < 25) {
        retries += 1;
        window.setTimeout(renderMath, 180);
      }
    };

    renderMath();
    return () => {
      cancelled = true;
    };
  }, [tex, display]);

  return (
    <span
      ref={ref}
      className={`${
        display ? 'block overflow-x-auto no-scrollbar py-1' : 'inline-block'
      } ${className}`}
    />
  );
}
