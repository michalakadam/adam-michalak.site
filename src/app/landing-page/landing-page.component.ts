import { Component, signal } from '@angular/core';
import { MatButton } from "@angular/material/button";

import { trigger, state, animate, transition, style } from '@angular/animations';

export const fadeOut = trigger('fadeOut', [
  state('active', style({ opacity: 1 })),
  state('inactive', style({ opacity: 0 })),
  transition('active => inactive', [animate(1500)]),
  transition('inactive => active', [animate(1500)])
]);

@Component({
  selector: 'app-landing-page',
  templateUrl: './landing-page.component.html',
  styleUrls: ['./landing-page.component.scss'],
  standalone: true,
  animations: [fadeOut],
  imports: [
    MatButton
  ]
})
export class LandingPageComponent {

  readonly secondVerse = signal("a staff engineer");
  readonly thirdVerse = signal("who thinks in systems.");
  private invocationNumber = 0;
  readonly state = signal("inactive");

  private pickDescription(): void {
    this.invocationNumber++;
    if (this.invocationNumber % 4 === 0) {
      this.secondVerse.set("a staff engineer");
      this.thirdVerse.set("who thinks in systems.");
    } else if (this.invocationNumber % 4 === 1) {
      this.secondVerse.set("a platform engineer");
      this.thirdVerse.set("scaling how teams ship software.");
    } else if (this.invocationNumber % 4 === 2) {
      this.secondVerse.set("a technical leader");
      this.thirdVerse.set("bridging code, architecture, and organizational design.");
    } else {
      this.secondVerse.set("a team leader");
      this.thirdVerse.set("building teams that ship with confidence.");
    }
  }

  onDone() {
    if (this.state() === 'active') {
      // Just finished fading out to inactive, text is now invisible
      // This is the perfect time to change the text content
      this.state.set('inactive');
    } else {
      // Just finished fading in to active, text is now visible
      // Start the next cycle by fading out after a delay
      setTimeout(() => {
        this.pickDescription();
        this.state.set('active');
      }, 0);
    }
  }
}
