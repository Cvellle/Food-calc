import type {ComponentProps} from 'react';
import {Input} from '@/components/Input';

type Props = ComponentProps<typeof Input> & {label: string};

export function ProfileField({label, ...props}: Props) {
  return (
    <label className="block space-y-1 text-sm font-medium">
      <span>{label}</span>
      <Input required {...props} />
    </label>
  );
}
