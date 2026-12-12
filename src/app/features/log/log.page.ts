import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { map } from 'rxjs';
import { IonButton, IonContent, IonHeader, IonInput } from '@ionic/angular';
import {
  barbellOutline,
  bicycleOutline,
  flameOutline,
  footstepsOutline,
  scaleOutline,
  walkOutline,
} from 'ionicons/icons';
import type { Effort } from '@core/models/quest.models';
import { ToastService } from '@core/error/toast.service';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import { formatPoints } from '@shared/util/format';
import { fieldsFor, toDraft, toPointsPreviewVm } from './data/log.mappers';
import type { LogFormValue, LogOption } from './data/log.models';
import { ActivityPicker } from './ui/activity-picker';
import type { ActivityOptionVm } from './ui/activity-picker.models';

const OPTIONS: readonly (ActivityOptionVm & { readonly id: LogOption })[] = [
  { id: 'run', label: 'Run', icon: walkOutline, isFood: false },
  { id: 'chest-triceps', label: 'Chest & triceps', icon: barbellOutline, isFood: false },
  { id: 'back-biceps', label: 'Back & biceps', icon: barbellOutline, isFood: false },
  { id: 'shoulders-legs', label: 'Shoulders & legs', icon: barbellOutline, isFood: false },
  { id: 'walk', label: 'Walk', icon: footstepsOutline, isFood: false },
  { id: 'cycle', label: 'Cycle', icon: bicycleOutline, isFood: false },
  { id: 'calories', label: 'Calories', icon: flameOutline, isFood: true },
  { id: 'weigh-in', label: 'Weigh-in', icon: scaleOutline, isFood: false },
];

const EFFORTS: readonly (SegmentOption & { readonly id: Effort })[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'steady', label: 'Steady' },
  { id: 'all-out', label: 'All out' },
];

/** Log: record a session, a day's calories or a weigh-in, and see the points it earns first. */
@Component({
  selector: 'app-log-page',
  imports: [
    IonHeader,
    IonContent,
    IonInput,
    IonButton,
    ReactiveFormsModule,
    PageTitle,
    ActivityPicker,
    SegmentedSwitch,
  ],
  templateUrl: './log.page.html',
  styleUrl: './log.page.scss',
})
export class LogPage {
  private readonly store = inject(QuestStore);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly options = OPTIONS;
  protected readonly efforts = EFFORTS;

  protected readonly form = new FormGroup({
    option: new FormControl<LogOption>('run', { nonNullable: true }),
    distanceKm: new FormControl<number | null>(null),
    time: new FormControl('', { nonNullable: true }),
    effort: new FormControl<Effort>('steady', { nonNullable: true }),
    kcal: new FormControl<number | null>(null),
    kg: new FormControl<number | null>(null),
  });

  // valueChanges can carry a partial value, so read the whole form each time it changes.
  private readonly $value = toSignal(
    this.form.valueChanges.pipe(map((): LogFormValue => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  protected readonly $option = computed(() => this.$value().option);
  protected readonly $fields = computed(() => fieldsFor(this.$option()));
  protected readonly $draft = computed(() => toDraft(this.$value()));
  protected readonly $preview = computed(() => {
    const draft = this.$draft();
    return draft ? toPointsPreviewVm(this.store.preview(draft)) : undefined;
  });

  protected choose(id: string): void {
    const option = OPTIONS.find((o) => o.id === id);
    if (option) {
      this.form.controls.option.setValue(option.id);
    }
  }

  protected chooseEffort(id: string): void {
    const effort = EFFORTS.find((e) => e.id === id);
    if (effort) {
      this.form.controls.effort.setValue(effort.id);
    }
  }

  protected async complete(): Promise<void> {
    const draft = this.$draft();
    if (!draft) {
      this.form.markAllAsTouched();
      return;
    }
    const earned = this.store.log(draft);
    this.form.reset();
    await this.toasts.show(
      earned.total > 0 ? `Mission complete · ${formatPoints(earned.total)} pts` : 'Saved',
      'success',
    );
    await this.router.navigateByUrl('/today');
  }
}
