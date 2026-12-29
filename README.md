# Personal homepage

[Planet](https://xiuyu-wu.github.io/) is the default homepage.
[Spectrum](https://xiuyu-wu.github.io/spectrum/) presents the same profile with interactive research previews.
The footer of each page links to the other edition.

## Updating the profile

Edit [profile.json](profile.json) once for both pages. Pushing to `main` runs the tests,
renders both HTML templates and publishes the static files in `_site/` through GitHub Pages.

- Set `affiliation` to the ID of the current education entry. The biography can reference
  its school and linked advisors with `{affiliation}` and `{advisors}`. Other school IDs
  such as `{masters}` also work.
- Use `{interests}` for the list of research interests. Each label can optionally specify
  a Spectrum preview with `view` set to `generate`, `spectral` or `detect`.
- Use HTTPS for external links. The portrait and WeChat image filenames refer to `imgs/`.

## Local preview

Use Node.js 22 or newer and Python 3. No packages are required.

```sh
node --test tests/*.test.mjs
node build.mjs
python3 -m http.server 4173 --bind 127.0.0.1 --directory _site
```

Open [Planet](http://127.0.0.1:4173/) or [Spectrum](http://127.0.0.1:4173/spectrum/).
Both source `index.html` files are templates. Run `node build.mjs` again after edits
and refresh the browser. Only the built site is published.
