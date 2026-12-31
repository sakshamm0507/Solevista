import Image from 'next/image';
import type { ResolvedImage } from '@/lib/photos.ts';
import styles from './Photo.module.css';

interface Props {
  image: ResolvedImage;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Overrides the ratio the role implies — used by the 4:5 grid tile. */
  ratio?: '4/5' | '1/1';
}

/* aspect-ratio is set on every container, always. Layout shift is an aesthetic
   failure here, not just a metric — section 13. */
export function Photo({ image, sizes, priority = false, className, ratio }: Props) {
  const box = ratio ?? image.ratio;
  return (
    <div
      className={`${styles.plate} ${className ?? ''}`}
      style={{ aspectRatio: box.replace('/', ' / ') }}
    >
      {image.placeholder ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image.src}
          alt={image.alt}
          className={styles.img}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding={priority ? 'sync' : 'async'}
        />
      ) : (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes={sizes}
          quality={55}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          className={styles.img}
        />
      )}
    </div>
  );
}
