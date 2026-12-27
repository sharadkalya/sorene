import BrandName from '../BrandName';
import AboutChapter from './AboutChapter';
import { ABOUT_BODY_CLASS } from './content';

export default function AboutChapters() {
  return (
    <>
      <AboutChapter title="Designed with intention.">
        <p className={`${ABOUT_BODY_CLASS} mt-8`}>
          Our approach is rooted in thoughtful silhouettes, understated details and a balance
          between form and function. Each design is developed to feel distinctive without
          demanding attention.
        </p>
        <p className={`${ABOUT_BODY_CLASS} mt-6`}>
          From the shape of a handle to the placement of a detail, we believe the smallest
          decisions contribute to the overall experience of carrying a bag.
        </p>
      </AboutChapter>

      <AboutChapter title="For the everyday, and beyond.">
        <p className={`${ABOUT_BODY_CLASS} mt-8`}>
          We design for women who appreciate simplicity but notice the details. Women who find
          beauty in the understated and prefer pieces that become part of their lives rather than
          simply follow a season.
        </p>
      </AboutChapter>

      <AboutChapter title="A little more considered.">
        <p className={`${ABOUT_BODY_CLASS} mt-8`}>
          <BrandName className="text-[1.16em] leading-none" /> is an evolving design house, with
          each collection exploring textures, shapes and everyday expressions of personal style.
        </p>
      </AboutChapter>
    </>
  );
}
