import OpenAI from 'openai';
import { config } from '../config.js';
import { getSnapshot, formatMoney, discountForDays } from './snapshot.js';

const client = config.openaiKey ? new OpenAI({ apiKey: config.openaiKey }) : null;

function catalogue(snapshot, currency) {
  return snapshot.products
    .slice(0, 45)
    .map((p) => `${p.name} (${p.sku}) | stock ${p.stock_qty}/${p.reorder_level} ${p.unit} | price ${formatMoney(p.price, currency)} | margin ${p.margin_pct ?? '—'}%${p.nearest_expiry ? ` | expires ${String(p.nearest_expiry).slice(0, 10)}` : ''}`)
    .join('\n');
}

export function buildContext(snapshot, currency = 'BDT') {
  const t = snapshot.totals;
  return `BUSINESS SNAPSHOT (last 30 days unless noted)
- Products: ${t.product_count} active · stock at cost ${formatMoney(t.stock_value, currency)} · retail ${formatMoney(t.retail_value, currency)}
- Revenue: ${formatMoney(t.revenue_30d, currency)} · profit ${formatMoney(t.profit_30d, currency)} · orders ${t.orders_30d} · units ${t.units_30d}
- Low stock items: ${t.low_stock_count} · expiring batches (30d): ${t.expiring_count} · dead stock capital: ${formatMoney(t.dead_stock_value, currency)}

LOW STOCK:
${snapshot.lowStock.map((p) => `- ${p.name}: ${p.stock_qty} left (reorder at ${p.reorder_level}); suggested order ${p.suggested_qty}`).join('\n') || '- none'}

EXPIRING SOON:
${snapshot.expiring.map((b) => `- ${b.name}: ${b.quantity} units, expires ${String(b.expiry_date).slice(0, 10)} (${b.days_left}d)`).join('\n') || '- none'}

TOP SELLERS:
${snapshot.topProducts.map((p) => `- ${p.name}: ${p.units} units, ${formatMoney(p.revenue, currency)} revenue`).join('\n') || '- no sales yet'}

DEAD STOCK (no sale in 60 days):
${snapshot.deadStock.map((p) => `- ${p.name}: ${p.stock_qty} units, ${formatMoney(p.capital, currency)} tied up`).join('\n') || '- none'}

CATALOGUE:
${catalogue(snapshot, currency)}`;
}

const SYSTEM_PROMPT = `You are Veltory AI, an inventory and retail operations copilot for a small business owner.
Rules:
- Use ONLY the business snapshot provided. Never invent products or numbers.
- Be concise and practical: short paragraphs, bullet points, bold key numbers.
- If the user writes in Bangla, answer in Bangla. Otherwise answer in the user's language.
- When recommending purchases, give quantities and a reason (sales velocity, reorder level, expiry risk).
- Currency is the company currency shown in the snapshot.
- End with one concrete next action when relevant.`;

function findMentionedProduct(message, products) {
  const text = message.toLowerCase();
  return products.find((p) => text.includes(p.name.toLowerCase()) || text.includes(p.sku.toLowerCase()));
}

