# AI Shopping Agent for Shopify

An AI-powered shopping assistant that lives on your Shopify storefront. Customers search, browse, and checkout through natural conversation — no more endless scrolling.


## Features

-  **Natural Language Search** — "Show me snowboards under $800"
-  **AI-Powered Recommendations** — Smart product matching with OpenAI
-  **One-Click Add to Cart** — Product cards with instant cart creation
-  **Auto Checkout** — Generates checkout URL in the conversation
-  **Beautiful Dark UI** — Modern dark theme with product grid layout
-  **Mobile Responsive** — Full-screen mode on mobile devices
-  **Keyboard Shortcuts** — `Enter` to search, `Esc` to close

## Screenshots

| Search | Product Grid | Checkout |
|--------|-------------|----------|
| Natural language input | Grid with images & prices | One-click checkout |

## Tech Stack

- **Frontend**: Shopify Theme Extension (Vanilla JS + CSS)
- **Backend**: Remix (Shopify App Framework)
- **AI**: OpenAI GPT-4o with function calling
- **API**: Shopify Admin GraphQL API
- **Database**: SQLite (Prisma ORM)
- **Auth**: Client Credentials Grant (single-merchant)

## Quick Start

### Prerequisites

- Node.js 18+
- A [Shopify Partner](https://partners.shopify.com/) account
- A Shopify development store
- An [OpenAI API key](https://platform.openai.com/)

### 1. Install

```bash
git clone https://github.com/YOUR_USERNAME/shopify-ai-agent.git
cd shopify-ai-agent
npm install
```

### 2. Create Shopify App

1. Go to [Shopify Dev Dashboard](https://dev.shopify.com)
2. Create a new app
3. Note the **Client ID** and **Client Secret**

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```env
SHOPIFY_API_KEY=your_client_id
SHOPIFY_API_SECRET=your_client_secret
SCOPES=read_products,write_products,read_customers
SHOPIFY_APP_URL=https://your-tunnel-url.trycloudflare.com
OPENAI_API_KEY=sk-your-openai-key
DATABASE_URL=file:./dev.db
NODE_ENV=development
```

Update `shopify.app.toml`:
```toml
client_id = "your_client_id"
application_url = "https://your-tunnel-url.trycloudflare.com"
dev_store_url = "your-store.myshopify.com"
```

### 4. Setup Database

```bash
npx prisma generate
npx prisma db push
```

### 5. Start Development

**Terminal 1** — Start Remix:
```bash
npx remix vite:dev --port 3000 --host 0.0.0.0
```

**Terminal 2** — Start Cloudflare Tunnel:
```bash
cloudflared tunnel --url http://localhost:3000
```

> ⚠️ Note the generated tunnel URL and update `.env` and `shopify.app.toml`

### 6. Deploy to Shopify

```bash
SHOPIFY_CLI_NO_ANALYTICS=1 npx shopify app deploy --force
```

### 7. Get API Token

```bash
curl -X POST "https://YOUR-STORE.myshopify.com/admin/oauth/access_token" \
  -H "Content-Type: application/json" \
  -d '{"client_id":"YOUR_ID","client_secret":"YOUR_SECRET","grant_type":"client_credentials"}'
```

Write the token to the database:
```bash
npx prisma studio
# Add a Session record: shop = "your-store.myshopify.com", accessToken = "shpua_..."
```

### 8. Enable Theme Extension

1. Go to your store admin → **Online Store** → **Customize**
2. Click **App embeds** (left sidebar)
3. Enable **AI Shopping Assistant**
4. Set **App URL** to your tunnel URL
5. **Save**

Visit your storefront — the chat widget should appear! 🎉

## Project Structure

```
├── app/                    # Remix app
│   ├── routes/
│   │   └── api.chat.tsx    # Chat API endpoint
│   ├── shopify.server.ts   # Shopify config
│   └── db.server.ts        # Prisma client
├── extensions/
│   └── chat-widget/        # Shopify Theme Extension
│       ├── assets/
│       │   ├── chat-widget.css   # Dark forest theme
│       │   └── chat-widget.js    # Widget logic
│       └── blocks/
│           └── chat-bubble.liquid # Liquid template
├── lib/
│   ├── agent/
│   │   ├── prompts.ts      # AI system prompt
│   │   ├── tools.ts        # Function calling definitions
│   │   └── session.ts      # Chat session management
│   └── shopify/
│       ├── admin.ts         # Admin API helpers
│       └── storefront.ts    # Product search (via Admin API)
└── prisma/
    └── schema.prisma        # Database schema
```

## Customization

### Change AI Behavior
Edit `lib/agent/prompts.ts` to modify:
- Tone and personality
- Response format rules
- Product recommendation logic

### Change UI Theme
Edit `extensions/chat-widget/assets/chat-widget.css`:
- CSS custom properties at `:root` control all colors
- Modify `--w-green`, `--w-bg`, `--w-text` for different themes

### Change AI Model
Edit `lib/agent/session.ts`:
- Replace `gpt-4o` with `gpt-4o-mini` (cheaper) or `gpt-4-turbo`
- Adjust `temperature` and `max_tokens`

## API Reference

### POST `/api/chat`

```json
{
  "message": "Show me snowboards",
  "sessionId": "unique-session-id",
  "shopDomain": "your-store.myshopify.com"
}
```

**Response:**
```json
{
  "message": "Here are some great snowboards!",
  "products": [...],
  "checkoutUrl": "https://your-store.myshopify.com/cart/...",
  "sessionId": "unique-session-id"
}
```

## Roadmap

- [ ] OAuth flow for multi-merchant support
- [ ] Persistent cart with Shopify Cart API
- [ ] Product image carousel in chat
- [ ] Voice input support
- [ ] Multi-language support
- [ ] Analytics dashboard
- [ ] Webhook for order tracking

## License

MIT

## 🤝 Contributing

PRs welcome! Please open an issue first for major changes.

## ⭐ Star History

If this helped you, give it a ⭐ — it helps others find it!
