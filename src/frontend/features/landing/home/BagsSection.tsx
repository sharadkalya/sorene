import BagPouch from '../BagPouch';
import { BAGS, LAUNCHED } from '../bags';
import { BAG_COUNT_WORDS, DISPLAY_HEADING_CLASS } from './content';

export default function BagsSection() {
  const heading = LAUNCHED
    ? 'Now unveiled'
    : `${BAG_COUNT_WORDS[BAGS.length] ?? BAGS.length} bags, coming soon`;

  return (
    <section
      id="bags"
      className="scroll-mt-16 px-3.5 pb-20 pt-20 text-center md:scroll-mt-24 md:px-14 md:pb-32 md:pt-36"
    >
      <h2 className={DISPLAY_HEADING_CLASS}>{heading}</h2>
      <p className="mt-4 text-lg">
        {LAUNCHED ? 'More to follow, one bag at a time.' : 'Touch one for a hint.'}
      </p>
      <ul className="mx-auto mt-10 flex max-w-6xl flex-wrap justify-center gap-y-9 md:mt-16 md:gap-x-10 md:gap-y-16">
        {BAGS.map((bag) => (
          <BagPouch key={`${bag.type}-${bag.colour}`} bag={bag} />
        ))}
      </ul>
    </section>
  );
}
