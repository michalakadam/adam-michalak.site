import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ArticleService } from './article.service';
import { ArticleMeta } from './article.model';

const INDEX_URL = '/assets/articles/index.json';

const articles: ArticleMeta[] = [
  { title: 'First article', slug: 'first-article', date: '2026-01-02', summary: 'First summary', file: 'first.md' },
  { title: 'Second article', slug: 'second-article', date: '2025-12-31', summary: 'Second summary', file: 'second.md' },
];

describe('ArticleService', () => {
  let service: ArticleService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ArticleService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('requests the article index once for several readers of the list', () => {
    service.list().subscribe();
    service.list().subscribe();

    const requests = http.match(INDEX_URL);
    expect(requests).toHaveLength(1);
    requests[0].flush(articles);
  });

  it('returns the article whose slug matches', () => {
    let article: ArticleMeta | undefined;
    service.get('second-article').subscribe(meta => (article = meta));

    http.expectOne(INDEX_URL).flush(articles);

    expect(article).toEqual(articles[1]);
  });

  it('returns undefined for a slug that is not in the index', () => {
    let completed = false;
    let article: ArticleMeta | undefined = articles[0];
    service.get('missing-article').subscribe({
      next: meta => (article = meta),
      complete: () => (completed = true),
    });

    http.expectOne(INDEX_URL).flush(articles);

    expect(completed).toBe(true);
    expect(article).toBeUndefined();
  });

  describe('loadMarkdown', () => {
    function markdownFrom(source: string): string | undefined {
      let markdown: string | undefined;
      service.loadMarkdown('first.md').subscribe(text => (markdown = text));
      http.expectOne('/assets/articles/first.md').flush(source);
      return markdown;
    }

    it('removes the front matter', () => {
      expect(markdownFrom('---\ntitle: First\n---\n# Body')).toBe('# Body');
    });

    it('removes the front matter after a byte order mark', () => {
      expect(markdownFrom('\uFEFF---\ntitle: First\n---\n# Body')).toBe('# Body');
    });

    it('keeps a horizontal rule after the front matter', () => {
      expect(markdownFrom('---\ntitle: First\n---\n# Body\n\n---\n\nMore')).toBe('# Body\n\n---\n\nMore');
    });
  });
});
