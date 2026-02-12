import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { chat } from "../../lib/agent/session";
import db from "../db.server";
import type { Product } from "../../lib/types";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

// Handle CORS preflight and health check
export async function loader({ request }: LoaderFunctionArgs) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  return json({ status: "ok", service: "ai-chat" }, { headers: corsHeaders() });
}

// Explicit OPTIONS handler for CORS preflight
export function headers() {
  return corsHeaders();
}

function mapProductsForWidget(products: Product[]) {
  return products.map((p) => ({
    id: p.id,
    title: p.title,
    image: p.featuredImage?.url ?? null,
    price: p.priceRange?.minVariantPrice?.amount ?? "0",
    compareAtPrice: p.variants?.[0]?.compareAtPrice?.amount ?? null,
    currency: p.priceRange?.minVariantPrice?.currencyCode ?? "USD",
    variantId: p.variants?.[0]?.id ?? null,
    variants: p.variants?.map((v) => ({
      id: v.id,
      title: v.title,
      price: v.price?.amount ?? "0",
      options: v.selectedOptions,
    })) ?? [],
  }));
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders() });
  }

  try {
    const body = await request.json();
    const { message, sessionId, shop, shopDomain } = body;

    // Support both "shop" and "shopDomain" from the widget
    const shopIdentifier = shop || shopDomain;

    if (!message || !shopIdentifier) {
      return json(
        { error: "Missing required fields: message, shop" },
        { status: 400, headers: corsHeaders() }
      );
    }

    // Look up the store's session from DB
    const storeSession = await db.session.findFirst({
      where: { shop: shopIdentifier },
    });

    if (!storeSession || !storeSession.accessToken) {
      return json(
        { error: "Store not found or not installed" },
        { status: 404, headers: corsHeaders() }
      );
    }

    // Use the Admin API access token directly
    const adminToken = storeSession.accessToken;

    // Get store name from settings or default to shop domain
    let storeName = shopIdentifier.replace(".myshopify.com", "");
    const settingsRecord = await db.chatSession.findFirst({
      where: {
        shopDomain: shopIdentifier,
        sessionToken: `settings_${shopIdentifier}`,
      },
    });
    if (settingsRecord) {
      try {
        const settings = JSON.parse(settingsRecord.messages);
        if (settings.storeName) storeName = settings.storeName;
      } catch {
        // use default
      }
    }

    const chatSessionId =
      sessionId || `chat_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    const result = await chat(
      chatSessionId,
      message,
      shopIdentifier,
      adminToken,
      storeName,
    );

    return json(
      {
        message: result.reply,
        reply: result.reply,
        products: result.products ? mapProductsForWidget(result.products) : [],
        checkoutUrl: result.checkoutUrl ?? null,
        sessionId: chatSessionId,
      },
      { headers: corsHeaders() }
    );
  } catch (error) {
    console.error("Chat API error:", error);
    return json(
      { error: "Internal server error" },
      { status: 500, headers: corsHeaders() }
    );
  }
}
