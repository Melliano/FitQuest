import type { DebugElement, Type } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

/** The rendered instance of a stub component, for container tests (docs/testing.md §7). */
export function findStub<T>(fixture: ComponentFixture<unknown>, stub: Type<T>): T {
  // query() is typed as non-null but returns null when nothing matches.
  const found = fixture.debugElement.query(By.directive(stub)) as DebugElement | null;
  if (!found) {
    throw new Error(`${stub.name} is not rendered.`);
  }
  return found.componentInstance as T;
}
