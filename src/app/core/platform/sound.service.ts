import { DOCUMENT, inject, Injectable } from '@angular/core';

/** One note of a sound: a pitch that rings and fades. Seconds from the sound's start. */
export interface Tone {
  readonly hz: number;
  readonly at: number;
  readonly length: number;
  readonly gain: number;
  readonly wave: 'sine' | 'triangle';
}

/**
 * Plays short sounds made in the browser from notes, so the app ships no audio files. They're
 * "ambient": they follow the iPhone's silent switch and don't stop music that's playing.
 */
@Injectable({ providedIn: 'root' })
export class SoundService {
  private readonly window = inject(DOCUMENT).defaultView;
  private context: AudioContext | undefined;

  play(tones: readonly Tone[]): void {
    const context = this.audio();
    if (!context) {
      return;
    }
    // The browser may have paused it until the person touched the page; this is after a tap.
    void context.resume();
    const start = context.currentTime;
    for (const tone of tones) {
      ring(context, tone, start + tone.at);
    }
  }

  private audio(): AudioContext | undefined {
    if (this.context) {
      return this.context;
    }
    if (!this.window || typeof this.window.AudioContext !== 'function') {
      return undefined;
    }
    setAmbient(this.window.navigator);
    this.context = new this.window.AudioContext();
    return this.context;
  }
}

/** A note that starts quickly and dies away, like a small bell. */
function ring(context: AudioContext, tone: Tone, at: number): void {
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  oscillator.type = tone.wave;
  oscillator.frequency.value = tone.hz;
  volume.gain.setValueAtTime(0, at);
  volume.gain.linearRampToValueAtTime(tone.gain, at + 0.008);
  volume.gain.exponentialRampToValueAtTime(0.0001, at + tone.length);
  oscillator.connect(volume).connect(context.destination);
  oscillator.start(at);
  oscillator.stop(at + tone.length + 0.05);
}

/** Safari's Audio Session API (iOS 17+): "ambient" respects the silent switch. */
function setAmbient(navigator: Navigator): void {
  const session: unknown = Reflect.get(navigator, 'audioSession');
  if (typeof session === 'object' && session !== null) {
    Reflect.set(session, 'type', 'ambient');
  }
}
