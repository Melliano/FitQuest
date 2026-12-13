import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { flameOutline } from 'ionicons/icons';
import type { WeekPlan as WeekPlanModel } from '@core/models/quest.models';
import { ToastService } from '@core/error/toast.service';
import { ClockService } from '@core/platform/clock.service';
import { moveSession } from '@core/quest/plan';
import { QuestStore } from '@core/quest/quest.store';
import { GoalRow } from '@shared/ui/goal-row';
import { PageTitle } from '@shared/ui/page-title';
import { ProgressBar } from '@shared/ui/progress-bar';
import { toPlanEditorDays } from './data/plan-editor.mappers';
import { toTodayVm } from './data/today.mappers';
import { PlanEditor } from './ui/plan-editor';
import type { PlanMove } from './ui/plan-editor.models';
import { WeekPlan } from './ui/week-plan';

/** Today: the day's missions, how the week and month are going, and the next treat. */
@Component({
  selector: 'app-today-page',
  imports: [
    IonHeader,
    IonContent,
    IonIcon,
    IonModal,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    RouterLink,
    PageTitle,
    GoalRow,
    ProgressBar,
    WeekPlan,
    PlanEditor,
  ],
  templateUrl: './today.page.html',
  styleUrl: './today.page.scss',
})
export class TodayPage {
  private readonly store = inject(QuestStore);
  private readonly clock = inject(ClockService);
  private readonly toasts = inject(ToastService);

  protected readonly icons = { streak: flameOutline } as const;
  protected readonly $vm = computed(() =>
    toTodayVm(this.store.$data(), this.store.$summary(), this.store.$today()),
  );

  /** The plan being edited, or undefined while the editor is closed. */
  private readonly $draftState = signal<WeekPlanModel | undefined>(undefined);
  protected readonly $isEditing = computed(() => this.$draftState() !== undefined);
  protected readonly $editorDays = computed(() => {
    const draft = this.$draftState();
    return draft === undefined ? [] : toPlanEditorDays(draft, this.store.$today());
  });

  ionViewWillEnter(): void {
    this.clock.refresh();
  }

  protected editPlan(): void {
    this.$draftState.set(this.store.$data().settings.plan);
  }

  protected moveSession(move: PlanMove): void {
    this.$draftState.update((draft) =>
      draft === undefined ? draft : moveSession(draft, move.from, move.to),
    );
  }

  protected async savePlan(): Promise<void> {
    const draft = this.$draftState();
    this.$draftState.set(undefined);
    if (draft === undefined) {
      return;
    }
    const before = this.store.$data();
    this.store.changePlan(draft);
    if (this.store.$data() !== before) {
      await this.toasts.show('Plan updated from today', 'success');
    }
  }

  protected closeEditor(): void {
    this.$draftState.set(undefined);
  }
}
