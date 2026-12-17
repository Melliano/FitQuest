import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Notice } from './notice';

describe('Notice', () => {
  it('shows the title and the detail, announced as a status', async () => {
    const fixture = TestBed.createComponent(Notice);
    fixture.componentRef.setInput('title', 'Logging for Tue 15 Dec');
    fixture.componentRef.setInput('detail', 'It counts for Tue 15 Dec.');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.getAttribute('role')).toBe('status');
    expect(element.textContent).toContain('Logging for Tue 15 Dec');
    expect(element.textContent).toContain('It counts for Tue 15 Dec.');
  });

  it('puts a button marked notice-end beside the text', async () => {
    const fixture = TestBed.createComponent(NoticeWithButton);
    await fixture.whenStable();
    const notice = (fixture.nativeElement as HTMLElement).querySelector('app-notice');

    expect(notice?.lastElementChild?.textContent.trim()).toBe('Today');
  });
});

@Component({
  imports: [Notice],
  template: `<app-notice title="Catching up Tue 15 Dec"
    ><button notice-end>Today</button></app-notice
  >`,
})
class NoticeWithButton {}
