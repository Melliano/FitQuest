import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import { ToastService } from '@core/error/toast.service';
import { cheer } from '@core/feedback/cheers';
import { FeedbackService } from '@core/feedback/feedback.service';
import { QuestStore } from '@core/quest/quest.store';
import { LineChart } from '@shared/ui/line-chart';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import { formatPoints } from '@shared/util/format';
import { bodyWeightFromInput } from '@shared/util/units';
import { parseWeightRange, toWeightVm, WEIGHT_RANGES } from './data/weight.mappers';
import type { WeightRange } from './data/weight.models';

/** Weight: the trend, the pace, when the goal will be reached, and weighing in. */
@Component({
  selector: 'app-weight-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonButton,
    IonContent,
    IonInput,
    IonModal,
    IonTitle,
    ReactiveFormsModule,
    RouterLink,
    PageTitle,
    SegmentedSwitch,
    LineChart,
  ],
  templateUrl: './weight.page.html',
  styleUrl: './weight.page.scss',
})
export class WeightPage {
  private readonly store = inject(QuestStore);
  private readonly toasts = inject(ToastService);
  private readonly feedback = inject(FeedbackService);

  protected readonly back = backLink();

  protected readonly ranges = WEIGHT_RANGES;
  protected readonly $range = signal<WeightRange>('3m');
  protected readonly $isWeighing = signal(false);
  protected readonly $vm = computed(() =>
    toWeightVm(this.store.$data(), this.$range(), this.store.$today()),
  );
  protected readonly weight = new FormControl<number | null>(null);

  protected chooseRange(id: string): void {
    const range = parseWeightRange(id);
    if (range) {
      this.$range.set(range);
    }
  }

  protected openWeighIn(): void {
    this.weight.setValue(this.$vm().lastInput ?? null);
    this.$isWeighing.set(true);
  }

  protected closeWeighIn(): void {
    this.$isWeighing.set(false);
  }

  protected async saveWeighIn(): Promise<void> {
    const value = this.weight.value;
    if (value === null || !Number.isFinite(value) || value <= 0) {
      this.weight.markAsTouched();
      return;
    }
    const kg = bodyWeightFromInput(value, this.store.$data().settings.units.bodyWeight);
    const draft = { kind: 'weigh-in', kg } as const;
    const earned = this.store.log(draft);
    this.$isWeighing.set(false);
    this.feedback.give(earned.total > 0 ? 'earn' : 'tick');
    const line = cheer(draft, this.store.$data().weighIns.length);
    await this.toasts.show(
      earned.total > 0 ? `${line} · ${formatPoints(earned.total)} pts` : line,
      'success',
    );
  }
}
