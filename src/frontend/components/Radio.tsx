import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

export type RadioColor =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';
export type RadioSize = 'xs' | 'sm' | 'md' | 'lg';

const COLOR_CLASS: Record<RadioColor, string> = {
  default: '',
  primary: 'radio-primary',
  secondary: 'radio-secondary',
  accent: 'radio-accent',
  neutral: 'radio-neutral',
  info: 'radio-info',
  success: 'radio-success',
  warning: 'radio-warning',
  error: 'radio-error',
};

const SIZE_CLASS: Record<RadioSize, string> = {
  xs: 'radio-xs',
  sm: 'radio-sm',
  md: '',
  lg: 'radio-lg',
};

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Visible option label. */
  label?: ReactNode;
  /** daisyUI colour variant. */
  color?: RadioColor;
  /** daisyUI size variant. */
  size?: RadioSize;
  /** Extra classes for the wrapping label row. */
  wrapperClassName?: string;
  /** Classes for the label text span. */
  labelClassName?: string;
}

/** Labeled radio option row with consistent DaisyUI styling. */
const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  {
    label,
    color = 'default',
    size = 'md',
    className = '',
    wrapperClassName = '',
    labelClassName = '',
    ...props
  },
  ref,
) {
  const inputClasses = ['radio', COLOR_CLASS[color], SIZE_CLASS[size], className].filter(Boolean).join(' ');
  const rowClasses = ['label flex cursor-pointer justify-start gap-3 whitespace-normal', wrapperClassName]
    .filter(Boolean)
    .join(' ');

  return (
    <label className={rowClasses}>
      <input ref={ref} type="radio" className={inputClasses} {...props} />
      {label != null && <span className={labelClassName}>{label}</span>}
    </label>
  );
});

export default Radio;
