import { forwardRef, type InputHTMLAttributes } from 'react';

export type FileInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>;

/** Hidden file input intended to be triggered by a Button or styled label. */
const FileInput = forwardRef<HTMLInputElement, FileInputProps>(function FileInput(
  { className = '', ...props },
  ref,
) {
  const classes = ['hidden', className].filter(Boolean).join(' ');
  return <input ref={ref} type="file" className={classes} {...props} />;
});

export default FileInput;
