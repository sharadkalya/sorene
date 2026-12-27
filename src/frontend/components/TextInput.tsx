import { forwardRef, type InputHTMLAttributes } from 'react';

type TextInputVariant = 'default' | 'underline';

interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** daisyUI size variant. */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Visual treatment: bordered control or underline-only field. */
  variant?: TextInputVariant;
}

const VARIANT_CLASS: Record<TextInputVariant, string> = {
  default: '',
  underline: 'input-underline',
};

/**
 * Shared text input. Border and padding come from the global `.input` rule;
 * this component standardizes the daisyUI size variant and full width.
 */
const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { size = 'md', variant = 'default', className = '', ...props },
  ref,
) {
  const classes = ['input', `input-${size}`, VARIANT_CLASS[variant], 'w-full', className]
    .filter(Boolean)
    .join(' ');
  return <input ref={ref} className={classes} {...props} />;
});

export default TextInput;
