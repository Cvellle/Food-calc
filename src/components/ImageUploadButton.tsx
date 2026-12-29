import type {ChangeEvent} from 'react';
import {IMAGE_TYPES} from '@/lib/images/validate-image';

type Props = {
  label: string;
  hint: string;
  disabled: boolean;
  onSelect: (file: File) => void;
};

export function ImageUploadButton({label, hint, disabled, onSelect}: Props) {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onSelect(file);
    e.target.value = ''; // Lets the user pick the same file again
  };

  return (
    <div>
      <label
        className={`relative inline-block rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition focus-within:ring-2 focus-within:ring-emerald-500 focus-within:ring-offset-2 ${
          disabled ? 'opacity-50' : 'cursor-pointer hover:bg-emerald-800'
        }`}
      >
        {label}
        <input
          type="file"
          accept={IMAGE_TYPES.join(',')}
          disabled={disabled}
          onChange={handleChange}
          aria-describedby="image-hint"
          className="sr-only"
        />
      </label>
      <p id="image-hint" className="mt-2 text-sm text-gray-600">
        {hint}
      </p>
    </div>
  );
}
