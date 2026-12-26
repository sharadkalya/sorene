import { forwardRef, type TextareaHTMLAttributes } from 'react';

export type TextareaSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZE_CLASS: Record<TextareaSize, string> = {
  xs: 'textarea-xs',
  sm: 'textarea-sm',
  md: '',
  lg: 'textarea-lg',
};

export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'> {
  /** daisyUI size variant. */
  size?: TextareaSize;
}

/**
 * Shared textarea. Border and padding come from the global `.textarea` rule;
 * this component standardizes the daisyUI size variant and full width.
 */
const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { size = 'md', className = '', ...props },
  ref,
) {
  const classes = ['textarea', SIZE_CLASS[size], 'w-full', className].filter(Boolean).join(' ');
  return <textarea ref={ref} className={classes} {...props} />;
});

export default Textarea;
