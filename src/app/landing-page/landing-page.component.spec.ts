import { LandingPageComponent } from './landing-page.component';

type DescriptionPair = [string, string];

function currentDescription(component: LandingPageComponent): DescriptionPair {
  return [component.secondVerse, component.thirdVerse];
}

function completeFadeCycle(component: LandingPageComponent): void {
  component.onDone(null);
  vi.runAllTimers();
  component.onDone(null);
}

describe('LandingPageComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('cycles through all four descriptions and returns to the first one', () => {
    const component = new LandingPageComponent();
    const shown: DescriptionPair[] = [currentDescription(component)];

    for (let cycle = 0; cycle < 4; cycle++) {
      completeFadeCycle(component);
      shown.push(currentDescription(component));
    }

    expect(shown).toEqual([
      ['a staff engineer', 'who thinks in systems.'],
      ['a platform engineer', 'scaling how teams ship software.'],
      ['a technical leader', 'bridging code, architecture, and organizational design.'],
      ['a team leader', 'building teams that ship with confidence.'],
      ['a staff engineer', 'who thinks in systems.'],
    ]);
  });

  it('is active after the text fades in and inactive after it fades out', () => {
    const component = new LandingPageComponent();

    component.onDone(null);
    vi.runAllTimers();
    expect(component.state).toBe('active');

    component.onDone(null);
    expect(component.state).toBe('inactive');
  });
});
