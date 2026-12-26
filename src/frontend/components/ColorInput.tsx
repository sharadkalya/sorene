import { forwardRef, type InputHTMLAttributes } from 'react';

export interface ColorInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** daisyUI-like size variant matched to shared text inputs. */
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASS: Record<NonNullable<ColorInputProps['size']>, string> = {
  sm: 'h-8 w-12',
  md: 'h-10 w-14',
  lg: 'h-12 w-16',
};

/** Shared native color picker input styled with theme tokens. */
const ColorInput = forwardRef<HTMLInputElement, ColorInputProps>(function ColorInput(
  { size = 'md', className = '', ...props },
  ref,
) {
  const classes = [
    'cursor-pointer rounded-lg border border-base-300 bg-base-100 p-1',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
    'disabled:cursor-not-allowed disabled:opacity-60',
    SIZE_CLASS[size],
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return <input ref={ref} type="color" className={classes} {...props} />;
});

export default ColorInput;
