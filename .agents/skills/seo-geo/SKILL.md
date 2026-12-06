---
name: seo-geo
description: >-
  Search Engine Optimization (SEO) and Generative Engine Optimization (GEO)
  fundamentals: E-E-A-T, Core Web Vitals, technical & schema markup, AI
  crawler access, and AI citation readiness.
---

# SEO & GEO Fundamentals

> Principles for visibility across both traditional search engines (Google) and AI answer engines (ChatGPT, Claude, Perplexity, Gemini).

---

## 🔴 MANDATORY: Context Loading

Before applying this skill, load project context:

1. Read `docs/ARCHITECTURE.md` and `.awf/manifest.json` — understand current system and toolchain
2. Check existing pages, layouts, metadata, and JSON-LD schema components
3. Read `.planning/STATE.md` — understand current project phase
4. Recall past lessons from `second-brain` (or `python .agents/skills/auto-memory/scripts/local_brain.py recall "seo geo"`)

> **RULE:** Never apply skill knowledge without checking what the project already does.
> **RULE:** Consistency with existing code > theoretical perfection.

---

## 1. SEO vs GEO Overview

| Aspect   | SEO (Search Engines)  | GEO (Generative AI Engines)           |
| -------- | --------------------- | ------------------------------------- |
| Goal     | #1 organic ranking    | Cited source in AI answers            |
| Platform | Google / Bing         | Perplexity, ChatGPT, Claude, Gemini   |
| Metrics  | Rankings, organic CTR | Citation rate, AI referrals           |
| Focus    | Keywords, CWV, links  | Entities, structured facts, authority |

---

## 2. E-E-A-T & Core Web Vitals

### E-E-A-T Framework

| Principle             | Signals                                    |
| --------------------- | ------------------------------------------ |
| **Experience**        | First-hand knowledge, real examples        |
| **Expertise**         | Author credentials, depth of knowledge     |
| **Authoritativeness** | Backlinks, industry mentions, entity links |
| **Trustworthiness**   | HTTPS, transparency, cited/accurate data   |

### Core Web Vitals Targets

| Metric  | Target  | Measures            |
| ------- | ------- | ------------------- |
| **LCP** | < 2.5s  | Loading performance |
| **INP** | < 200ms | Interactivity       |
| **CLS** | < 0.1   | Visual stability    |

---

## 3. Technical SEO & Schema Markup

### Technical Checklist

- [ ] Clean URLs, XML sitemap, `robots.txt`, canonical tags, HTTPS, mobile-friendly layout
- [ ] Title tag `50-60` chars (keyword front-loaded), meta description `150-160` chars
- [ ] Single `<h1>` per page, logical `<h2>`-`<h6>` hierarchy, descriptive image `alt` text
- [ ] Core Web Vitals within target thresholds (`LCP < 2.5s`, `INP < 200ms`, `CLS < 0.1`)

### JSON-LD Schema Types

| Type             | Use Case                                                      |
| ---------------- | ------------------------------------------------------------- |
| `Article`        | Blog posts, guides (include `datePublished` / `dateModified`) |
| `Organization`   | Company/brand entity                                          |
| `Person`         | Author profile & credentials                                  |
| `FAQPage`        | Q&A sections                                                  |
| `Product`        | Product details/offers                                        |
| `Review`         | Structured ratings                                            |
| `BreadcrumbList` | Site navigation                                               |

---

## 4. GEO — AI Citation Readiness

### RAG Retrieval & Citation Drivers

- **Retrieval weights:** Semantic relevance (~40%), keyword match (~20%), authority signals (~15%), source diversity (~15%), freshness (~10%).
- **Engine patterns:** Perplexity (numbered citations), ChatGPT (inline/footnotes), Claude (long-form contextual synthesis), Gemini (sources panel, strong SEO crossover).

### Content Elements That Earn Citations

- Question-based headings + concise TL;DR / direct definitions (`"X is defined as..."`)
- Original statistics, benchmarks, and named source attributions
- Expert quotes with name and title
- Structured comparison tables, numbered step-by-step guides, and 3–5 item FAQ blocks
- Visible author byline + credentials and `"Last updated"` / `dateModified` metadata

### Entity Building & AI Crawler Access

- Reinforce brand/author entity consistency across site schema (`Organization`, `Person`, `Brand`), Knowledge Panel, and authoritative external mentions.
- Configure `robots.txt` explicitly for AI crawlers (`GPTBot`, `Claude-Web`, `PerplexityBot`, `Googlebot`) according to policy (allow all for citations, or selective allow/disallow).

---

## 5. Automated Audit Scripts

```bash
# Traditional SEO page checks (titles, meta descriptions, OG tags, H1s, img alt)
python .agents/skills/seo-geo/scripts/seo_checker.py .

# Generative Engine Optimization readiness (JSON-LD, H1/H2, author, dates, FAQs, tables)
python .agents/skills/seo-geo/scripts/geo_checker.py .
```

---

## 6. Measurement & Anti-Patterns

- **Measure:** Search Console (indexing, rankings), Analytics + UTM tracking for AI referrals, PageSpeed Insights (CWV), and manual/brand citation monitoring (`"According to [Brand]"`).

| ❌ Don't                      | ✅ Do                                    |
| ----------------------------- | ---------------------------------------- |
| Publish raw unedited AI text  | Add original insights + expert review    |
| Keyword stuffing / thin pages | Comprehensive, clear, verifiable answers |
| Publish without dates/authors | Show author credentials & timestamps     |
| Vague unsupported claims      | Cite named sources and real data         |
