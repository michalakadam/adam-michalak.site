import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { NEVER, of } from 'rxjs';
import { provideMarkdown } from 'ngx-markdown';
import { ArticleDetailComponent } from './article-detail.component';
import { ArticleService } from './article.service';

const NOT_FOUND_TEXT = 'Unfortunately this page does not exist.';

describe('ArticleDetailComponent', () => {
  let fixture: ComponentFixture<ArticleDetailComponent>;

  function createComponent(articles: Partial<ArticleService>): void {
    TestBed.configureTestingModule({
      imports: [ArticleDetailComponent],
      providers: [
        provideMarkdown(),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ slug: 'some-article' })) },
        },
        { provide: ArticleService, useValue: articles },
      ],
    });
    fixture = TestBed.createComponent(ArticleDetailComponent);
    fixture.detectChanges();
  }

  it('shows neither the article nor the not-found page while the index is loading', () => {
    createComponent({ get: () => NEVER });

    expect(fixture.nativeElement.querySelector('markdown')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain(NOT_FOUND_TEXT);
  });

  it('shows the not-found page when the slug is not in the index', () => {
    createComponent({ get: () => of(undefined) });

    expect(fixture.nativeElement.querySelector('markdown')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain(NOT_FOUND_TEXT);
  });
});
