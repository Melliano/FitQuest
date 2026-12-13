import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { getButton, getByText } from '../../../testing/dom';
import { LogPage } from './log.page';

describe('LogPage', () => {
  async function setup() {
    const store = createQuestStoreMock();
    store.preview.mockReturnValue({
      lines: [{ id: 'daily-session', label: 'Chest & triceps', points: 60, isMilestone: false }],
      total: 60,
    });
    store.log.mockReturnValue({ lines: [], total: 60 });
    const toasts = createToastServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideQuestStoreMock(store),
        provideToastServiceMock(toasts),
      ],
    });
    const fixture = TestBed.createComponent(LogPage);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, store, toasts, navigate };
  }

  it('asks for details before it can preview a run', async () => {
    const { element } = await setup();

    expect(getByText(element, 'Fill in the details to see the points it earns.')).toBeTruthy();
  });

  it('previews the points for a lift as soon as it is picked', async () => {
    const { fixture, element, store } = await setup();

    getButton(element, 'Chest & triceps').click();
    await fixture.whenStable();

    expect(store.preview).toHaveBeenLastCalledWith({
      kind: 'lift',
      session: 'chest-triceps',
      effort: 'steady',
      sets: [],
    });
    expect(getByText(element, '+60 pts')).toBeTruthy();
  });

  it('saves the mission, says what it earned and goes back to Today', async () => {
    const { fixture, element, store, toasts, navigate } = await setup();
    getButton(element, 'Chest & triceps').click();
    await fixture.whenStable();

    getButton(element, 'Complete mission').click();
    await fixture.whenStable();

    expect(store.log).toHaveBeenCalledExactlyOnceWith({
      kind: 'lift',
      session: 'chest-triceps',
      effort: 'steady',
      sets: [],
    });
    expect(toasts.show).toHaveBeenCalledWith('Mission complete · +60 pts', 'success');
    expect(navigate).toHaveBeenCalledWith('/today');
  });
});
