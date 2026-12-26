import React, { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';

export interface StepItemState {
  completed: boolean;
  label?: string;
}

export interface StepProgressBarProps {
  steps: StepItemState[];
  currentIndex: number;
  onSelect?: (index: number) => void;
  disabled?: boolean;
  readOnly?: boolean;
  itemLabel?: string;
}

export const StepProgressBar: React.FC<StepProgressBarProps> = ({
  steps,
  currentIndex,
  onSelect,
  disabled = false,
  readOnly = false,
  itemLabel = 'Item',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Scroll only the horizontal overflow container — never trigger vertical page scroll
  useEffect(() => {
    const container = containerRef.current;
    const activeEl = activeRef.current;
    if (!container || !activeEl) return;
    const targetLeft =
      activeEl.offsetLeft - container.clientWidth / 2 + activeEl.offsetWidth / 2;
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    } else {
      container.scrollLeft = Math.max(0, targetLeft);
    }
  }, [currentIndex]);

  const total = steps.length;
  const completedCount = steps.filter((s) => s.completed).length;
  const isInteractive = !readOnly && Boolean(onSelect);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (!isInteractive || disabled || total === 0) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = Math.min(total - 1, idx + 1);
    } else if (e.key === 'ArrowLeft') {
      nextIdx = Math.max(0, idx - 1);
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = total - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      onSelect?.(nextIdx);
      tabRefs.current[nextIdx]?.focus({ preventScroll: true });
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-slate-600">
        <span aria-live="polite" className="font-semibold text-slate-800">
          {itemLabel} {Math.min(currentIndex + 1, total)} of {total}
        </span>
        <span className="text-slate-500">
          {completedCount} of {total} completed
        </span>
      </div>

      <div
        ref={containerRef}
        role={isInteractive ? 'tablist' : 'progressbar'}
        aria-label={`${itemLabel} progress`}
        aria-valuemin={!isInteractive ? 1 : undefined}
        aria-valuemax={!isInteractive ? total : undefined}
        aria-valuenow={!isInteractive ? Math.min(currentIndex + 1, total) : undefined}
        className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar relative"
      >
        {steps.map((step, idx) => {
          const isCurrent = idx === currentIndex;
          const isCompleted = step.completed;

          let pillClass =
            'bg-slate-50 text-slate-500 border-slate-200 border-dashed';
          if (isCurrent) {
            pillClass =
              'bg-teal-700 text-white border-teal-700 font-bold ring-2 ring-teal-500/30 shadow-xs';
          } else if (isCompleted) {
            pillClass =
              'bg-emerald-50 text-emerald-900 border-emerald-400 font-semibold';
          }

          const statusText = isCompleted
            ? 'completed'
            : isCurrent
            ? 'current'
            : 'upcoming';

          if (!isInteractive) {
            return (
              <div
                key={idx}
                ref={(el) => {
                  if (isCurrent) activeRef.current = el;
                }}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`${itemLabel} ${idx + 1} of ${total} (${statusText})`}
                className={`h-8 min-w-[2.25rem] px-2 rounded-lg text-xs border transition-all inline-flex items-center justify-center gap-1 shrink-0 select-none ${pillClass}`}
              >
                {isCompleted && !isCurrent && (
                  <Check className="w-3 h-3 text-emerald-700 shrink-0" aria-hidden="true" />
                )}
                <span>{idx + 1}</span>
              </div>
            );
          }

          return (
            <button
              key={idx}
              ref={(el) => {
                tabRefs.current[idx] = el;
                if (isCurrent) activeRef.current = el;
              }}
              type="button"
              role="tab"
              tabIndex={isCurrent ? 0 : -1}
              aria-selected={isCurrent}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`${itemLabel} ${idx + 1} of ${total} (${statusText})`}
              disabled={disabled}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              onClick={() => onSelect?.(idx)}
              className={`h-8 min-w-[2.25rem] px-2 rounded-lg text-xs border transition-all inline-flex items-center justify-center gap-1 shrink-0 ${
                disabled
                  ? 'opacity-70 cursor-default'
                  : 'cursor-pointer hover:brightness-95'
              } ${pillClass}`}
            >
              {isCompleted && !isCurrent && (
                <Check className="w-3 h-3 text-emerald-700 shrink-0" aria-hidden="true" />
              )}
              <span>{idx + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
