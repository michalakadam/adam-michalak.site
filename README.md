# adam-michalak.site

Personal site and blog of Adam Michalak: [adam-michalak.site](https://adam-michalak.site).

It is a single-page application built with Angular and Angular Material. Articles are Markdown files, rendered in the browser by ngx-markdown.

## Development

You need Node.js 22, version 22.22.3 or newer.

```bash
npm ci
npm start
```

The site runs at `http://localhost:4200` and reloads when a file changes.

## Tests

The browser tests need Chromium, installed once:

```bash
npx playwright install --only-shell chromium
```

Run every check with:

```bash
npm run check
```

| Command | What it covers |
| --- | --- |
| `npm run lint` | ESLint rules for TypeScript, Angular and template accessibility |
| `npm run test:scripts` | The script that builds the article index |
| `npm test` | Components and services, with Vitest |
| `npm run test:e2e` | The production build in a real browser, with Playwright |

GitHub Actions runs the same checks on every pull request to `master`.

## Adding an article

1. Create a Markdown file in `src/assets/articles`:

   ```markdown
   ---
   title: "Article title"
   slug: "article-title"
   date: "2026-01-31"
   summary: "One sentence shown on the list"
   ---

   # Article title
   ```

2. Run `npm run build-articles` to update `src/assets/articles/index.json`.
3. Commit both files.

## Publishing

A push to `master` builds the site and publishes the result to the `deploy` branch. See [publish.yml](.github/workflows/publish.yml).

## License

The code is available under the [MIT License](LICENSE).

The license does not cover the articles in `src/assets/articles`, the CV, or personal information on the site. All rights to them are reserved.
