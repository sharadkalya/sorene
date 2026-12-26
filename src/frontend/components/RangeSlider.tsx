'use client';

import { useState } from 'react';
import RangeInput, { type RangeInputColor, type RangeInputSize } from './RangeInput';

export interface RangeSliderProps {
  min: number;
  max: number;
  step?: number;
  value: readonly [number, number];
  onChange: (value: [number, number]) => void;
  /** Accessible label for the lower thumb. */
  minLabel: string;
  /** Accessible label for the upper thumb. */
  maxLabel: string;
  color?: RangeInputColor;
  size?: RangeInputSize;
  formatValue?: (value: number) => string;
  className?: string;
}

const TRACK_SIZE_CLASS: Record<RangeInputSize, { container: string; track: string }> = {
  xs: { container: 'h-4', track: 'h-2' },
  sm: { container: 'h-5', track: 'h-2.5' },
  md: { container: 'h-6', track: 'h-3' },
  lg: { container: 'h-7', track: 'h-3.5' },
  xl: { container: 'h-8', track: 'h-4' },
};

const FILL_CLASS: Record<RangeInputColor, string> = {
  default: 'bg-base-content',
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  accent: 'bg-accent',
  neutral: 'bg-neutral',
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
};

const OVERLAP_INPUT_CLASS = [
  'absolute inset-0',
  'pointer-events-none',
  '[&::-webkit-slider-thumb]:pointer-events-auto',
  '[&::-moz-range-thumb]:pointer-events-auto',
  '[--range-bg:transparent]',
  '[--range-fill:0]',
].join(' ');

/** Dual-thumb slider built from two overlaid range inputs on one shared track. */
export default function RangeSlider({
  min,
  max,
  step = 1,
  value,
  onChange,
  minLabel,
  maxLabel,
  color = 'default',
  size = 'md',
  formatValue,
  className = '',
}: RangeSliderProps) {
  const [activeThumb, setActiveThumb] = useState<'min' | 'max' | null>(null);
  const [minValue, maxValue] = value;

  const span = max - min;
  const toPercent = (current: number) => {
    if (span <= 0) return 0;
    const clamped = Math.min(max, Math.max(min, current));
    return ((clamped - min) / span) * 100;
  };
  const minPercent = toPercent(minValue);
  const maxPercent = toPercent(maxValue);

  const minOnTop =
    activeThumb === 'min' || (activeThumb !== 'max' && minPercent > 50);
  const { container, track } = TRACK_SIZE_CLASS[size];

  const handleMinChange = (nextValue: number) => {
    onChange([Math.min(nextValue, maxValue), maxValue]);
  };

  const handleMaxChange = (nextValue: number) => {
    onChange([minValue, Math.max(nextValue, minValue)]);
  };

  return (
    <div className={['relative', container, className].filter(Boolean).join(' ')}>
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full bg-base-300 ${track}`}
      />
      <div
        aria-hidden="true"
        className={`absolute top-1/2 -translate-y-1/2 rounded-full ${FILL_CLASS[color]} ${track}`}
        style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }}
      />
      <RangeInput
        aria-label={minLabel}
        aria-valuetext={formatValue ? formatValue(minValue) : undefined}
        min={min}
        max={max}
        step={step}
        value={minValue}
        color={color}
        size={size}
        onChange={(event) => handleMinChange(Number(event.target.value))}
        onFocus={() => setActiveThumb('min')}
        onPointerDown={() => setActiveThumb('min')}
        className={`${OVERLAP_INPUT_CLASS} ${minOnTop ? 'z-20' : 'z-10'}`}
      />
      <RangeInput
        aria-label={maxLabel}
        aria-valuetext={formatValue ? formatValue(maxValue) : undefined}
        min={min}
        max={max}
        step={step}
        value={maxValue}
        color={color}
        size={size}
        onChange={(event) => handleMaxChange(Number(event.target.value))}
        onFocus={() => setActiveThumb('max')}
        onPointerDown={() => setActiveThumb('max')}
        className={`${OVERLAP_INPUT_CLASS} ${minOnTop ? 'z-10' : 'z-20'}`}
      />
    </div>
  );
}
