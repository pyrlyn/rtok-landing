<h1><picture><source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg"><img src="assets/logo.svg" width="32" height="32" align="absmiddle" alt=""></picture> RTOK landing</h1>

Standalone source for the [RTOK](https://github.com/pyrlyn/rtok) Context Pipeline landing page. See [pyrlyn.dev/rtok](https://pyrlyn.dev/rtok/) for the product page.


## Design reference

Implement [Figma Concept 05: Context Pipeline (desktop, light)](https://www.figma.com/design/SSto8DkNU2ntHI7RXvxfH0/RTOK-%C2%B7-Context-Pipeline-Landing?node-id=2-2).
Companion artboards: [desktop dark](https://www.figma.com/design/SSto8DkNU2ntHI7RXvxfH0/RTOK-%C2%B7-Context-Pipeline-Landing?node-id=6-1678),
[mobile light](https://www.figma.com/design/SSto8DkNU2ntHI7RXvxfH0/RTOK-%C2%B7-Context-Pipeline-Landing?node-id=2-11),
[mobile dark](https://www.figma.com/design/SSto8DkNU2ntHI7RXvxfH0/RTOK-%C2%B7-Context-Pipeline-Landing?node-id=6-1914).
The implementation intentionally gives the glyph rain more density and the graph more pointer movement than the mockups.

## Build and preview

Requires Node 22.23.4 or later. [Astro](https://docs.astro.build/en/guides/styling/) generates static HTML; [Tailwind](https://tailwindcss.com/docs/installation/framework-guides/astro) compiles at build time. There is no server runtime or client framework.

```sh
npm ci
npm run dev
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

Vitest checks the animation model, page contracts, and preview vs. production SEO output. Playwright serves an independent static build and checks the actual browser, including no-JavaScript navigation, reduced motion, theme persistence and the copy action. The clipboard is stubbed so the tests never touch your system clipboard.

Publish only the contents of `dist/` at the root of a static host, not the source or npm dependencies. Set `SITE_URL` to the final HTTPS origin of the **landing page** for the production build. For example, `SITE_URL=https://rtok.example npm run build` illustrates the format only; do not deploy using that hostname. An IP address, a `.local` or `.localhost` name or a trailing dot stops the build. This setting controls canonical, social metadata, sitemap and its robots.txt entry. An unset setting produces a `noindex, nofollow` preview without a canonical or sitemap. Crawlers may read the preview HTML and observe its noindex directive, so robots.txt does not disallow the preview.

## Implementation notes

- `src/context-field.mjs` owns the pointer-reactive graph and the separate, slower streams of falling symbols. Its inputs are the host element and its pause control. The canvas is decorative and never receives clicks; reduced motion shows the same composition without animation. The frame loop stops when the page is hidden, the hero leaves the viewport, or motion is paused.
- The theme defaults to the operating system and can be changed in the header. A small inline script in the `<head>` applies the saved theme before the first paint. The theme and pause setting stay in local browser storage. There are no remote fonts, trackers, backend calls, or third-party scripts.
- `public/assets/` contains copies of the existing RTOK vector assets from [RTOK’s brand directory](https://github.com/pyrlyn/rtok/tree/main/brand) with the social sharing image also served from this directory.
- The install section takes the stable release from `src/lib/release.mjs`, the only place that names its version. Before changing it, review the stable release assets, the [Homebrew formula](https://github.com/pyrlyn/homebrew-tap/blob/main/Formula/rtok.rb), and the [RTOK install documentation](https://github.com/pyrlyn/rtok/blob/main/README.md). Announce a file or a package manager, npm included, only after it is actually published.

The existing Pyrlyn product page and hosting are unchanged.
