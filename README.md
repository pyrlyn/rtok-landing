# RTOK landing

Standalone source for the [RTOK](https://github.com/pyrlyn/rtok) Context Pipeline landing page. See [pyrlyn.dev/rtok](https://pyrlyn.dev/rtok/) for the product page.

## Preview and test locally

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory website
```

Open http://127.0.0.1:4173. Run the checks with `node --test website/test/*.test.mjs`.

See [website/README.md](website/README.md) for the backdrop component, themes and installation examples.
