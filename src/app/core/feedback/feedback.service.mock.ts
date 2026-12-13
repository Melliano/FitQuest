import type { Provider } from '@angular/core';
import { FeedbackService } from './feedback.service';

export function createFeedbackServiceMock() {
  return { give: vi.fn<FeedbackService['give']>() } satisfies Partial<FeedbackService>;
}

export type FeedbackServiceMock = ReturnType<typeof createFeedbackServiceMock>;

export function provideFeedbackServiceMock(mock = createFeedbackServiceMock()): Provider {
  return { provide: FeedbackService, useValue: mock };
}
