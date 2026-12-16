import type { GoalIcon } from '@core/models/points.models';
import { assertNever } from '@shared/util/assert-never';
import {
  barbellOutline,
  bedOutline,
  bicycleOutline,
  bodyOutline,
  footstepsOutline,
  waterOutline,
  checkmarkOutline,
  flagOutline,
  flameOutline,
  scaleOutline,
  walkOutline,
} from 'ionicons/icons';

/** The ionicon SVG for a goal; a tick once it's done, as in the design. */
export function goalIconSvg(icon: GoalIcon, isDone = false): string {
  if (isDone) {
    return checkmarkOutline;
  }
  switch (icon) {
    case 'run':
      return walkOutline;
    case 'walk':
    case 'steps':
      return footstepsOutline;
    case 'cycle':
      return bicycleOutline;
    case 'swim':
      return waterOutline;
    case 'timed':
      return bodyOutline;
    case 'lift':
      return barbellOutline;
    case 'rest':
      return bedOutline;
    case 'calories':
      return flameOutline;
    case 'scale':
      return scaleOutline;
    case 'flag':
      return flagOutline;
    default:
      return assertNever(icon);
  }
}
