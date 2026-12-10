# Editing the portfolio

Everything you'll normally change lives in **`content/`**: plain JSON and Markdown files. There's no build step, so you edit a file, refresh the page, commit and push.

## 1. Preview locally

The pages load `content/*.json` with `fetch`, which browsers block for `file://` pages. Serve the folder instead:

```bash
cd D:\Dev\FahimFuad.github.io
python -m http.server 8000
```

Then open http://localhost:8000. If you edit a JSON file and see `Could not load content/...`, the JSON almost certainly has a syntax error, usually a missing or extra comma. Paste it into https://jsonlint.com to find it.

## 2. Where things are

```
index.html                 Home (asteroids, about, stack, blog, contact)
blog/index.html            All posts
blog/post.html             One post: post.html?p=<slug>
resume/index.html          Resume (print button makes a clean PDF)
404.html                   Not found page

content/profile.json       Your name, bio, "now" line, socials, email, resume PDF
content/posts.json         Every blog post (newest first is automatic)
content/posts/*.md         Post bodies
content/resume.json        Resume sections and skills

assets/img/mark.svg        Logo (nav, footer and the background watermark)
assets/img/favicon.png     Browser tab icon
assets/img/social.webp     Preview image when a link to the site is shared
assets/css/base.css        All styling (colors are the variables at the top)
assets/js/site.js          Nav links (NAV), footer, Markdown
assets/js/pages/*.js       One script per page
```

**Paths:** every path you write in `content/` (JSON *and* Markdown) is relative to the **site root**, like `assets/img/foo.webp` or `content/posts/img/bar.webp`. No leading `/`. GitHub Pages is case-sensitive: `Foo.webp` and `foo.webp` are different files.

## 3. Your info

Edit `content/profile.json`:

| Field | What it does |
|---|---|
| `name`, `alias`, `role`, `location`, `affiliation` | `name` is the big headline on the home page (last word slightly dimmer); `role` sits above it. Also used in the footer and resume. |
| `now`, `nowUpdated` | The "Now (Oct 2026):" line under your bio. Update the date when you change it, a stale "now" is worse than none. |
| `bio` | Paragraphs of the "Hey, I'm Rid." section. Write them the way you talk. |
| `email` | Empty = hidden. Fill it to get a mail button on Contact and a line on the resume. |
| `resumePdf` | Empty = hidden. Put a PDF at e.g. `assets/resume.pdf` and write that path to get a Download PDF button. |
| `socials` | The platform strip at the end of the home page (and the footer on other pages): `{ "label", "handle", "url", "icon" }`. `icon` is a file name from `assets/img/icons/` (github, discord, x, facebook, instagram, steam, reddit). For a new one, download its SVG from https://simpleicons.org into that folder; without an icon you get a generic link symbol. The Instagram entry also becomes the "DM me on Instagram" button. `email` is added to the end of the strip. |

## 4. Blog posts

### Add a post

1. **Pick a slug**: a short name for the URL, lowercase with dashes, like `render-graph-notes`.
2. **Write it**: copy `content/posts/_TEMPLATE.md` to `content/posts/<slug>.md` and write in Markdown. Start straight with the text and use `##` for sections; the title, date and tags come from the next step.
3. **Add images** (optional): put them in `content/posts/img/` and write `![description](content/posts/img/name.webp)`. The site shows them in black and white.
4. **List it**: add an entry at the top of `content/posts.json`, with a comma after its `}`:
   ```json
   {
       "slug": "render-graph-notes",
       "title": "Notes on Surge's render graph",
       "date": "2026-10-20",
       "summary": "Shown in the post list.",
       "tags": ["Graphics", "Surge"],
       "file": "content/posts/render-graph-notes.md"
   }
   ```
5. **Check it** (see section 1): http://localhost:8000/blog/post.html?p=render-graph-notes
6. **Publish** (see section 8).

| Field | Required | Notes |
|---|---|---|
| `slug` | yes | Must be unique. Changing it later breaks links to the post. |
| `title` | yes | Shown in the list and at the top of the post. |
| `date` | yes | `YYYY-MM-DD`. Posts sort by it, newest first, and the newest three show on the home page. |
| `file` | no | Only needed if the Markdown file isn't `content/posts/<slug>.md`. |
| `summary` | no | The line under the title in the list. |
| `tags` | no | Become the filter buttons on the Blog page. |
| `draft` | no | `true` hides the post from the site. The file is still public on GitHub. |

Code blocks are highlighted for `cpp`, `lua`, `glsl`, `matlab`, `csharp`, `bash` and `json`: put the name right after the opening ```` ``` ````.

### Edit or remove a post

To edit, change the `.md` file or its entry. To remove, delete its entry from `content/posts.json`, then the `.md` file and its images.

## 5. Resume

`content/resume.json` has a `summary`, a list of `sections` (each with `items`: `title`, `org`, `period`, optional `link` and `points`), `skills` groups and `languages`. Add or remove sections freely; they render in order. The skills groups also feed the "Stack" section on the home page.

To make a PDF: open the Resume page and press **Print / save as PDF** (Ctrl+P). The print layout drops the nav and dark background.

## 6. Navigation

The nav is generated from the `NAV` array at the top of `assets/js/site.js`. Add `{ label: 'Talks', href: 'talks/' }` and create `talks/index.html` (copy `blog/index.html`, keep `data-root="../"`, and point it at your own script).

## 7. Look and feel

- **Colors:** the variables at the top of `assets/css/base.css` (`--accent`, `--surface`, `--bg` ...).
- **Fonts:** Roboto Condensed (everything) and JetBrains Mono (code blocks) are self-hosted in `assets/fonts/` (both OFL).
- **Panels:** any `.tile` with a `data-title="..."` gets an editor-style title bar.
- **Home hero:** the asteroid field (`asteroids`) is in `assets/js/pages/home.js`.

## 8. Publish

```bash
git add -A
git commit -m "Update portfolio"
git push
```

GitHub Pages serves the `master` branch root at https://ridhwandll.github.io/ (Settings > Pages > Deploy from a branch). It usually updates within a minute. `.nojekyll` makes Pages serve files as they are.
