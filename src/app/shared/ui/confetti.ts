import { Component, effect, ElementRef, inject, input, viewChild } from '@angular/core';
import { prefersReducedMotion } from './motion';

/** One scrap of paper: where it is, how it's moving and turning, its size and colour. */
interface Scrap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  readonly width: number;
  readonly height: number;
  readonly colour: string;
}

const scrapCount = 90;
const lastsMs = 2200;
const gravity = 0.32;
const drag = 0.985;
/** Theme colours the confetti is cut from (tokens.css), so it suits light and dark. */
const colourTokens = ['--quest', '--quest-line', '--banner-accent', '--food', '--over', '--card'];

/**
 * A burst of confetti over the screen, for the big wins only. Each time `burst` changes it fires
 * once from `origin` (fractions of the screen, from the top left). Nothing happens with "Reduce
 * motion" on, or for the first value, so opening a screen never fires it.
 *
 *   <app-confetti [burst]="$wins()" [origin]="{ x: 0.5, y: 0.45 }" />
 */
@Component({
  selector: 'app-confetti',
  templateUrl: './confetti.html',
  styleUrl: './confetti.scss',
  host: { 'aria-hidden': 'true' },
})
export class Confetti {
  readonly burst = input(0);
  readonly origin = input({ x: 0.5, y: 0.4 });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private firstBurst: number | undefined;

  protected readonly fire = effect((onCleanup) => {
    const burst = this.burst();
    this.firstBurst ??= burst;
    if (burst === this.firstBurst || prefersReducedMotion()) {
      return;
    }
    const stop = this.throwConfetti(this.canvas().nativeElement, this.origin());
    onCleanup(stop);
  });

  /** Runs the burst on the canvas; returns a function that stops it early. */
  private throwConfetti(canvas: HTMLCanvasElement, origin: { x: number; y: number }): () => void {
    const draw = canvas.getContext('2d');
    if (!draw || typeof requestAnimationFrame !== 'function') {
      return () => undefined;
    }
    const { width, height } = canvas.getBoundingClientRect();
    const scale = devicePixelRatio || 1;
    canvas.width = width * scale;
    canvas.height = height * scale;
    draw.scale(scale, scale);
    const scraps = cutScraps(width * origin.x, height * origin.y, this.colours());
    let frame = 0;
    let started: number | undefined;
    const step = (now: number): void => {
      started ??= now;
      draw.clearRect(0, 0, width, height);
      for (const scrap of scraps) {
        move(scrap);
        draw.save();
        draw.translate(scrap.x, scrap.y);
        draw.rotate(scrap.turn);
        draw.fillStyle = scrap.colour;
        draw.fillRect(-scrap.width / 2, -scrap.height / 2, scrap.width, scrap.height);
        draw.restore();
      }
      if (now - started < lastsMs) {
        frame = requestAnimationFrame(step);
      } else {
        draw.clearRect(0, 0, width, height);
      }
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      draw.clearRect(0, 0, width, height);
    };
  }

  private colours(): readonly string[] {
    const style = getComputedStyle(this.host.nativeElement);
    return colourTokens.map((token) => style.getPropertyValue(token).trim()).filter(Boolean);
  }
}

function cutScraps(x: number, y: number, colours: readonly string[]): Scrap[] {
  return Array.from({ length: scrapCount }, (_, i) => ({
    x,
    y,
    vx: (Math.random() - 0.5) * 9,
    vy: -Math.random() * 10 - 4,
    turn: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.4,
    width: 5 + Math.random() * 5,
    height: 3 + Math.random() * 4,
    colour: colours[i % Math.max(1, colours.length)] ?? 'currentColor',
  }));
}

function move(scrap: Scrap): void {
  scrap.vy += gravity;
  scrap.vx *= drag;
  scrap.x += scrap.vx;
  scrap.y += scrap.vy;
  scrap.turn += scrap.spin;
}
