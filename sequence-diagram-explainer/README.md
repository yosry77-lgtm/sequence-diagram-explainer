# Sequence Diagram Explainer: your own site on Cloudflare

This is the Sequence Diagram Explainer from claude.ai, packaged to run on Cloudflare Pages so you can open it, link to it, or embed it in another web page.

It works the same way as your Open Finance Bank Status site: GitHub holds the files, and every change you commit is published to Cloudflare automatically.

## What works where

| Feature | On your site, AI off (default) | On your site, AI on |
|---|---|---|
| UAE data-sharing walkthrough, interactive diagram, payloads | Yes | Yes |
| Spec check and build list (Markdown copy, Jira CSV download) | Yes | Yes |
| Diagrams you added earlier on claude.ai | No: they are saved in that browser only | No |
| **+ Add a diagram** and **Ask Claude about this step** | No | Yes, using your Anthropic API key |

## What's in the repository

| Path | What it is |
|---|---|
| `site/index.html` | The page (one file, no build step) |
| `site/_headers` | Basic security headers |
| `functions/api/claude.js` | The AI function: passes requests to the Anthropic API with your key. Off until you add a key |
| `functions/api/health.js` | Tells the page whether AI is on |
| `.github/workflows/deploy.yml` | Publishes to Cloudflare Pages on every commit |

## One-time setup (about 10 minutes)

You already have a Cloudflare account and an API token from the Bank Status site; reuse them.

1. **Create a repository.** On GitHub, click **New repository**, name it `sequence-diagram-explainer`, choose **Private**, and don't add a README.
2. **Upload the files.** Click **uploading an existing file**, unzip the package and drag the *contents* of the `sequence-diagram-explainer` folder into the browser. Check that `.github`, `functions`, `site`, `README.md` and `.gitignore` all appear, then click **Commit changes**.
   - If `.github` is hidden and doesn't upload: **Add file → Create new file**, name it `.github/workflows/deploy.yml`, paste in that file's contents and commit.
3. **Add the two secrets.** In the new repository: **Settings → Secrets and variables → Actions → New repository secret**:

   | Name | Value |
   |---|---|
   | `CLOUDFLARE_API_TOKEN` | the same token as the Bank Status repository (the `github-open-finance` token with Cloudflare Pages · Edit) |
   | `CLOUDFLARE_ACCOUNT_ID` | the same Account ID |

   GitHub doesn't show saved secret values. If you don't have the token any more, create a new one as in part A of the Bank Status Cloudflare guide.
4. **Publish.** Go to **Actions → Publish site → Run workflow**. After about a minute, the **Deploy to Cloudflare Pages** step prints the address, normally `https://sequence-diagram-explainer.pages.dev`.

The site is now public: anyone with the address can open it. To limit it to named people, see "Keep it private" below.

## Switch on the AI features (optional)

1. Create an API key at console.anthropic.com → **API Keys**. Set a monthly spend limit under **Billing → Limits**. Reading one large diagram costs roughly a few US cents to a few tens of cents, depending on its size.
2. In Cloudflare: **Workers & Pages → sequence-diagram-explainer → Settings → Variables and Secrets → Add**.
   - Type **Secret**, name `ANTHROPIC_API_KEY`, value: your key. Save.
3. Run the workflow again (**Actions → Publish site → Run workflow**) so the new setting takes effect.

Optional settings in the same place (type **Text**):

| Name | Use |
|---|---|
| `MODEL` | Model for reading diagrams and answering questions. Default `claude-sonnet-5-5` |
| `MODEL_QUICK` | Model for quick tasks. Default `claude-haiku-5-5` |
| `ALLOWED_ORIGINS` | Other websites allowed to call the AI function, e.g. `https://intranet.example.com`. Only needed if you host a copy of the page there and want it to use this site's AI function. An iframe embed (below) doesn't need it |

**Important:** while the site is public, anyone who finds the address can use the AI features on your key. If you switch AI on, either keep the site private (next section) or keep a low spend limit on the key.

## Keep it private (recommended if AI is on)

Use Cloudflare Access, exactly as you did for the Bank Status site (part E of that guide), with the project **sequence-diagram-explainer**:

1. **Workers & Pages → sequence-diagram-explainer → Settings → General → Enable access policy**.
2. **Manage** → under **Public hostname**, delete the `*` in **Subdomain** and save.
3. In **Policies**, allow only your email address (and colleagues' as needed). Remove any "Everyone" rule.
4. Back on the project, click **Enable access policy** again so preview addresses stay protected too.

## Use it from another web page

**Link to it.** The tabs have their own addresses:

- `https://sequence-diagram-explainer.pages.dev/#steps`: the walkthrough
- `…/#spec-check`: the spec check report
- `…/#build-list`: the build list

**Embed it** in a page you control (intranet, Confluence HTML macro, your own site):

```html
<iframe src="https://sequence-diagram-explainer.pages.dev/#steps"
        title="Sequence Diagram Explainer"
        style="width:100%;height:1100px;border:0"
        loading="lazy"></iframe>
```

- A public site embeds anywhere.
- A site behind Cloudflare Access usually **won't** work inside an iframe on another domain: browsers block the login cookie there. Either link to it instead, or put the embedding page on the same domain (see "Your own domain").
- Buttons that copy to the clipboard may be blocked inside an iframe. The Jira CSV download still works.

## Your own domain

**Workers & Pages → sequence-diagram-explainer → Custom domains → Set up a custom domain**, e.g. `diagrams.example.com`. If Access is on, add a second Access application for that domain with the same email rule.

## Updating the page

The claude.ai artifact and this site are separate copies. When the tool changes on claude.ai, ask Claude for a new `site/index.html` and replace it in the repository (**Add file → Upload files**). Committing publishes it.

## Notes

- The page loads fonts from Google Fonts. Everything else is in the one HTML file, including the list of 216 Nebras v2.1 endpoints used by the spec check (from `Nebras-Open-Finance/api-specs` at commit 431c7fb, 17 Nov 2026).
- With AI on, uploaded diagram images go to the Anthropic API through the function and are not stored by the site.
- Ticked items in the build list and diagrams you add are saved in each visitor's own browser only.
- Unofficial tool, not affiliated with Nebras or CBUAE.
