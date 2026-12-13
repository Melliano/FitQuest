import type { TreatRowVm } from '../ui/treat-row.models';

export interface RewardsVm {
  readonly points: string;
  readonly balance: number;
  readonly treats: readonly TreatRowVm[];
  readonly history: readonly {
    readonly id: string;
    readonly label: string;
    readonly cost: string;
  }[];
}
