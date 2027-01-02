# Veltory AI - Prompt Examples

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
  "answer": "<AI assistant answer generated from current inventory data>",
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
(`source: "rules"`), so the feature works offline.

## Suggested prompts

| Prompt | What the assistant returns |
|---|---|
| **What should I reorder this week?** | Products at or below their reorder level, with current stock, reorder level and a suggested order quantity. |
| **Which products expire soon?** | Batches expiring within the next 30 days, with units left, days remaining and a suggested discount. |
| **What are my top sellers?** | Best-selling products ranked by revenue or units over the last 30 days. |
| **How much capital is stuck in dead stock?** | Total value tied up in products with no recent sales, plus the affected products. |

## How prompts are handled

- The backend builds a company snapshot from the current database state.
- The assistant answers using live inventory and sales data, not hardcoded
  values.
- Answers follow the user's question, and off-topic messages receive a polite
  fallback response.

## Voice input

The Assistant page also supports voice input through the browser Web Speech
API (`window.SpeechRecognition` / `webkitSpeechRecognition`) when available.
Spoken questions are sent to the same `/api/ai/chat` endpoint.
