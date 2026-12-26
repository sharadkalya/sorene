import { forwardRef, type InputHTMLAttributes } from 'react';

export type RangeInputColor =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';
export type RangeInputSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const COLOR_CLASS: Record<RangeInputColor, string> = {
  default: '',
  primary: 'range-primary',
  secondary: 'range-secondary',
  accent: 'range-accent',
  neutral: 'range-neutral',
  info: 'range-info',
  success: 'range-success',
  warning: 'range-warning',
  error: 'range-error',
};

const SIZE_CLASS: Record<RangeInputSize, string> = {
  xs: 'range-xs',
  sm: 'range-sm',
  md: 'range-md',
  lg: 'range-lg',
  xl: 'range-xl',
};

export interface RangeInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** daisyUI colour variant. */
  color?: RangeInputColor;
  /** daisyUI size variant. */
  size?: RangeInputSize;
}

/** Shared range slider built on the daisyUI `range` component. */
const RangeInput = forwardRef<HTMLInputElement, RangeInputProps>(function RangeInput(
  { color = 'default', size = 'md', className = '', ...props },
  ref,
) {
  const classes = ['range', 'w-full', COLOR_CLASS[color], SIZE_CLASS[size], className]
    .filter(Boolean)
    .join(' ');
  return <input ref={ref} type="range" className={classes} {...props} />;
});

export default RangeInput;
