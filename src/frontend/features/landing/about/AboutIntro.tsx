import BrandName from '../BrandName';
import { ABOUT_BODY_CLASS } from './content';

export default function AboutIntro() {
  return (
    <section className="mt-24 md:mt-36">
      <p className="mx-auto max-w-3xl font-serif text-3xl leading-tight tracking-tight text-balance md:text-5xl">
        <BrandName /> was created around a simple idea: the things we carry should feel as
        considered as the way we live.
      </p>
      <p className={`${ABOUT_BODY_CLASS} mt-10`}>
        We believe a handbag is more than an accessory. It is part of your everyday rhythm -
        accompanying quiet mornings, long afternoons, spontaneous plans and everything in between.
      </p>
    </section>
  );
}
