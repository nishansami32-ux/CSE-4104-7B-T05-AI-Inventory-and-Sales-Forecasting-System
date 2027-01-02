# Veltory AI — Prompt Examples

The Veltory Assistant accepts natural-language questions about stock, expiry,
margins, sales and dead stock. The same prompts are available as quick chips
on the Assistant page (`/assistant`).

## Endpoint

```http
POST /api/ai/chat
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "message": "What should I reorder this week?"
}
```

Example response shape:

```json
{
  "answer": "**3 product(s) need attention:** ...",
  "source": "rules",
  "suggestions": [
    "What should I reorder this week?",
    "Which products expire soon?",
    "What are my top sellers?",
    "How much capital is stuck in dead stock?"
  ]
}
```

When `OPENAI_API_KEY` is configured, the assistant can use the configured
OpenAI model. Without a key, it uses the deterministic rule-based fallback
(`source: "rules"`), so the demo works offline.

## Suggested prompts

| Prompt | What the assistant returns |
|---|---|
| **What should I reorder this week?** | Products at or below their reorder level, with current stock, reorder level and a suggested order quantity. |
| **Which products expire soon?** | Batches expiring within the next 30 days, with units left, days remaining and a suggested discount. |
| **What are my top sellers?** | Best-selling products ranked by revenue or units over the last 30 days. |
| **How much capital is stuck in dead stock?** | Total value tied up in products with no recent sales, plus the affected products. |

## Example flow (demo data)

1. User: `What should I reorder this week?`
   - Assistant lists the low-stock products, e.g. Bluetooth Earbuds (0 left,
     reorder at 4 -> order 8 pcs), Sparkling Water 500ml (order 48 pcs) and
     Greek Yogurt 400g (order 24 pcs).
2. User: `Which products expire soon?`
   - Assistant flags batches expiring within 30 days and suggests a discount,
     e.g. Oat Energy Bar — 23 units, 25 days left -> suggest 8% off.
3. User: `What are my top sellers?`
   - Assistant summarises the top products by revenue for the last 30 days.
4. User: `How much capital is stuck in dead stock?`
   - Assistant reports the dead-stock value and the products responsible.

## Voice input

The Assistant page also supports voice input through the browser Web Speech
API (`window.SpeechRecognition` / `webkitSpeechRecognition`) when available.
Spoken questions are sent to the same `/api/ai/chat` endpoint.
