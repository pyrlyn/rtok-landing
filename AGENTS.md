# AGENTS.md

Before changing this repository, read the [pyrlyn organization rules](https://github.com/pyrlyn/.github/blob/main/docs/Home.md),
including the [Markdown filename rule](https://github.com/pyrlyn/.github/blob/main/docs/markdown-filenames.md)
and [CUE-generated CI profile](https://github.com/pyrlyn/.github/blob/main/docs/profiles/ci-cue.md).
Follow more-specific local instructions; do not override mandatory organization rules.
Ask the maintainer if instructions conflict.

## Repository scope

This repository contains the standalone RTOK Context Pipeline landing source.
RTOK currently uses its existing publication; do not deploy this standalone design,
change its domain, or alter production routing without explicit maintainer approval.

Follow the repository's [README](README.md) for the approved design reference, static
Astro/Tailwind architecture, actual installation evidence, build and browser checks.
Keep the existing preview/production SEO distinction and accessible theme and motion behavior.
Do not invent install availability or release assets.

CI is generated from `ci/cue`. Use the documented local generator:

```bash
bash ci/cue/gen.sh
bash ci/cue/gen.sh check
bash ci/cue/gen.sh update
```
