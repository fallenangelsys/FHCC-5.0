import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

export interface FieldProps {
  label: ReactNode;
  htmlFor: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

/** Beschrifteter Formularbereich mit Hinweis und Fehlertext (role="alert"). */
export function Field({ label, htmlFor, hint, error, required = false, children, className }: FieldProps) {
  const hintId = `${htmlFor}-hint`;
  const errorId = `${htmlFor}-error`;
  return (
    <div className={['field', className ?? ''].filter(Boolean).join(' ')}>
      <label htmlFor={htmlFor}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {children}
      {hint ? <small id={hintId} className="field-hint">{hint}</small> : null}
      {error ? <p id={errorId} className="field-error" role="alert">{error}</p> : null}
    </div>
  );
}

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export function TextInput({ invalid = false, className, ...rest }: TextInputProps) {
  return <input {...rest} className={['input', invalid ? 'is-invalid' : '', className ?? ''].filter(Boolean).join(' ')} aria-invalid={invalid || undefined} />;
}

export function TextArea({ invalid = false, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea {...rest} className={['input', 'textarea', invalid ? 'is-invalid' : '', className ?? ''].filter(Boolean).join(' ')} aria-invalid={invalid || undefined} />;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: readonly SelectOption[];
  invalid?: boolean;
}

export function Select({ options, invalid = false, className, ...rest }: SelectProps) {
  return (
    <select {...rest} className={['select', invalid ? 'is-invalid' : '', className ?? ''].filter(Boolean).join(' ')} aria-invalid={invalid || undefined}>
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
      ))}
    </select>
  );
}

export interface SwitchProps {
  id?: string;
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  loading?: boolean;
}

/**
 * Schalter auf Basis einer echten Checkbox (Tastatur: Leertaste, Fokus bleibt).
 * Der sichtbare Schalter entspricht dem Master (.switch), Beschriftung und
 * Beschreibung stehen als Text daneben.
 */
export function Switch({ id, label, description, checked, onChange, disabled = false, loading = false }: SwitchProps) {
  const autoId = useId();
  const switchId = id ?? `switch-${autoId}`;
  const descId = description ? `${switchId}-desc` : undefined;
  return (
    <div className="setting">
      <div className="setting-text">
        <label htmlFor={switchId} className="setting-label">{label}</label>
        {description ? <p id={descId}>{description}</p> : null}
        {loading ? <p className="setting-loading" role="status">Wird gespeichert …</p> : null}
      </div>
      <input
        id={switchId}
        className="switch"
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled || loading}
        aria-describedby={descId}
        onChange={(event) => onChange(event.target.checked)}
      />
    </div>
  );
}
