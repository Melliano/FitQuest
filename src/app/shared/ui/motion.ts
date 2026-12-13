import { type Animation, type AnimationBuilder, createAnimation } from '@ionic/angular';

/**
 * Screen transitions beyond Ionic's own iOS push and back (docs/architecture.md §5).
 *
 * - `sheetTransition`: Settings rises from the bottom over the tabs and drops back down, like an
 *   iPhone sheet, instead of sliding the whole tab bar sideways. Pass it to the link that opens
 *   the screen (`[routerAnimation]`); Ionic reuses it for Back and swipe-back.
 * - `fadeTransition`: what every screen change becomes when the phone asks for reduced motion.
 */

/** iOS's own sheet curve and timing. */
const sheetMs = 500;
const sheetEasing = 'cubic-bezier(0.32, 0.72, 0, 1)';
const fadeMs = 200;

/** The phone's "Reduce motion" setting. */
export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface Pages {
  readonly entering: HTMLElement;
  readonly leaving: HTMLElement | undefined;
  readonly isBack: boolean;
}

/** Ionic hands a builder its options untyped, so read the two pages out of them with care. */
export function readPages(opts: unknown): Pages | undefined {
  if (typeof opts !== 'object' || opts === null) {
    return undefined;
  }
  const entering: unknown = Reflect.get(opts, 'enteringEl');
  const leaving: unknown = Reflect.get(opts, 'leavingEl');
  if (!(entering instanceof HTMLElement)) {
    return undefined;
  }
  return {
    entering,
    leaving: leaving instanceof HTMLElement ? leaving : undefined,
    isBack: Reflect.get(opts, 'direction') === 'back',
  };
}

/** Ionic hides an entering page until its transition starts; every builder must show it. */
function show(page: HTMLElement): Animation {
  return createAnimation().addElement(page).beforeRemoveClass('ion-page-invisible');
}

export const fadeTransition: AnimationBuilder = (_baseEl: unknown, opts: unknown): Animation => {
  const root = createAnimation().duration(fadeMs).easing('ease-out');
  const pages = readPages(opts);
  if (!pages) {
    return root;
  }
  const { entering, leaving, isBack } = pages;
  // Going back, the leaving page sits on top, so it fades out; going forward the new page fades in.
  if (isBack && leaving) {
    return root.addAnimation([
      show(entering),
      createAnimation().addElement(leaving).fromTo('opacity', '1', '0'),
    ]);
  }
  return root.addAnimation(show(entering).fromTo('opacity', '0', '1'));
};

export const sheetTransition: AnimationBuilder = (baseEl: unknown, opts: unknown): Animation => {
  if (prefersReducedMotion()) {
    return fadeTransition(baseEl, opts);
  }
  const root = createAnimation().duration(sheetMs).easing(sheetEasing);
  const pages = readPages(opts);
  if (!pages) {
    return root;
  }
  const { entering, leaving, isBack } = pages;
  if (isBack && leaving) {
    return root.addAnimation([
      show(entering),
      createAnimation()
        .addElement(leaving)
        .fromTo('transform', 'translateY(0)', 'translateY(100%)'),
    ]);
  }
  return root.addAnimation(show(entering).fromTo('transform', 'translateY(100%)', 'translateY(0)'));
};
