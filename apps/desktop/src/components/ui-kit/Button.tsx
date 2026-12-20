import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Icon, type IconName } from './Icon.js';

export type ButtonVariant = 'primary' | 'secondary' | 'text';
export type ButtonSize = 'md' | 'sm';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  ref?: Ref<HTMLButtonElement>;
  children?: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  busy?: boolean;
}

function buttonClass(variant: ButtonVariant, size: ButtonSize, extra?: string) {
  return [
    'btn',
    variant === 'secondary' ? 'secondary' : '',
    variant === 'text' ? 'text-btn' : '',
    size === 'sm' ? 'small' : '',
    extra ?? '',
  ].filter(Boolean).join(' ');
}

export function Button({
  ref,
  children,
  variant = 'primary',
  size = 'md',
  leadingIcon,
  trailingIcon,
  busy = false,
  disabled = false,
  type = 'button',
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={buttonClass(variant, size, className)}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    >
      {leadingIcon ? <Icon name={leadingIcon} size={16} /> : null}
      {children ? <span>{children}</span> : null}
      {trailingIcon ? <Icon name={trailingIcon} size={16} /> : null}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> {
  label: string;
  icon: IconName;
  size?: 'md' | 'sm';
  pressed?: boolean;
}

/** Quadratische Icon-Schaltfläche mit verpflichtender zugänglicher Beschriftung. */
export function IconButton({ label, icon, size = 'md', pressed, className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={['iconbtn', size === 'sm' ? 'small' : '', className ?? ''].filter(Boolean).join(' ')}
      aria-label={label}
      aria-pressed={pressed}
    >
      <Icon name={icon} size={size === 'sm' ? 16 : 18} />
    </button>
  );
}

export interface SearchButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label?: string;
  shortcut?: string;
}

/** Such-Schaltfläche der Kopfleiste (Master: „Suchen Strg K“). */
export function SearchButton({ label = 'Suchen', shortcut = 'Strg K', className, type = 'button', ...rest }: SearchButtonProps) {
  return (
    <button {...rest} type={type} className={['searchbtn', className ?? ''].filter(Boolean).join(' ')}>
      <span><Icon name="search" size={18} /></span>
      <span>{label}</span>
      {shortcut ? <kbd>{shortcut}</kbd> : null}
    </button>
  );
}
