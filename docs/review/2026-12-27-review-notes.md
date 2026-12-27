# Review notes (Dec 27)

Third review pass on `main` at `23ad836`: `src/` (the context field, the theme and copy logic, `site-url.mjs`, the sitemap and robots routes), the page and the tests. No bugs found. Merging to `main` deploys nothing (the push workflow only runs SonarCloud and the CUE check).

## The chosen theme flashes on load

`src/main.mjs` applies the saved theme (`rtok-site-theme`) only when the module script runs, after the first paint. A visitor who chose Light on a system in dark mode (or the reverse) sees the other theme first. Suggest a small inline script in the `<head>` of `src/pages/index.astro` that sets `data-theme` from `localStorage` before the stylesheet applies, keeping `main.mjs` for the select.

## `SITE_URL` accepts loopback and private addresses

`siteUrl` in `src/lib/site-url.mjs` rejects `localhost`, `127.0.0.1` and `.local`, but accepts `https://127.0.0.2`, `https://10.0.0.5`, `https://192.168.1.10` and a trailing-dot host such as `https://rtok.example.`. Its message promises "the final public HTTPS origin". Suggest rejecting IP literals (or at least the loopback, private and link-local ranges) and a trailing dot, with cases in `test/site.test.mjs`.

## The release version is written by hand in three places

`src/pages/index.astro` names v0.20.1 in the mise commands, the asset names and the release card, and `test/landing.test.mjs` asserts the same strings. It matches the current release today; the next RTOK release needs all of them changed together. Suggest one constant (for example in `src/lib/`) that the page and the test both read.
