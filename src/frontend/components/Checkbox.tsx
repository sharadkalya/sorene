import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

export type CheckboxColor =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';
export type CheckboxSize = 'xs' | 'sm' | 'md' | 'lg';

const COLOR_CLASS: Record<CheckboxColor, string> = {
  default: '',
  primary: 'checkbox-primary',
  secondary: 'checkbox-secondary',
  accent: 'checkbox-accent',
  neutral: 'checkbox-neutral',
  info: 'checkbox-info',
  success: 'checkbox-success',
  warning: 'checkbox-warning',
  error: 'checkbox-error',
};

const SIZE_CLASS: Record<CheckboxSize, string> = {
  xs: 'checkbox-xs',
  sm: 'checkbox-sm',
  md: '',
  lg: 'checkbox-lg',
};

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Visible row label. */
  label?: ReactNode;
  /** Optional content pinned to the end of the row (for example a count). */
  trailing?: ReactNode;
  /** daisyUI colour variant. */
  color?: CheckboxColor;
  /** daisyUI size variant. */
  size?: CheckboxSize;
  /** Extra classes for the wrapping label row. */
  wrapperClassName?: string;
}

/** Labeled checkbox row with consistent DaisyUI layout and optional trailing content. */
const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, trailing, color = 'default', size = 'md', className = '', wrapperClassName = '', ...props },
  ref,
) {
  const inputClasses = ['checkbox', 'overflow-hidden', COLOR_CLASS[color], SIZE_CLASS[size], className]
    .filter(Boolean)
    .join(' ');
  const rowClasses = ['label flex cursor-pointer justify-start gap-3 whitespace-normal', wrapperClassName]
    .filter(Boolean)
    .join(' ');

  return (
    <label className={rowClasses}>
      <input ref={ref} type="checkbox" className={inputClasses} {...props} />
      {label != null && <span>{label}</span>}
      {trailing}
    </label>
  );
});

export default Checkbox;
