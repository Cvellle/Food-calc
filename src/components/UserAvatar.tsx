import Image from 'next/image';
import type {ProfileImage} from '@/lib/features/profile/types';

const SIZES = {
  sm: {px: 32, className: 'h-8 w-8 text-xs'},
  lg: {px: 112, className: 'h-28 w-28 text-4xl'}
} as const;

type Props = {
  name: string;
  image: ProfileImage | null;
  size?: keyof typeof SIZES;
};

/** First letters of the first and last name. */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
}

/** Decorative: always show the user's name next to it. */
export function UserAvatar({name, image, size = 'sm'}: Props) {
  const {px, className} = SIZES[size];
  const circle = `${className} shrink-0 rounded-full ring-2 ring-emerald-100`;

  if (image) {
    return (
      <Image
        src={image.url}
        alt=""
        width={px}
        height={px}
        unoptimized // Already resized to a small WebP on upload
        className={`${circle} object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${circle} flex items-center justify-center bg-emerald-700 font-bold text-white`}
    >
      {getInitials(name)}
    </span>
  );
}
