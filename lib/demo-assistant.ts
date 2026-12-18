import { getColor, getProduct, getProducts, searchProducts, stockFor } from "./catalog";
import type { Product } from "./catalog";
import { recommendSize } from "./sizes";
import { formatIDR } from "./format";
import { buildOrderSummary } from "./sizes";
import type { OrderItem, CheckoutChannel } from "./sizes";
import type { StoreEventPayload } from "./events";

export type DemoResult = {
  text: string;
  products: Product[];
  sizes: string[];
  stockValues: number[];
  events: StoreEventPayload[];
  order?: { message: string; channels: CheckoutChannel[] };
};

const PRODUCT_KEYWORDS: [RegExp, string][] = [
  [/payload|kaos lari|running tee/i, "payload-tee"],
  [/decrypt|shorts|celana pendek|hot pant/i, "decrypt-shorts"],
  [/firewall|jacket|windbreaker|jaket/i, "firewall-jacket"],
  [/rootkit|hoodie|hoodie lari/i, "rootkit-hoodie"],
  [/patch|cap|topi/i, "patch-cap"],
  [/ping|socks|kaus kaki/i, "ping-socks"],
  [/cache|bag|tas sepatu|duffel/i, "cache-bag"],
];

const COLOR_KEYWORDS: [RegExp, string][] = [
  [/obsidian|hitam/i, "obsidian"],
  [/bone|putih/i, "bone"],
  [/olive|hijau/i, "olive"],
  [/taupe|abu/i, "taupe"],
];

const SIZE_RE = /\b(XXL|XL|L|M|S|One size|\d{2}-\d{2})\b/i;
const HEIGHT_RE = /(?:tinggi|height)[^\d]{0,12}(\d{3})/i;
const WEIGHT_RE = /(?:berat|weight)[^\d]{0,12}(\d{2,3})/i;

function findProductId(message: string, contextId?: string): string | undefined {
  for (const [re, id] of PRODUCT_KEYWORDS) if (re.test(message)) return id;
  return contextId;
}

function findColor(message: string): string | undefined {
  for (const [re, name] of COLOR_KEYWORDS) if (re.test(message)) return name;
  return undefined;
}

function findSize(message: string): string | undefined {
  const m = message.match(SIZE_RE);
  if (!m) return undefined;
  const raw = m[1];
  if (/^\d{2}-\d{2}$/i.test(raw)) return raw;
  return raw.toUpperCase() === "ONE SIZE" ? "One size" : raw.toUpperCase();
}

function findHeight(message: string): number | undefined {
  const m = message.match(HEIGHT_RE) ?? message.match(/(\d{3})\s*cm\b/i);
  return m ? Number(m[1]) : undefined;
}

function findWeight(message: string): number | undefined {
  const m = message.match(WEIGHT_RE) ?? message.match(/(\d{2,3})\s*kg\b/i);
  return m ? Number(m[1]) : undefined;
}

function findFit(message: string): "fitted" | "regular" | "relaxed" {
  if (/longgar|kendor|relaxed|loose|oversize/i.test(message)) return "relaxed";
  if (/pas|ketat|fitted|slim|ketat/i.test(message)) return "fitted";
  return "regular";
}

function productLine(p: Product, colorName?: string): string {
  const price = formatIDR(p.price_idr);
  const color = colorName ? getColor(p, colorName) : p.colors[0];
  return `${p.name} (${color?.name ?? "-"}) — ${price}`;
}

function collectFacts(products: Product[], sizes: string[] = [], stockValues: number[] = []) {
  const facts = { products, sizes, stockValues };
  for (const p of products) {
    for (const s of p.sizes) if (!facts.sizes.includes(s)) facts.sizes.push(s);
    for (const c of p.colors)
      for (const v of Object.values(c.stock)) if (!facts.stockValues.includes(v)) facts.stockValues.push(v);
  }
  return facts;
}

function alternativesFor(product: Product): Product[] {
  const sameCat = getProducts().filter((p) => p.category === product.category && p.id !== product.id);
  const pool = sameCat.length ? sameCat : getProducts().filter((p) => p.id !== product.id);
  const scored = [...pool].sort((a, b) => {
    const sa = a.colors.some((c) => Object.values(c.stock).some((v) => v > 0)) ? 0 : 1;
    const sb = b.colors.some((c) => Object.values(c.stock).some((v) => v > 0)) ? 0 : 1;
    return sa - sb;
  });
  return scored.slice(0, 2);
}

