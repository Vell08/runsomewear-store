# RUNsomeWEAR Store

Portfolio demo storefront for RUNsomeWEAR, a fictional running/streetwear
UMKM brand. Phase 1: storefront + catalog + buyer-side AI shopping assistant +
multi-channel checkout (WhatsApp, Shopee, Tokopedia, TikTok Shop). Phase 2
(seller dashboard) is planned — see `lib/events.ts`.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS v4 · deployed on Vercel.

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run lint
npx tsx tests/chat-flow.test.ts    # conversation-context flows
npx tsx tests/catalog-drift.test.ts # catalog vs approved source fixture
npx tsx tests/guardrail.test.ts    # guardrail + catalog assertions
npx tsx tests/checkout.test.ts     # checkout channel payloads
```

## Environment

Copy `.env.example` to `.env.local`. All variables are optional — without
`LLM_API_KEY` the assistant runs in deterministic demo mode.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_WA_NUMBER` | WhatsApp number for orders (digits only) |
| `NEXT_PUBLIC_SITE_URL` | Public URL for Open Graph/sitemap metadata |
| `NEXT_PUBLIC_SHOPEE_URL` / `NEXT_PUBLIC_TOKOPEDIA_URL` / `NEXT_PUBLIC_TIKTOKSHOP_URL` | Marketplace checkout links; empty = `/toko-demo` placeholder |
| `LLM_PROVIDER` | `openai` (OpenAI-compatible API) |
| `LLM_API_KEY` | Server-only LLM key — never exposed to the browser |
| `LLM_BASE_URL` / `LLM_MODEL` | e.g. OpenRouter/Groq endpoint + model |

## Architecture

- `data/catalog.json` — single source of truth for all product facts
  (prices, sizes, per-color stock, material, care, size guide).
- `lib/catalog.ts` — the only module pages/tools read catalog data through;
  swap this for a headless CMS later without touching pages.
- `lib/sizes.ts` — deterministic size recommendation (`recommendSize`,
  follows `size_guide.fit_rule`) and `buildOrderSummary` (order text +
  checkout channels: WhatsApp, Shopee, Tokopedia, TikTok Shop).
- `lib/tools.ts` — tool implementations shared by demo mode and the LLM.
- `lib/llm.ts` — provider adapter (OpenAI-compatible chat completions).
- `lib/demo-assistant.ts` — rule-based Indonesian replies used when no
  `LLM_API_KEY` is set; uses the same tools as the LLM path.
- `lib/guardrail.ts` — post-reply check: every price, size, stock number and
  product name must match this turn's tool data, else a safe template is used.
- `lib/events.ts` — structured event hook (`out_of_stock_request`,
  `product_feedback`); console-only until Phase 2.
- `app/api/chat/route.ts` — chat endpoint: message-length + per-IP rate
  limits, tool-calling loop, guardrail enforcement.

## Deploy

Push to GitHub and import the repo in Vercel — no build config needed.
