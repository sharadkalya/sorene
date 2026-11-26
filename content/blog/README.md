# Blog content

One Markdown file per published article. The file name (without `.md`) is the
URL slug, e.g. `how-to-organise-everyday-handbag.md` → `/blog/how-to-organise-everyday-handbag`.

The storefront reads these files directly, so no database seeding or migration
is needed: articles are versioned in the repo and available in every
environment.

## Frontmatter

```yaml
---
title: Your Bag Isn't Too Small. It Might Just Be Poorly Organised.
seoTitle: How to Organise Your Everyday Handbag Without Carrying Less
metaDescription: Learn how to organise your everyday handbag…
excerpt: Ever found yourself searching through your bag…
tags:
  - how to organise a handbag
  - handbag organisation tips
authorName: SORvÈNE
publishedAt: 2026-11-11T00:00:00.000Z
coverImageUrl: ""
canonicalUrl: ""
---
```

| Field | Required | Purpose |
| --- | --- | --- |
| `title` | yes | On-page H1 |
| `seoTitle` | no | Search-result `<title>`; falls back to `title` |
| `metaDescription` | no | `<meta name="description">` + social description |
| `excerpt` | no | Short summary shown on the blog index |
| `tags` | no | YAML list of keyword tags |
| `authorName` | no | Visible author |
| `publishedAt` | yes | ISO date; used for sorting and structured data |
| `coverImageUrl` | no | Public image URL |
| `canonicalUrl` | no | Absolute URL override; defaults to `/blog/<slug>` |

The Markdown body below the `---` is rendered with `react-markdown` + GFM.
Do not add a top-level `# H1` to the body — the page renders `title` as the H1.
