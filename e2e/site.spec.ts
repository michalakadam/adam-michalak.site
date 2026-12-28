import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

interface ArticleEntry {
  title: string;
  slug: string;
  date: string;
  summary?: string;
  file: string;
}

interface Heading {
  level: number;
  text: string;
}

const assetsDir = path.join(__dirname, '..', 'src', 'assets');
const articlesDir = path.join(assetsDir, 'articles');
const articles: ArticleEntry[] = JSON.parse(
  readFileSync(path.join(articlesDir, 'index.json'), 'utf8'),
);

// Resolves once every matching image has loaded, so a missing file fails the test.
async function expectImagesToLoad(images: Locator): Promise<void> {
  await expect
    .poll(() =>
      images.evaluateAll(elements =>
        elements.every(element => (element as HTMLImageElement).naturalWidth > 0),
      ),
    )
    .toBe(true);
}

const headingSelector = 'h1, h2, h3, h4, h5, h6';

// Compares text by its letters and digits only, so that Markdown markup and whitespace do not matter.
function normalizeText(text: string): string {
  return text.replace(/[^\p{L}\p{N}]+/gu, '');
}

// The Markdown body as the browser should render it: no front matter, no fenced code.
function articleBody(markdown: string): string {
  return markdown
    .replace(/^\uFEFF?---[\s\S]*?---\s*/, '')
    .replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[^\n]*$/gm, '');
}

function expectedHeadings(body: string): Heading[] {
  return [...body.matchAll(/^ {0,3}(#{1,6}) +(.+)$/gm)].map(match => ({
    level: match[1].length,
    text: normalizeText(match[2].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')),
  }));
}

async function renderedHeadings(page: Page): Promise<Heading[]> {
  const headings = await page
    .locator('markdown')
    .locator(headingSelector)
    .evaluateAll(elements =>
      elements.map(element => ({
        level: Number(element.tagName.slice(1)),
        text: element.textContent ?? '',
      })),
    );
  return headings.map(heading => ({ level: heading.level, text: normalizeText(heading.text) }));
}

async function renderedHrefs(page: Page): Promise<string[]> {
  return page
    .locator('markdown a[href]')
    .evaluateAll(elements => elements.map(element => element.getAttribute('href') ?? ''));
}

test('Home introduces the author and rotates the hero text', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Driven by growth.');
  await expect(page.getByText('Staff engineer with')).toBeVisible();
  await expect(page.locator('app-page-footer')).toContainText('© Adam Michalak');

  const descriptions = page.locator('.description');
  await expect
    .poll(() => descriptions.allTextContents())
    .toEqual(['a platform engineer', 'scaling how teams ship software.']);

  // The text is fully visible for about half a second, so poll often enough to catch it.
  const firstLine = descriptions.first();
  await expect
    .poll(() => firstLine.evaluate(element => Number(getComputedStyle(element).opacity)), {
      intervals: [50],
    })
    .toBeGreaterThan(0.8);

  await expect
    .poll(() => descriptions.allTextContents(), { timeout: 10_000 })
    .toEqual(['a technical leader', 'bridging code, architecture, and organizational design.']);

  await expect(page.locator('img')).toHaveCount(3);
  await expectImagesToLoad(page.locator('img'));
});

test('Resume button downloads the CV', async ({ page, request }) => {
  await page.goto('/');

  const resume = page.getByRole('link', { name: 'Download my resume' });
  await expect(resume).toHaveAttribute('href', 'https://adam-michalak.site/cv.pdf');
  await expect(resume).toHaveAttribute('download', 'Adam_Michalak_cv.pdf');
  await expect(resume).toHaveCSS('text-decoration-line', 'none');
  await expect(resume).toHaveCSS('background-color', 'rgb(26, 26, 26)');
  await expect(resume).toHaveCSS('color', 'rgb(255, 255, 255)');

  const response = await request.get('/cv.pdf');
  expect(response.ok()).toBe(true);
  expect(await response.body()).toEqual(readFileSync(path.join(assetsDir, 'cv.pdf')));
});