function inStockVariants(product: Product, color: string): string {
  const notes: string[] = [];
  const colorObj = getColor(product, color);
  if (colorObj) {
    const sizes = product.sizes.filter((s) => (colorObj.stock[s] ?? 0) > 0);
    if (sizes.length)
      notes.push(`warna ${color} masih ada di size ${sizes.join(", ")}`);
  }
  for (const c of product.colors) {
    if (c.name === color) continue;
    const sizes = product.sizes.filter((s) => (c.stock[s] ?? 0) > 0);
    if (sizes.length) notes.push(`warna ${c.name}: ${sizes.join(", ")}`);
  }
  return notes.join("; ");
}

const OFF_TOPIC =
  /politik|pemilu|capres|bola|skor pertandingan|berita hari ini|cuaca besok|resep masakan|film terbaru/i;

type ChatMsg = { role: string; content: string };

type ConvState = {
  productId?: string;
  size?: string;
  color?: string;
};

const SIZE_TOKEN_RE = /\b(XXL|XL|L|M|S|One size|\d{2}-\d{2})\b/i;
const REC_SIZE_RE = /size\s+(?:dasar\s*)?(XXL|XL|L|M|S|One size|\d{2}-\d{2})/gi;

function normalizeSizeToken(raw: string): string {
  if (/^\d{2}-\d{2}$/i.test(raw)) return raw;
  return raw.toUpperCase() === "ONE SIZE" ? "One size" : raw.toUpperCase();
}

/** Derive conversational state (last product/size/color) from prior turns. */
function conversationState(history: ChatMsg[] = []): ConvState {
  const state: ConvState = {};
  const msgs = [...history].reverse(); // newest -> oldest

  // Pass 1: user messages — explicit product, color, size mentions.
  for (const m of msgs) {
    if (m.role !== "user") continue;
    const text = m.content ?? "";
    if (!state.productId) {
      const pid = PRODUCT_KEYWORDS.find(([re]) => re.test(text))?.[1];
      if (pid) state.productId = pid;
    }
    if (!state.color) {
      const c = COLOR_KEYWORDS.find(([re]) => re.test(text))?.[1];
      if (c) state.color = c;
    }
    if (!state.size) {
      const bare = text.match(SIZE_TOKEN_RE);
      if (bare) state.size = normalizeSizeToken(bare[1]);
    }
  }

  // Pass 2: assistant messages — recommended product/size fallback.
  if (!state.productId || !state.size) {
    for (const m of msgs) {
      if (m.role !== "assistant") continue;
      const text = m.content ?? "";
      if (!state.productId) {
        const pid = PRODUCT_KEYWORDS.find(([re]) => re.test(text))?.[1];
        if (pid) state.productId = pid;
      }
      if (!state.size) {
        // take the LAST "size X" mention — reason text may cite an earlier base size
        const matches = [...text.matchAll(REC_SIZE_RE)];
        const rec = matches.at(-1);
        if (rec) state.size = normalizeSizeToken(rec[1]);
      }
    }
  }
  return state;
}

function stockProblemReply(
  items: OrderItem[],
  events: StoreEventPayload[],
): DemoResult {
  const products: Product[] = [];
  const notes: string[] = [];
  for (const i of items) {
    const p = getProduct(i.productId);
    if (!p) continue;
    products.push(p);
    const qty = stockFor(p, i.color, i.size);
    events.push({
      type: "out_of_stock_request",
      productId: p.id,
      color: i.color,
      size: i.size,
    });
    if (qty === 0) {
      const variants = inStockVariants(p, i.color);
      notes.push(
        `${p.name} warna ${i.color} size ${i.size} habis.${variants ? ` Yang masih ada: ${variants}.` : ""}`,
      );
    } else {
      notes.push(`${p.name} warna ${i.color} size ${i.size} sisa ${qty} pcs — mau kurangi jumlahnya?`);
    }
  }
  const facts = collectFacts(products);
  return {
    text: `Maaf, belum bisa dipesan: ${notes.join(" ")} Atau cek varian lain dulu ya.`,
    products,
    sizes: facts.sizes,
    stockValues: facts.stockValues,
    events,
  };
}

const ID_NUM: Record<string, number> = {
  satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
};

