# Journal PDF Merger

A single-page React, TypeScript and Tailwind CSS application. Choose a subject, add a content PDF and select **Merge PDF**. The download is named after the subject, for example `Computer_Science_Merged_Journal.pdf`.

For immediate use, open the included `Journal-PDF-Merger.html` in a desktop browser. This self-contained edition works offline. Use the source project below to manage subjects or deploy to a website.

The six included journal sheets are the original supplied PDFs.

## Run locally

Use Node.js 22.18 or newer and npm. From the project directory, run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Network access is needed to install the locked npm packages. The running app uses its own static assets, including its PDF engine and subject sheets.

## Output order

| Content pages | Downloaded page order | Final pages |
| --- | --- | --- |
| 1 | Journal, content 1 | 2 |
| 4 | Journal, content 1, journal, content 2, journal, content 3, journal, content 4 | 8 |
| 25 | Journal followed by the corresponding content page, repeated 25 times | 50 |

The worker loads a private working copy of the uploaded PDF. It uses pdf-lib to copy the journal into distinct PDF page objects and inserts them at positions 0, 2, 4 and so on. Journal copies share resources such as fonts and images. The content pages keep their original streams, geometry, resources and rotation. Saving the result creates a new file. The original remains on the student’s device.

## Manage subjects

1. Put the new, unlocked single-page PDF in `public/journals/`. Use a simple filename such as `data-structures.pdf`. Printable sheets exported as ordinary PDFs work best.
2. Add a row to the array in `src/config/journals.json`. The order of the rows is the dropdown order.
3. Run `npm run check:journals`, rebuild and redeploy.

```json
{ "name": "Data Structures", "file": "data-structures.pdf" }
```

To rename a subject, edit its `name`. To replace a sheet, overwrite the referenced PDF. To remove a subject, delete its configuration row and remove the unused file. Every build checks for missing files, duplicate subjects, invalid PDF data, encryption and page counts. The browser checks the selected sheet again before enabling the merge.

## Production build

```sh
npm ci
npm test
npm run build
npm run preview
```

Vite writes the static site to `dist/`. The build includes a type check and journal validation. Open the preview URL for a local check. On any static host, serve the entire contents of `dist/`, including `assets/` and `journals/`. Relative asset paths support installation at the domain root or under a directory with a trailing slash.

The included prebuilt `dist/` can also be served immediately with any static HTTP server. For example, if Python is installed, run `python -m http.server 8080 --directory dist` and open `http://localhost:8080/`.

## Netlify

**From source.** Import your Git repository into Netlify. Select the folder containing `package.json` as the base directory if the project is nested. Use Node 22.18 or newer, build command `npm run build` and publish directory `dist`. The included `netlify.toml` sets the command and publish directory. Deploy the site.

**From the prebuilt files.** For manual deployment, drag the extracted `dist` directory into Netlify’s manual deploy area. Its top-level file must be `index.html`.

[Netlify’s Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

## Vercel

Import your Git repository as a new project. Select the directory containing `package.json` as the root, select **Vite** as the framework and choose Node 22.x (22.18 or newer) or 24.x. Deploy. The included `vercel.json` sets `npm run build` and `dist` as the output directory. There are no environment variables to configure.

[Vercel’s Vite guide](https://vercel.com/docs/frameworks/frontend/vite)

## Verify a deployment

Select each subject. Add a two-page PDF containing visibly different pages. Once validation finishes, merge and download. The four output pages should be the selected sheet, the first content page, the same sheet and the second content page. Replace or remove the input and confirm the previous download disappears. A missing journal file should yield a readable error even if a host returns an HTML fallback page.

## Validation, limits and privacy

- The picker and drop zone accept one content PDF. The extension, PDF signature, end marker, page tree and page dimensions are checked. The parser also rejects unreadable files and encryption.
- Each file is limited to 100 MiB (shown as 100 MB in the interface). Content is limited to 2,000 pages, giving a maximum output of 4,000 pages. Available device memory and PDF complexity affect real processing capacity. A job that exceeds three minutes stops with an error.
- Validation and merging run in dedicated, disposable Web Workers. Controls prevent duplicate merges. Changing an input invalidates the previous result. Replacing or removing an input cancels its pending validation.
- The app fetches only static application assets and the selected subject sheet. Uploaded PDF bytes never enter a network request. There is no account, database, analytics, service worker or browser storage of academic documents. Workers terminate when finished or cancelled. Old download URLs are revoked when inputs change or the page closes. A file the user chooses to download remains in their downloads folder.

## Project layout

```text
public/journals/              Six administrator-managed journal PDFs
public/journal.svg            Application icon
src/config/journals.json      Subject names and PDF filenames
src/App.tsx                   Select, upload, merge and download workflow
src/components/Icon.tsx       Interface icons
src/lib/files.ts              File limits, sizes and output names
src/lib/pdf.ts                PDF validation and interleaving
src/lib/document.worker.ts    Off-main-thread PDF jobs
src/lib/protocol.ts           Typed worker messages
src/lib/run-job.ts            Worker lifecycle and cancellation
src/main.tsx                  Application entry and page lifecycle
src/style.css                 Tailwind CSS and component styles
scripts/check-journals.mjs    Administrator and build-time validation
tests/                        Merge and validation tests and a locked fixture
dist/                         Prebuilt static application
netlify.toml, vercel.json     Hosting configuration
package.json, package-lock.json
vite.config.ts, postcss.config.mjs, tsconfig.json
```

## Release checks

`npm test` reopens the generated PDFs for 1, 2, 4, 5, 10, 25 and 250 input pages and compares each output page’s content streams, media box, crop box and rotation against its source. The tests also cover image data, untouched input bytes, damaged and locked PDFs, invalid templates and download names.

The prebuilt static release and offline HTML edition were assembled with locally available production libraries because the build environment could not reach the npm registry. They use React 19.2.7 and pdf-lib 1.17.1. The normal Vite build uses the versions pinned in the lockfile. npm validated the installation plan in a dry run. A fresh installation and Vite build, and live deployments to Netlify and Vercel, remain unverified. Both supplied editions were tested in Chromium, including file selection, PDF validation, merging and download.

