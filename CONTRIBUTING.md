# Contributing to Margin

Thanks for wanting to improve it. The workflow is deliberately plain.

## Workflow

1. Fork the repository.
2. Create a branch with a short name: `fix/editor-scroll`, `feat/export-markdown`.
3. Make the change and keep it focused. One idea per pull request.
4. Run it locally (see the README) and check the flow you touched in a browser.
5. Open a pull request against `main` on this repository. Describe what changed and why.

`main` is protected: it takes pull requests, not direct pushes. A pull request needs a passing build before it merges.

## What fits

- Bug fixes, accessibility fixes, better mobile behaviour.
- Small, well-scoped features that fit the idea of the tool.
- Typo and copy fixes in either language.

## What does not fit

- Trackers, analytics, ad code, or anything that phones home.
- Replacing the design system or the stack (Next.js, React, TypeScript, Cloudflare Pages, D1).
- Renaming the project or moving it to another domain.

## Code

- TypeScript, strict mode. No `any` unless it is genuinely the only option.
- Tailwind classes plus the CSS variables in `app/globals.css` for colour; do not hard-code colours.
- Arabic and English both need to work: every new string goes into the dictionary in `src/MarginApp.tsx` and the layout has to hold up in RTL.
- Respect `prefers-reduced-motion` for anything that moves.

## Commit messages

Plain and in the imperative: `Add export to markdown`, `Fix note list order after delete`.

## License

Contributions land under the MIT license in `LICENSE`, with the copyright held by Saif Fikry.
