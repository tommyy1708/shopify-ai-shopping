import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { topic, shop, payload } = await authenticate.webhook(request);

  switch (topic) {
    case "CUSTOMERS_DATA_REQUEST":
      // Shopify requires we respond to customer data requests.
      // Return any customer data we store. For chat sessions,
      // we don't store PII so we respond with empty payload.
      console.log(`Customer data request for shop: ${shop}`);
      break;

    case "CUSTOMERS_REDACT":
      // Delete any customer data we store.
      // Clean up chat sessions associated with the shop.
      console.log(`Customer redact request for shop: ${shop}`);
      await prisma.chatSession.deleteMany({
        where: { shopDomain: shop },
      });
      break;

    case "SHOP_REDACT":
      // Delete all shop data when a store uninstalls.
      console.log(`Shop redact request for shop: ${shop}`);
      await prisma.chatSession.deleteMany({
        where: { shopDomain: shop },
      });
      break;

    default:
      console.log(`Unhandled webhook topic: ${topic}`);
      throw new Response("Unhandled webhook topic", { status: 404 });
  }

  return new Response(null, { status: 200 });
};