function findQty(message: string): number | undefined {
  const m =
    message.match(/(\d{1,2})\s*(?:pcs|buah|unit|item)/i) ??
    message.match(/(?:pesan|order|beli|ambil|jumlah|qty)\D{0,12}(\d{1,2})\b/i) ??
    message.match(/\b(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\b/i);
  if (!m) return undefined;
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : ID_NUM[m[1].toLowerCase()];
  return n && n >= 1 && n <= 10 ? n : undefined;
}

export function demoReply(input: {
  message: string;
  productId?: string;
  cart?: OrderItem[];
  history?: { role: string; content: string }[];
}): DemoResult {
  const msg = input.message.trim();
  const events: StoreEventPayload[] = [];

  const productId = findProductId(msg, input.productId);
  const product = productId ? getProduct(productId) : undefined;
  const color = findColor(msg);
  const size = findSize(msg);
  const height = findHeight(msg);
  const weight = findWeight(msg);
  const fit = findFit(msg);

  // --- Off-topic guard ---
  if (OFF_TOPIC.test(msg) && !product) {
    return {
      text: "Aku asisten belanja RUNsomeWEAR — aku hanya bisa bantu soal produk, ukuran, stok, dan pemesanan ya. Mau lihat koleksi lari atau streetwear kami?",
      products: [],
      sizes: [],
      stockValues: [],
      events,
    };
  }

  // --- Greeting ---
  if (/^(halo|hai|hi|hey|pagi|siang|sore|malam|selamat)[\s!.?]*$/i.test(msg)) {
    return {
      text: "Halo! Aku asisten belanja RUNsomeWEAR. Aku bisa bantu cari ukuran, rekomendasi produk, cek stok & harga, atau merangkai pesananmu. Mau mulai dari mana?",
      products: [],
      sizes: [],
      stockValues: [],
      events,
    };
  }

  // --- Size recommendation ---
  const asksSize = /ukuran apa|size berapa|size apa|ukuran aku|takut salah size|takut kegedean|takut kekecilan/i.test(msg) ||
    (height !== undefined && weight !== undefined && product);
  if (asksSize && product) {
    if (height === undefined || weight === undefined) {
      const missing = height === undefined ? "tinggi badan (cm)" : "berat badan (kg)";
      return {
        text: `Boleh, biar aku bisa hitung size yang pas untuk ${product.name}, aku butuh ${missing}-mu dulu ya.`,
        products: [product],
        sizes: product.sizes,
        stockValues: [],
        events,
      };
    }
    const rec = recommendSize({ productId: product.id, heightCm: height, weightKg: weight, fit });
    if (!rec) {
      return {
        text: "Maaf, produk itu belum ada di katalognya.",
        products: [],
        sizes: [],
        stockValues: [],
        events,
      };
    }
    const stockNote = product.colors
      .map((c) => `${c.name}: ${rec.stockByColor[c.name] ?? 0}`)
      .join(", ");
    const products = [product];
    const facts = collectFacts(products);
    facts.sizes.push(rec.size);
    facts.stockValues.push(...Object.values(rec.stockByColor));
    return {
      text: `${rec.reason}\n\nRekomendasi: ${product.name} size ${rec.size}. Stok per warna — ${stockNote}. Mau aku buatkan ringkasan pesanannya? Nanti bisa checkout lewat WhatsApp, Shopee, Tokopedia, atau TikTok Shop.`,
      products,
      sizes: facts.sizes,
      stockValues: facts.stockValues,
      events,
    };
  }
  if (asksSize && !product) {
    return {
      text: "Boleh! Sebutkan dulu produk yang kamu minati, plus tinggi (cm) dan berat (kg), serta preferensi fit: pas, regular, atau longgar.",
      products: [],
      sizes: [],
      stockValues: [],
      events,
    };
  }

  // --- Product stock / availability question ---
  const asksStock = /stok|tersedia|habis|masih ada|ready|available|sold out/i.test(msg);
  if (product && asksStock) {
    const checkColor = color ?? product.colors[0].name;
    const checkSize = size ?? product.sizes[0];
    const qty = stockFor(product, checkColor, checkSize);
    {
      const products = [product];
      const facts = collectFacts(products);
      if (qty === 0) {
        events.push({
          type: "out_of_stock_request",
          productId: product.id,
          color: checkColor,
          size: checkSize,
        });
        const variants = inStockVariants(product, checkColor);
        const alts = alternativesFor(product);
        const parts = [
          variants ? `Varian lain yang masih ada: ${variants}.` : "",
          alts.length
            ? `Alternatif produk: ${alts.map((a) => productLine(a)).join("; ")}.`
            : "",
        ].filter(Boolean);
        return {
          text: `${product.name} warna ${checkColor} size ${checkSize} sedang habis.${parts.length ? " " + parts.join(" ") : " Coba warna atau size lain — aku bisa cekkan."}`,
          products: [...products, ...alts],
          sizes: facts.sizes,
          stockValues: facts.stockValues,
          events,
        };
      }
      // summarize stock for requested color across sizes
      const colorObj = getColor(product, checkColor);
      const breakdown = product.sizes.map((s) => `${s}: ${colorObj?.stock[s] ?? 0}`).join(", ");
      return {
        text: `${product.name} warna ${checkColor} masih tersedia. Stok per size — ${breakdown}. Mau pesan?`,
        products,
        sizes: facts.sizes,
        stockValues: facts.stockValues,
        events,
      };
    }
  }

  // --- Product info question ---
  const asksInfo = /harga|material|bahan|perawatan|cara cuci|cuci|kualitas|detail|spec/i.test(msg);
  if (product && asksInfo) {
    const price = formatIDR(product.price_idr);
    const info: string[] = [];
    if (/harga|price|berapa/i.test(msg)) info.push(`Harga ${product.name}: ${price}`);
    if (/material|bahan|bahan apa|terbuat/i.test(msg)) info.push(`Material: ${product.material}`);
    if (/perawatan|cuci|care/i.test(msg)) info.push(`Perawatan: ${product.care}`);
    if (!info.length) info.push(`${product.name} — ${price}. Material: ${product.material}. Perawatan: ${product.care}`);
    const facts = collectFacts([product]);
    return {
      text: `${info.join("\n")}\nUkuran tersedia: ${product.sizes.join(", ")}.`,
      products: [product],
      sizes: facts.sizes,
      stockValues: facts.stockValues,
      events,
    };
  }

  // --- Product feedback ---
  const feedbackRe = /(jelek|jelek\?|buruk|tidak suka|gak suka|nggak suka|rusak|komplain|masalah|cacat|rusak|review|feedback|pengalaman)/i;
  if (product && feedbackRe.test(msg)) {
    events.push({ type: "product_feedback", productId: product.id, message: msg.slice(0, 300) });
    return {
      text: "Terima kasih atas masukannya! Aku catat untuk tim kami. Kalau ada yang bisa kubantu soal produk lain, tanya saja ya.",
      products: [product],
      sizes: [],
      stockValues: [],
      events,
    };
  }

  // --- Order / checkout ---
  const wantsOrder = /pesan|beli|order|checkout|mau ambil|reservasi|keranjang/i.test(msg);
  if (wantsOrder) {
    const state = conversationState(input.history ?? []);
    const qty = findQty(msg) ?? 1;

    // Resolve product: explicit mention > cart > conversation state.
    let orderProduct = product;
    if (!orderProduct && input.cart?.length) {
      // cart items are used as-is below
    } else if (!orderProduct && state.productId) {
      orderProduct = getProduct(state.productId);
    }

    if (input.cart?.length) {
      const order = buildOrderSummary(input.cart);
      if (!order) {
        return stockProblemReply(input.cart, events);
      }
      const products = input.cart.map((i) => getProduct(i.productId)).filter(Boolean) as Product[];
      const facts = collectFacts(products);
      return {
        text: `Oke, ini draft pesanannya:\n\n${order.message}\n\nPilih channel checkout di bawah ya: WhatsApp, Shopee, Tokopedia, atau TikTok Shop.`,
        products,
        sizes: facts.sizes,
        stockValues: facts.stockValues,
        events,
        order: { message: order.message, channels: order.channels },
      };
    }

    if (!orderProduct) {
      return {
        text: "Siap! Produk apa yang mau kamu pesan? Sebutkan nama produk, warna, dan ukuran (contoh: Payload Tee obsidian M).",
        products: [],
        sizes: [],
        stockValues: [],
        events,
      };
    }

    // Resolve color: explicit > conversation state > first available.
    let orderColor = color ?? state.color;
    if (orderColor && !getColor(orderProduct, orderColor)) {
      const avail = orderProduct.colors.map((c) => c.name).join(", ");
      return {
        text: `${orderProduct.name} tidak punya warna ${orderColor}. Warna yang tersedia: ${avail}. Mau yang mana?`,
        products: [orderProduct],
        sizes: orderProduct.sizes,
        stockValues: [],
        events,
      };
    }
    orderColor = orderColor ?? orderProduct.colors[0].name;

    // Resolve size: explicit > conversation state (e.g. recommended size) > ask.
    let orderSize = size ?? state.size;
    if (orderSize && !orderProduct.sizes.includes(orderSize)) orderSize = undefined;
    if (!orderSize) {
      return {
        text: `${orderProduct.name} mau di warna ${orderColor} — ukuran berapa? Kalau belum tahu, kasih tahu tinggi dan berat badanmu, nanti aku hitungkan.`,
        products: [orderProduct],
        sizes: orderProduct.sizes,
        stockValues: [],
        events,
      };
    }

    const items: OrderItem[] = [
      { productId: orderProduct.id, color: orderColor, size: orderSize, qty },
    ];
    const order = buildOrderSummary(items);
    if (!order) {
      return stockProblemReply(items, events);
    }
    const products = [orderProduct];
    const facts = collectFacts(products);
    return {
      text: `Oke, ini draft pesanannya:\n\n${order.message}\n\nPilih channel checkout di bawah ya: WhatsApp, Shopee, Tokopedia, atau TikTok Shop.`,
      products,
      sizes: facts.sizes,
      stockValues: facts.stockValues,
      events,
      order: { message: order.message, channels: order.channels },
    };
  }

  // --- Recommendation ---
  const activity = /race|kompetisi|lomba|maraton|trail/i.test(msg)
    ? "race"
    : /easy|jogging|pemanasan|refresh| santai|long run|lari pagi/i.test(msg)
      ? "easy"
      : /gym|fitness|angkat besi|olahraga|workout/i.test(msg)
        ? "gym"
        : /harian|daily|sehari|kuliah|kerja|jalan|nongkrong|kasual/i.test(msg)
          ? "harian"
          : undefined;

  const maxPriceMatch = msg.match(/(?:di bawah|maksimal|max|budget|di bawah)\s*Rp?\s?([\d.]+)/i);
  const maxPrice = maxPriceMatch ? Number(maxPriceMatch[1].replace(/\./g, "")) : undefined;
  const colorPref = color;

  if (activity || maxPrice !== undefined || (colorPref && !product)) {
    const results = searchProducts({
      activity,
      maxPrice,
      color: colorPref,
    }).slice(0, 4);
    if (!results.length) {
      return {
        text: "Maaf, tidak ada produk yang cocok dengan kriteria itu. Coba longgarkan budget atau aktivitasnya ya.",
        products: [],
        sizes: [],
        stockValues: [],
        events,
      };
    }
    const facts = collectFacts(results);
    const lines = results.map((p) => productLine(p));
    const why = activity ? ` untuk ${activity === "race" ? "race/kompetisi" : activity === "easy" ? "easy run" : activity === "gym" ? "gym" : "aktivitas harian"}` : "";
    return {
      text: `Ini rekomendasiku${why}:\n${lines.map((l) => `• ${l}`).join("\n")}\nMau detail salah satu, atau langsung pesan?`,
      products: results,
      sizes: facts.sizes,
      stockValues: facts.stockValues,
      events,
    };
  }

  // --- Generic product mention (no specific intent) ---
  if (product) {
    const facts = collectFacts([product]);
    return {
      text: `${productLine(product)}. Ukuran: ${product.sizes.join(", ")}. Material: ${product.material}. Mau tahu stok, ukuran yang pas, atau langsung pesan?`,
      products: [product],
      sizes: facts.sizes,
      stockValues: facts.stockValues,
      events,
    };
  }

  // --- Fallback ---
  return {
    text: "Aku asisten belanja RUNsomeWEAR. Kamu bisa tanya rekomendasi produk, cek stok & harga, minta rekomendasi ukuran (kasih tahu tinggi, berat, dan preferensi fit), atau minta aku rangkai pesananmu.",
    products: [],
    sizes: [],
    stockValues: [],
    events,
  };
}
