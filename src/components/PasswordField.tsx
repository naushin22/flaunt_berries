import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type PasswordFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  className: string;
  minLength?: number;
  helperText?: string;
};

export default function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  className,
  minLength,
  helperText,
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <label className="block space-y-2 text-sm font-medium text-ink">
      {label}
      <span className="relative block">
        <input
          required
          type={isVisible ? 'text' : 'password'}
          autoComplete={autoComplete}
          minLength={minLength}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${className} pr-12`}
        />
        <button
          type="button"
          onClick={() => setIsVisible((visible) => !visible)}
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          aria-pressed={isVisible}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-ink/50 transition hover:text-rose-700"
        >
          {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
      {helperText && <span className="block text-xs font-normal text-ink/50">{helperText}</span>}
    </label>
  );
}
