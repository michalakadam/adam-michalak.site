import { test as base, expect } from '@playwright/test';

const localHost = '127.0.0.1';
const failedResourceMessage = 'Failed to load resource';

function isHttpUrl(url: URL): boolean {
  return url.protocol === 'http:' || url.protocol === 'https:';
}

function isExternalResource(location: string): boolean {
  try {
    const url = new URL(location);
    return isHttpUrl(url) && url.hostname !== localHost;
  } catch {
    return false;
  }
}

export const test = base.extend<{ failOnBrowserErrors: void }>({
  failOnBrowserErrors: [
    async ({ context, page }, use) => {
      // Requests to other hosts are blocked so that the tests depend only on the local server.
      await context.route(
        url => isHttpUrl(url) && url.hostname !== localHost,
        route => route.abort(),
      );

      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => {
        if (message.type() !== 'error') {
          return;
        }
        const blockedExternalResource =
          message.text().startsWith(failedResourceMessage) &&
          isExternalResource(message.location().url);
        if (!blockedExternalResource) {
          errors.push(message.text());
        }
      });

      await use();

      expect(errors, 'unexpected browser errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