test('Navigation moves between home, the list and an article', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('a[href="https://github.com/michalakadam"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://www.linkedin.com/in/michalak-adam"]')).toHaveCount(1);

  const articlesLink = page.getByRole('link', { name: 'articles', exact: true });
  await articlesLink.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/articles$/);
  await expect(page.locator('.navigation-link')).toHaveClass(/\bactive\b/);
  await expect(articlesLink).toHaveAttribute('aria-current', 'page');

  await page.locator('.article-link').first().click();
  await expect(page).toHaveURL(new RegExp(`/articles/${articles[0].slug}$`));
  await expect(page.locator('markdown h1')).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/articles$/);
  await expect(page.locator('.articles-list')).toBeVisible();

  await page.getByRole('link', { name: 'Adam Michalak', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.navigation-link')).not.toHaveClass(/\bactive\b/);
});

test('Articles list shows every article in order', async ({ page }) => {
  await page.goto('/articles');

  const items = page.locator('.articles-list > li');
  await expect(items).toHaveCount(articles.length);

  for (const [index, article] of articles.entries()) {
    const item = items.nth(index);
    await expect(item.locator('.title')).toHaveText(article.title);
    await expect(item.locator('.summary')).toHaveText(article.summary ?? '');
    await expect(item.locator('time')).toHaveAttribute('datetime', article.date);
    await expect(item.locator('a')).toHaveAttribute('href', `/articles/${article.slug}`);
  }
});

test('Every article renders its Markdown', async ({ page }) => {
  for (const article of articles) {
    await test.step(article.slug, async () => {
      const body = articleBody(readFileSync(path.join(articlesDir, article.file), 'utf8'));
      await page.goto(`/articles/${article.slug}`);

      await expect
        .poll(() => renderedHeadings(page))
        .toEqual(expectedHeadings(body));

      const hrefs = await renderedHrefs(page);
      for (const match of body.matchAll(/(?<!!)\[[^\]]*\]\((https?:\/\/[^\s)]+)/g)) {
        const url = match[1];
        expect(hrefs.some(href => href.startsWith(url)), `rendered link for ${url}`).toBe(true);
      }

      const expectedImageCount = (body.match(/!\[/g) ?? []).length;
      const images = page.locator('markdown img');
      await expect(images).toHaveCount(expectedImageCount);
      await expectImagesToLoad(images);

      const renderedText = (await page.locator('markdown').textContent()) ?? '';
      for (const markup of ['**', '](', 'slug:']) {
        expect(renderedText, `rendered text without ${markup}`).not.toContain(markup);
      }
    });
  }
});

test('Dark mode can be switched and is remembered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/articles/professional-excellence');

  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('markdown h1')).toHaveCSS('color', 'rgb(26, 26, 26)');

  const githubIcon = page.locator('#github-icon');
  const lightIconSource = await githubIcon.getAttribute('src');

  // The checkbox is 0x0 px, so the visible label is clicked.
  await page.locator('.dark-mode-toggle').click();
  const darkModeToggle = page.getByRole('checkbox', { name: 'Dark mode toggle' });
  await expect(darkModeToggle).toBeChecked();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(26, 26, 26)');
  await expect(page.locator('markdown h1')).toHaveCSS('color', 'rgb(224, 224, 224)');
  await expect(githubIcon).not.toHaveAttribute('src', lightIconSource ?? '');
  await expectImagesToLoad(page.locator('#github-icon, #linkedin-icon'));

  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Dark mode toggle' })).toBeChecked();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(26, 26, 26)');
});

test('Unknown address shows the not-found page', async ({ page }) => {
  for (const address of ['/foo/bar', '/articles/does-not-exist']) {
    await test.step(address, async () => {
      await page.goto(address);

      await expect(page.getByText('Unfortunately this page does not exist.')).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${address}$`));
      await expect(page.locator('markdown')).toHaveCount(0);
    });
  }
});

test('Pages fit a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });

  const pages = [
    { url: '/', mainContent: '.about-content' },
    { url: '/articles', mainContent: '.articles-list' },
    { url: '/articles/projects-with-deep-research', mainContent: 'markdown h1' },
  ];

  for (const { url, mainContent } of pages) {
    await test.step(url, async () => {
      await page.goto(url);
      await expect(page.locator(mainContent).first()).toBeVisible();

      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);

      await expect(page.locator('.name')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.navigation-link')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.dark-mode-toggle')).toBeInViewport({ ratio: 1 });
    });
  }
});
