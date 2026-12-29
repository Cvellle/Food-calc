import Image from 'next/image';
import type {StoredImage} from '@/lib/images/stored-image';

type Props = {
  image: StoredImage | null;
  className?: string;
};

/** Decorative: always show the meal's name next to it. */
export function MealImage({image, className = ''}: Props) {
  if (!image) return null;

  return (
    <Image
      src={image.url}
      alt=""
      width={960}
      height={640}
      unoptimized // Already resized to WebP on upload
      className={`aspect-[3/2] w-full object-cover ${className}`}
    />
  );
}
