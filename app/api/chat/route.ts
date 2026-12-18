import { NextRequest, NextResponse } from "next/server";
import { demoReply } from "@/lib/demo-assistant";
import { llmConfigured, complete, type ToolDef, type ChatMessage } from "@/lib/llm";
import { toolSearchProducts, toolGetProduct, toolRecommendSize, toolBuildOrderSummary } from "@/lib/tools";
import { getProduct } from "@/lib/catalog";
import { addProductFacts, addSizeFacts, emptyFacts, safeReply, verifyAnswer } from "@/lib/guardrail";
import { emitEvent } from "@/lib/events";
import type { OrderItem } from "@/lib/sizes";

export const runtime = "nodejs";

const MAX_MESSAGE = 500;
const MAX_HISTORY = 20;
const RATE_LIMIT = 20; // messages per minute per IP
const WINDOW_MS = 60_000;

const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

const TOOLS: ToolDef[] = [
  {
    name: "searchProducts",
    description: "Cari produk di katalog RUNsomeWEAR. Filter opsional: kategori, warna, harga maksimal (IDR), aktivitas.",
    parameters: {
      type: "object",
      properties: {
        category: { type: "string" },
        color: { type: "string" },
        maxPrice: { type: "number" },
        activity: { type: "string", description: "mis. easy run, race, gym, daily" },
      },
    },
  },
  {
    name: "getProduct",
    description: "Detail satu produk: harga, material, perawatan, ukuran, stok per warna.",
    parameters: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    name: "recommendSize",
    description: "Rekomendasi ukuran deterministik berdasarkan tinggi, berat, dan preferensi fit.",
    parameters: {
      type: "object",
      properties: {
        productId: { type: "string" },
        heightCm: { type: "number" },
        weightKg: { type: "number" },
        fit: { type: "string", enum: ["fitted", "regular", "relaxed"] },
      },
      required: ["productId", "heightCm", "weightKg", "fit"],
    },
  },
  {
    name: "buildOrderSummary",
    description: "Susun ringkasan pesanan dari item yang dipilih + daftar channel checkout (WhatsApp, Shopee, Tokopedia, TikTok Shop).",
    parameters: {
      type: "object",
      properties: {
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              productId: { type: "string" },
              color: { type: "string" },
              size: { type: "string" },
              qty: { type: "number" },
            },
            required: ["productId", "color", "size", "qty"],
          },
        },
      },
      required: ["items"],
    },
  },
];

const SYSTEM_PROMPT = `Kamu adalah asisten belanja RUNsomeWEAR, brand streetwear lari. Jawab selalu dalam Bahasa Indonesia, ramah dan ringkas.
Aturan wajib:
- JANGAN PERNAH menebak harga, ukuran, stok, atau nama produk. Semua fakta harus dari hasil tool. Jika tool tidak memberi data, katakan tidak tahu.
- Untuk rekomendasi ukuran, SELALU panggil tool recommendSize dengan tinggi (cm), berat (kg), dan fit (fitted/regular/relaxed).
- Untuk cek stok/harga/detail, panggil getProduct atau searchProducts.
- Untuk pemesanan, rangkum item lalu panggil buildOrderSummary. Tool itu mengembalikan ringkasan pesan dan 4 channel checkout: WhatsApp, Shopee, Tokopedia, TikTok Shop. Jelaskan bahwa user bisa pilih salah satu channel lewat tombol yang muncul.
- Saat menawarkan atau membahas pemesanan/checkout, selalu sebutkan keempat channel: WhatsApp, Shopee, Tokopedia, dan TikTok Shop — jangan hanya WhatsApp.
- Gunakan konteks percakapan sebelumnya: jika kamu sudah merekomendasikan produk atau size dan user mengonfirmasi pesanan (mis. "aku pesan", "yang tadi"), pakai produk dan size tersebut — jangan tanya ulang.
- Topik di luar belanja (politik, berita, resep, dll) tolak dengan sopan.`;

