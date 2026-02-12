import OpenAI from "openai";
import type {
  ChatCompletionMessageParam,
} from "openai/resources/chat/completions";
import { agentTools } from "./tools";
import { getSystemPrompt } from "./prompts";
import { searchProducts, getProductById, createCart } from "../shopify/storefront";
import type { Product } from "../types";

interface ChatSession {
  messages: ChatCompletionMessageParam[];
  createdAt: number;
}

// In-memory sessions (use Redis/DB in production)
const sessions = new Map<string, ChatSession>();

const SESSION_TTL = 30 * 60 * 1000; // 30 minutes

function getOrCreateSession(sessionId: string, storeName: string): ChatSession {
  let session = sessions.get(sessionId);
  if (!session || Date.now() - session.createdAt > SESSION_TTL) {
    session = {
      messages: [
        { role: "system", content: getSystemPrompt(storeName) },
      ],
      createdAt: Date.now(),
    };
    sessions.set(sessionId, session);
  }
  return session;
}

interface StorefrontConfig {
  shopDomain: string;
  storefrontAccessToken?: string;
  accessToken?: string;
}

interface ToolExecutionResult {
  content: string;
  products?: Product[];
  checkoutUrl?: string;
}

async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
  config: StorefrontConfig,
): Promise<ToolExecutionResult> {
  try {
    switch (toolName) {
      case "search_products": {
        const results = await searchProducts(
          config,
          args.query as string,
          {
            maxPrice: args.maxPrice as number | undefined,
            minPrice: args.minPrice as number | undefined,
            productType: args.productType as string | undefined,
          }
        );
        return { content: JSON.stringify(results), products: results };
      }
      case "get_product_details": {
        const product = await getProductById(
          config,
          args.productId as string
        );
        return {
          content: JSON.stringify(product),
          products: product ? [product] : undefined,
        };
      }
      case "create_cart": {
        const items = args.items as Array<{ variantId: string; quantity?: number }>;
        const cart = await createCart(
          config,
          items.map((item) => ({
            merchandiseId: item.variantId,
            quantity: item.quantity ?? 1,
          }))
        );
        return {
          content: JSON.stringify(cart),
          checkoutUrl: cart.checkoutUrl,
        };
      }
      default:
        return { content: JSON.stringify({ error: `Unknown tool: ${toolName}` }) };
    }
  } catch (error) {
    return {
      content: JSON.stringify({
        error: `Tool execution failed: ${error instanceof Error ? error.message : "unknown error"}`,
      }),
    };
  }
}

export async function chat(
  sessionId: string,
  userMessage: string,
  shop: string,
  storefrontToken: string,
  storeName: string
): Promise<{ reply: string; products?: Product[]; checkoutUrl?: string }> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const session = getOrCreateSession(sessionId, storeName);

  const config: StorefrontConfig = {
    shopDomain: shop,
    accessToken: storefrontToken,
  };

  session.messages.push({ role: "user", content: userMessage });

  // Limit context window
  const contextMessages = session.messages.slice(-20);

  let response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: contextMessages,
    tools: agentTools,
    tool_choice: "auto",
    temperature: 0.7,
    max_tokens: 1024,
  });

  let message = response.choices[0].message;

  let collectedProducts: Product[] = [];
  let checkoutUrl: string | undefined;

  // Handle tool calls (may need multiple rounds)
  let rounds = 0;
  while (message.tool_calls && message.tool_calls.length > 0 && rounds < 5) {
    session.messages.push(message);

    for (const toolCall of message.tool_calls) {
      let args: Record<string, unknown>;
      try {
        args = JSON.parse(toolCall.function.arguments);
      } catch {
        session.messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify({ error: "Invalid tool arguments" }),
        });
        continue;
      }

      const toolResult = await executeTool(
        toolCall.function.name,
        args,
        config
      );

      if (toolResult.products) {
        collectedProducts = [...collectedProducts, ...toolResult.products];
      }
      if (toolResult.checkoutUrl) {
        checkoutUrl = toolResult.checkoutUrl;
      }

      session.messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: toolResult.content,
      });
    }

    const nextContext = session.messages.slice(-20);
    response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: nextContext,
      tools: agentTools,
      tool_choice: "auto",
      temperature: 0.7,
      max_tokens: 1024,
    });

    message = response.choices[0].message;
    rounds++;
  }

  const reply = message.content || "I'm sorry, I couldn't process that. Could you try again?";
  session.messages.push({ role: "assistant", content: reply });

  return {
    reply,
    products: collectedProducts.length > 0 ? collectedProducts : undefined,
    checkoutUrl,
  };
}
