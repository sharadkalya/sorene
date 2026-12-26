// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Checkbox from './Checkbox';
import ColorInput from './ColorInput';
import FileInput from './FileInput';
import Radio from './Radio';
import Textarea from './Textarea';

afterEach(cleanup);

describe('form controls', () => {
  it('renders a labeled checkbox row with trailing content and toggles', () => {
    const onChange = vi.fn();
    render(
      <Checkbox
        color="primary"
        size="sm"
        wrapperClassName="py-0"
        label="Category"
        trailing={<span>3</span>}
        onChange={onChange}
      />,
    );

    const checkbox = screen.getByRole('checkbox', { name: /Category/ }) as HTMLInputElement;
    expect(checkbox.className).toContain('checkbox-primary');
    expect(checkbox.className).toContain('checkbox-sm');
    expect(checkbox.className).toContain('overflow-hidden');
    const row = checkbox.closest('label');
    expect(row?.className).toContain('flex');
    expect(row?.className).toContain('whitespace-normal');
    expect(screen.getByText('3')).toBeTruthy();

    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('selects a radio option and forwards its label', () => {
    const onChange = vi.fn();
    render(
      <>
        <Radio name="choice" color="primary" label="Option A" />
        <Radio name="choice" color="secondary" label="Option B" onChange={onChange} />
      </>,
    );

    const second = screen.getByRole('radio', { name: 'Option B' }) as HTMLInputElement;
    expect(second.className).toContain('radio-secondary');
    const row = second.closest('label');
    expect(row?.className).toContain('flex');
    expect(row?.className).toContain('whitespace-normal');

    fireEvent.click(second);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(second.checked).toBe(true);
  });

  it('renders a full-width textarea and a hidden file input', () => {
    const { container } = render(
      <>
        <Textarea aria-label="Message" rows={3} />
        <FileInput accept="image/*" />
      </>,
    );

    const textarea = screen.getByLabelText('Message');
    expect(textarea.className).toContain('textarea');
    expect(textarea.className).toContain('w-full');

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput.className).toContain('hidden');
    expect(fileInput.accept).toBe('image/*');
  });

  it('renders a themed color picker input', () => {
    render(<ColorInput aria-label="Pick color" size="sm" />);

    const input = screen.getByLabelText('Pick color') as HTMLInputElement;
    expect(input.type).toBe('color');
    expect(input.className).toContain('border-base-300');
    expect(input.className).toContain('h-8');
    expect(input.className).toContain('w-12');
  });
});