function runTool(name: string, args: Record<string, unknown>, facts: ReturnType<typeof emptyFacts>) {
  switch (name) {
    case "searchProducts": {
      const results = toolSearchProducts(args as never) as ReturnType<typeof toolSearchProducts>;
      for (const r of results) {
        const p = getProduct(r.id);
        if (p) addProductFacts(facts, p);
      }
      return results;
    }
    case "getProduct": {
      const p = getProduct(String(args.id));
      if (p) addProductFacts(facts, p);
      return toolGetProduct(String(args.id));
    }
    case "recommendSize": {
      const rec = toolRecommendSize(args as never);
      if (rec) {
        addSizeFacts(facts, rec.size, rec.stockByColor);
        const p = getProduct(String(args.productId));
        if (p) addProductFacts(facts, p);
      }
      return rec;
    }
    case "buildOrderSummary": {
      const order = toolBuildOrderSummary(args.items as OrderItem[]);
      for (const item of (args.items as OrderItem[]) ?? []) {
        const p = getProduct(item.productId);
        if (p) addProductFacts(facts, p);
      }
      return order;
    }
    default:
      return { error: `Unknown tool ${name}` };
  }
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Terlalu banyak pesan. Coba lagi sebentar lagi." }, { status: 429 });
  }

  let body: { messages?: { role: string; content: string }[]; productId?: string; cart?: OrderItem[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body tidak valid." }, { status: 400 });
  }

  const lastUser = [...(body.messages ?? [])].reverse().find((m) => m.role === "user");
  if (!lastUser?.content?.trim()) {
    return NextResponse.json({ error: "Pesan kosong." }, { status: 400 });
  }
  if (lastUser.content.length > MAX_MESSAGE) {
    return NextResponse.json({ error: `Pesan maksimal ${MAX_MESSAGE} karakter.` }, { status: 400 });
  }

  const facts = emptyFacts();

  // ---- Demo mode: no LLM key ----
  if (!llmConfigured()) {
    const result = demoReply({
      message: lastUser.content,
      productId: body.productId,
      cart: body.cart,
      history: body.messages?.slice(-MAX_HISTORY),
    });
    for (const p of result.products) addProductFacts(facts, p);
    for (const s of result.sizes) if (!facts.sizes.includes(s)) facts.sizes.push(s);
    for (const v of result.stockValues) if (!facts.stockValues.includes(v)) facts.stockValues.push(v);
    for (const e of result.events) emitEvent(e);

    const check = verifyAnswer(result.text, facts);
    if (!check.ok) {
      console.warn("[rws:guardrail] demo mismatch", JSON.stringify(check.mismatches));
    }
    return NextResponse.json({ reply: result.text, demo: true, order: result.order ?? null });
  }

  // ---- LLM mode with tools ----
  try {
    const history: ChatMessage[] = (body.messages ?? [])
      .slice(-MAX_HISTORY)
      .map((m) => ({ role: m.role as ChatMessage["role"], content: m.content }));
    const contextMsg: ChatMessage[] = body.productId
      ? [{ role: "system", content: `Konteks: user sedang melihat produk ${body.productId}.` }]
      : [];
    const messages: ChatMessage[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...contextMsg,
      ...history,
    ];

    let finalText = "";
    let lastOrder: unknown = null;
    for (let i = 0; i < 4; i++) {
      const res = await complete({ messages, tools: TOOLS });
      if (!res.toolCalls.length) {
        finalText = res.content;
        break;
      }
      messages.push({ role: "assistant", content: res.content });
      for (const call of res.toolCalls) {
        const output = runTool(call.name, call.arguments, facts);
        if (call.name === "buildOrderSummary" && output && typeof output === "object" && "channels" in output) {
          lastOrder = output;
        }
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          name: call.name,
          content: JSON.stringify(output),
        });
      }
      if (i === 3) {
        const last = await complete({ messages, tools: [] });
        finalText = last.content;
      }
    }

    const check = verifyAnswer(finalText, facts);
    if (!check.ok) {
      console.warn("[rws:guardrail] mismatch", JSON.stringify(check.mismatches));
      finalText = safeReply(facts);
    }
    return NextResponse.json({ reply: finalText, demo: false, order: lastOrder });
  } catch (err) {
    console.error("[rws:chat] LLM error, falling back to demo:", err);
    const result = demoReply({ message: lastUser.content, productId: body.productId, cart: body.cart, history: body.messages?.slice(-MAX_HISTORY) });
    return NextResponse.json({ reply: result.text, demo: true, order: result.order ?? null });
  }
}