function fallbackAnswer(message, snapshot, currency) {
  const text = message.toLowerCase();
  const t = snapshot.totals;
  const money = (n) => formatMoney(n, currency);
  const product = findMentionedProduct(message, snapshot.products);

  if (product) {
    const margin = product.margin_pct ?? 0;
    return [
      `**${product.name}** (${product.sku})`,
      `- Stock: **${product.stock_qty} ${product.unit}** · reorder level ${product.reorder_level}`,
      `- Price: ${money(product.price)} · cost ${money(product.cost_price)} · margin **${margin}%**`,
      `- Category: ${product.category}${product.nearest_expiry ? ` · nearest expiry **${String(product.nearest_expiry).slice(0, 10)}**` : ''}`,
      product.stock_qty <= product.reorder_level
        ? `- ⚠️ At or below reorder level. Order roughly **${Math.max(product.reorder_level * 2 - product.stock_qty, 5)} ${product.unit}** to cover the next cycle.`
        : '- Stock level looks healthy right now.',
    ].join('\n');
  }

  if (/low|restock|reorder|out of stock|stock out|শেষ|স্টক|রিস্টক/.test(text)) {
    if (!snapshot.lowStock.length) return 'Good news — no product is at or below its reorder level right now.';
    return [
      `**${snapshot.lowStock.length} product(s) need attention:**`,
      ...snapshot.lowStock.slice(0, 8).map((p) => `- **${p.name}** — ${p.stock_qty} left (reorder at ${p.reorder_level}) → order **${p.suggested_qty} ${p.unit}**`),
      '',
      'Start with the items at the top: they are furthest below their reorder level.',
    ].join('\n');
  }

  if (/expir|expire|মেয়াদ|তারিখ/.test(text)) {
    if (!snapshot.expiring.length) return 'No batch expires within the next 30 days. Shelf life is under control.';
    return [
      `**${snapshot.expiring.length} batch(es) expire within 30 days:**`,
      ...snapshot.expiring.slice(0, 8).map((b) => `- **${b.name}** — ${b.quantity} units · ${String(b.expiry_date).slice(0, 10)} (${b.days_left} days) → suggest **${discountForDays(b.days_left)}% off**`),
      '',
      'Bundle the shortest-dated items with a best seller to clear them faster.',
    ].join('\n');
  }

  if (/best|top|sell|popular|বিক্রি|সেরা/.test(text)) {
    if (!snapshot.topProducts.length) return 'There are no recorded sales yet. Ring up a sale in POS to unlock insights.';
    return [
      '**Top sellers (30 days):**',
      ...snapshot.topProducts.slice(0, 6).map((p, i) => `${i + 1}. **${p.name}** — ${p.units} units · ${money(p.revenue)} revenue`),
    ].join('\n');
  }

  if (/profit|margin|লাভ|মার্জিন/.test(text)) {
    const best = [...snapshot.products].filter((p) => p.margin_pct != null).sort((a, b) => b.margin_pct - a.margin_pct).slice(0, 5);
    return [
      `Profit in the last 30 days: **${money(t.profit_30d)}** on ${money(t.revenue_30d)} revenue.`,
      '',
      '**Highest-margin products:**',
      ...best.map((p) => `- ${p.name} — **${p.margin_pct}%** margin (${money(p.price)} price)`),
    ].join('\n');
  }

  if (/dead|slow|clearance|মরা/.test(text)) {
    if (!snapshot.deadStock.length) return 'No dead stock detected — every product with stock has sold in the last 60 days.';
    return [
      `**${money(t.dead_stock_value)} is tied up in dead stock:**`,
      ...snapshot.deadStock.slice(0, 6).map((p) => `- ${p.name} — ${p.stock_qty} units · ${money(p.capital)} capital`),
      '',
      'Try a clearance bundle or a 15–25% markdown before it ages further.',
    ].join('\n');
  }

  if (/value|worth|total|stock|মূল্য|স্টক/.test(text)) {
    return [
      `**Inventory value:** ${money(t.stock_value)} at cost · ${money(t.retail_value)} at retail.`,
      `- ${t.product_count} active products, ${t.units_30d} units sold in 30 days`,
      `- ${t.low_stock_count} low-stock items · ${t.expiring_count} expiring batches · ${money(t.dead_stock_value)} dead stock`,
      '',
      'Ask me “what should I reorder?” or “what expires soon?” for the action list.',
    ].join('\n');
  }

  return [
    `Here is the current picture for your store:`,
    `- Revenue (30d): **${money(t.revenue_30d)}** across ${t.orders_30d} orders`,
    `- Profit: **${money(t.profit_30d)}** · stock value: ${money(t.stock_value)}`,
    `- ${t.low_stock_count} low-stock items · ${t.expiring_count} expiring batches · ${money(t.dead_stock_value)} dead stock`,
    '',
    'Try: “What should I reorder?”, “Which products expire soon?”, “What are my top sellers?”, or ask about any product by name.',
  ].join('\n');
}

export async function answerQuestion({ companyId, message, currency = 'BDT' }) {
  const snapshot = await getSnapshot(companyId);

  if (client) {
    try {
      const completion = await client.chat.completions.create({
        model: config.openaiModel,
        temperature: 0.3,
        max_tokens: 650,
        messages: [
          { role: 'system', content: `${SYSTEM_PROMPT}\n\n${buildContext(snapshot, currency)}` },
          { role: 'user', content: message },
        ],
      });
      const answer = completion.choices[0]?.message?.content?.trim();
      if (answer) return { answer, source: 'openai', snapshot };
    } catch (err) {
      console.warn('[ai] OpenAI unavailable, using rules:', err.message);
    }
  }

  return { answer: fallbackAnswer(message, snapshot, currency), source: 'rules', snapshot };
}

export async function generateWeeklyNarrative({ company, snapshot, thisWeek, lastWeek, currency }) {
  const change = lastWeek.revenue > 0
    ? Math.round(((thisWeek.revenue - lastWeek.revenue) / lastWeek.revenue) * 1000) / 10
    : null;
  const direction = change === null ? 'no prior-week baseline' : `${change >= 0 ? 'up' : 'down'} ${Math.abs(change)}% vs last week`;

  const fallback = [
    `This week ${company.name} recorded ${thisWeek.orders} orders worth ${formatMoney(thisWeek.revenue, currency)} (${direction}).`,
    `Gross profit was ${formatMoney(thisWeek.profit, currency)}, with ${thisWeek.units} units sold.`,
    `${snapshot.lowStock.length} products are at or below reorder level and ${snapshot.expiring.length} batches expire within 30 days.`,
    snapshot.lowStock.length
      ? `Priority restock: ${snapshot.lowStock.slice(0, 3).map((p) => `${p.name} (+${p.suggested_qty})`).join(', ')}.`
      : 'No urgent restock is needed.',
    snapshot.deadStock.length
      ? `${formatMoney(snapshot.totals.dead_stock_value, currency)} is tied up in slow-moving stock — consider a clearance bundle.`
      : 'Dead stock is under control.',
  ].join(' ');

  if (!client) return fallback;

  try {
    const completion = await client.chat.completions.create({
      model: config.openaiModel,
      temperature: 0.4,
      max_tokens: 320,
      messages: [
        { role: 'system', content: 'You write a concise weekly inventory report for a small-shop owner. 4-6 sentences, plain English, no headings, no markdown, focus on revenue, profit, restock priorities, expiry and dead stock. Use only the numbers given.' },
        {
          role: 'user',
          content: `${buildContext(snapshot, currency)}\n\nThis week: revenue ${formatMoney(thisWeek.revenue, currency)}, profit ${formatMoney(thisWeek.profit, currency)}, orders ${thisWeek.orders}, units ${thisWeek.units}. Last week revenue ${formatMoney(lastWeek.revenue, currency)}. Write the report.`,
        },
      ],
    });
    return completion.choices[0]?.message?.content?.trim() || fallback;
  } catch {
    return fallback;
  }
}
