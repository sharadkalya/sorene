'use client';

import { useState } from 'react';
import { useAnalytics } from '@/lib/analytics/useAnalytics';
import type { Bag } from './bags';
import styles from './landing.module.css';

interface BagPouchProps {
  bag: Bag;
}

export default function BagPouch({ bag }: BagPouchProps) {
  const { trackBagHintReveal, trackCtaClick } = useAnalytics();
  const available = bag.status === 'available' && Boolean(bag.photo);
  const [open, setOpen] = useState(available);
  const fullName = `${bag.type}, ${bag.colour.toLowerCase()}`;

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      trackBagHintReveal({
        bag_type: bag.type,
        bag_colour: bag.colour,
        bag_cord: bag.cord,
      });
    }
  };

  return (
    <li
      className={`${styles.bag} flex w-1/2 flex-col items-center gap-4 md:w-64 ${
        open ? styles.isOpen : ''
      } ${available ? styles.isAvailable : ''}`}
    >
      <button
        type="button"
        aria-pressed={open}
        aria-label={bag.type}
        onClick={handleToggle}
        className={`${styles.bagTap} relative block aspect-[464/540] w-[84%] max-w-52 cursor-pointer ${
          available ? 'overflow-hidden' : ''
        }`}
      >
        {available ? (
          <img
            src={bag.photo}
            alt=""
            className={`${styles.bagPhoto} absolute bottom-0 left-0 aspect-[9/10] w-full object-contain`}
          />
        ) : (
          <span
            aria-hidden="true"
            className={`${styles.soonCard} absolute left-1/2 top-[12%] h-[42%] w-[28%] border border-base-content/20 bg-base-100 pt-[8%] text-center font-serif text-xl font-medium leading-none`}
          >
            Soon
          </span>
        )}
        <img
          src={`/images/pouch-${bag.cord}.webp`}
          alt=""
          className={`${styles.pouch} absolute inset-0 h-full w-full`}
        />
      </button>
      <span className="flex flex-col items-center gap-1.5 text-center">
        <span role="status" className="block">
          {open ? fullName : bag.type}
        </span>
        {available && (
          <a
            href={bag.link}
            aria-label={`View ${fullName}`}
            onClick={() =>
              trackCtaClick({
                cta_text: 'View bag',
                cta_target: bag.link,
                location: 'landing_bags',
              })
            }
            className="inline-block border-b border-current pb-0.5"
          >
            View bag
          </a>
        )}
      </span>
    </li>
  );
}
