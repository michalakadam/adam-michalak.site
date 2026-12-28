import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { ArticlesListComponent } from './articles-list.component';
import { ArticleService } from './article.service';
import { ArticleMeta } from './article.model';

describe('ArticlesListComponent', () => {
  let articles$: Subject<ArticleMeta[]>;
  let fixture: ComponentFixture<ArticlesListComponent>;

  beforeEach(() => {
    articles$ = new Subject<ArticleMeta[]>();
    TestBed.configureTestingModule({
      imports: [ArticlesListComponent],
      providers: [
        provideRouter([]),
        { provide: ArticleService, useValue: { list: () => articles$ } },
      ],
    });
    fixture = TestBed.createComponent(ArticlesListComponent);
    fixture.detectChanges();
  });

  it('shows a loading message until the articles arrive', () => {
    expect(fixture.nativeElement.textContent).toContain('Loading…');
  });

  it('shows a message when there are no articles', () => {
    articles$.next([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nothing here yet.');
  });

  it('lists the articles in the order the service returns them', () => {
    articles$.next([
      { title: 'Newer', slug: 'newer', date: '2026-02-01', summary: 'Newer summary', file: 'newer.md' },
      { title: 'Older', slug: 'older', date: '2025-02-01', summary: 'Older summary', file: 'older.md' },
    ]);
    fixture.detectChanges();

    const titles = Array.from(
      fixture.nativeElement.querySelectorAll('.article-link .title'),
      (node: HTMLElement) => node.textContent,
    );
    expect(titles).toEqual(['Newer', 'Older']);
  });
});
