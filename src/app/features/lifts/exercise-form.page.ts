import { Component, computed, effect, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { map } from 'rxjs';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonToolbar,
  NavController,
} from '@ionic/angular';
import type { Equipment, LiftSession, TrackBy } from '@core/models/quest.models';
import { ToastService } from '@core/error/toast.service';
import { backLink } from '@core/layout/back-link';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import { newExerciseForm, toExerciseDraft, toExerciseForm } from './data/exercise-form.mappers';
import type { ExerciseFormValue } from './data/lifts.models';
import { ChoiceChips } from './ui/choice-chips';

const SESSIONS: readonly (SegmentOption & { readonly id: LiftSession })[] = [
  { id: 'chest-triceps', label: 'Chest & triceps' },
  { id: 'back-biceps', label: 'Back & biceps' },
  { id: 'shoulders-legs', label: 'Shoulders & legs' },
];

const EQUIPMENT: readonly (SegmentOption & { readonly id: Equipment })[] = [
  { id: 'barbell', label: 'Barbell' },
  { id: 'dumbbells', label: 'Dumbbells' },
  { id: 'machine', label: 'Machine' },
  { id: 'cable', label: 'Cable' },
  { id: 'kettlebell', label: 'Kettlebell' },
  { id: 'bodyweight', label: 'Bodyweight' },
];

const TRACK_BY: readonly (SegmentOption & { readonly id: TrackBy })[] = [
  { id: 'weight', label: 'Weight × reps' },
  { id: 'reps', label: 'Reps only' },
];

/** New exercise, or Edit when the route has an `:id`. Archiving keeps the history. */
@Component({
  selector: 'app-exercise-form-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    IonInput,
    IonButton,
    ReactiveFormsModule,
    PageTitle,
    SegmentedSwitch,
    ChoiceChips,
  ],
  templateUrl: './exercise-form.page.html',
  styleUrl: './exercise-form.page.scss',
})
export class ExerciseFormPage {
  private readonly store = inject(QuestStore);
  private readonly toasts = inject(ToastService);
  private readonly nav = inject(NavController);

  /** My lifts for a new exercise; the exercise's history when changing one. */
  protected readonly back = backLink();

  /** The exercise to edit; none for a new one. */
  readonly id = input<string>();

  protected readonly sessions = SESSIONS;
  protected readonly equipment = EQUIPMENT;
  protected readonly trackBy = TRACK_BY;

  protected readonly $unit = computed(() => this.store.$data().settings.units.lifts);
  protected readonly $exercise = computed(() =>
    this.store.$data().exercises.find((e) => e.id === this.id()),
  );

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    sessions: new FormControl<readonly LiftSession[]>([], { nonNullable: true }),
    equipment: new FormControl<Equipment>('barbell', { nonNullable: true }),
    trackBy: new FormControl<TrackBy>('weight', { nonNullable: true }),
    targetSets: new FormControl<number | null>(null),
    targetReps: new FormControl<number | null>(null),
    step: new FormControl<number | null>(null),
  });

  private readonly $value = toSignal(
    this.form.valueChanges.pipe(map((): ExerciseFormValue => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  protected readonly $draft = computed(() => toExerciseDraft(this.$value(), this.$unit()));

  /** Fills the form until it's touched: from the exercise being edited, or blank. */
  private readonly fill = effect(() => {
    const exercise = this.$exercise();
    const unit = this.$unit();
    if (this.form.pristine) {
      this.form.setValue(exercise ? toExerciseForm(exercise, unit) : newExerciseForm(unit));
    }
  });

  protected toggleSession(id: string): void {
    const current = this.form.controls.sessions.value;
    const session = SESSIONS.find((s) => s.id === id)?.id;
    if (session) {
      this.form.controls.sessions.setValue(
        current.includes(session) ? current.filter((s) => s !== session) : [...current, session],
      );
      this.form.markAsDirty();
    }
  }

  protected chooseEquipment(id: string): void {
    const choice = EQUIPMENT.find((e) => e.id === id)?.id;
    if (choice) {
      this.form.controls.equipment.setValue(choice);
      this.form.controls.trackBy.setValue(choice === 'bodyweight' ? 'reps' : 'weight');
      this.form.markAsDirty();
    }
  }

  protected chooseTrackBy(id: string): void {
    const choice = TRACK_BY.find((t) => t.id === id)?.id;
    if (choice) {
      this.form.controls.trackBy.setValue(choice);
      this.form.markAsDirty();
    }
  }

  protected async save(): Promise<void> {
    const draft = this.$draft();
    if (!draft) {
      this.form.markAllAsTouched();
      return;
    }
    const exercise = this.$exercise();
    if (exercise) {
      this.store.updateExercise(exercise.id, draft);
    } else {
      this.store.addExercise(draft);
    }
    await this.toasts.show(`${draft.name} saved`, 'success');
    await this.nav.navigateBack(this.back?.href ?? '/goals/lifts');
  }

  protected async archive(): Promise<void> {
    const exercise = this.$exercise();
    if (exercise) {
      this.store.archiveExercise(exercise.id);
      await this.toasts.show(`${exercise.name} archived · its history is kept`, 'success');
      // Its history screen is behind this one: skip it and go back to My lifts.
      await this.nav.navigateBack(this.back?.href.replace(/\/[^/]+$/u, '') ?? '/goals/lifts');
    }
  }
}
