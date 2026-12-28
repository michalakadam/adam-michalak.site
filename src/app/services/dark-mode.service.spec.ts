import { TestBed } from '@angular/core/testing';
import { DarkModeService } from './dark-mode.service';

function stubSystemTheme(prefersDark: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: prefersDark, media: query }));
}

function createService(): DarkModeService {
  const service = TestBed.inject(DarkModeService);
  TestBed.tick();
  return service;
}

describe('DarkModeService', () => {
  afterEach(() => {
    localStorage.clear();
    document.body.classList.remove('dark-mode');
    vi.unstubAllGlobals();
  });

  it('keeps light mode when the visitor saved light mode and the system prefers dark', () => {
    localStorage.setItem('darkMode', 'false');
    stubSystemTheme(true);

    expect(createService().isDarkMode()).toBe(false);
  });

  it('uses dark mode when the visitor saved dark mode and the system prefers light', () => {
    localStorage.setItem('darkMode', 'true');
    stubSystemTheme(false);

    expect(createService().isDarkMode()).toBe(true);
  });

  it('uses dark mode without a saved choice when the system prefers dark', () => {
    stubSystemTheme(true);

    expect(createService().isDarkMode()).toBe(true);
  });

  it('uses light mode without a saved choice when the system prefers light', () => {
    stubSystemTheme(false);

    expect(createService().isDarkMode()).toBe(false);
  });

  it('updates the body class and the saved choice when dark mode is toggled', () => {
    stubSystemTheme(false);
    const service = createService();

    service.toggleDarkMode();
    TestBed.tick();

    expect(document.body.classList.contains('dark-mode')).toBe(true);
    expect(localStorage.getItem('darkMode')).toBe('true');
  });
});
