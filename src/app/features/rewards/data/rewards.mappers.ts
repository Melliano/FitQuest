import type { QuestData, Treat } from '@core/models/quest.models';
import { formatDayMonth } from '@shared/util/dates';
import { formatNumber, formatPoints, toPercent } from '@shared/util/format';
import type { TreatRowVm } from '../ui/treat-row.models';
import type { RewardsVm } from './rewards.models';

export function toTreatRowVm(treat: Treat, balance: number): TreatRowVm {
  const isReady = balance >= treat.cost;
  return {
    id: treat.id,
    title: treat.title,
    cost: isReady ? `Redeem ${formatNumber(treat.cost)}` : formatNumber(treat.cost),
    isReady,
    percent: toPercent(Math.max(0, balance), treat.cost),
    detail: isReady ? 'Ready to cash in' : `${formatNumber(treat.cost - balance)} pts to go`,
  };
}

export function toRewardsVm(data: QuestData, balance: number): RewardsVm {
  return {
    points: formatNumber(balance),
    treats: [...data.treats].sort((a, b) => a.cost - b.cost).map((t) => toTreatRowVm(t, balance)),
    history: [...data.redemptions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)
      .map((r) => ({
        id: r.id,
        label: `${r.title} · ${formatDayMonth(r.date)}`,
        cost: formatPoints(-r.cost),
      })),
  };
}
