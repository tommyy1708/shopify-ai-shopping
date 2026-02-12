import type { Session } from "@shopify/shopify-api";
import { apiVersion } from "../../app/shopify.server";

interface ShopInfo {
  name: string;
  email: string;
  myshopifyDomain: string;
  plan: string;
  currencyCode: string;
}

export async function getShopInfo(session: Session): Promise<ShopInfo> {
  const url = `https://${session.shop}/admin/api/${apiVersion}/graphql.json`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": session.accessToken!,
    },
    body: JSON.stringify({
      query: `
        {
          shop {
            name
            email
            myshopifyDomain
            plan {
              displayName
            }
            currencyCode
          }
        }
      `,
    }),
  });

  if (!response.ok) {
    throw new Error(`Admin API error: ${response.status}`);
  }

  const json = await response.json();
  const shop = json.data.shop;

  return {
    name: shop.name,
    email: shop.email,
    myshopifyDomain: shop.myshopifyDomain,
    plan: shop.plan.displayName,
    currencyCode: shop.currencyCode,
  };
}

interface StorefrontAccessToken {
  id: string;
  title: string;
  accessToken: string;
}

export async function createStorefrontAccessToken(
  session: Session,
): Promise<StorefrontAccessToken> {
  const url = `https://${session.shop}/admin/api/${apiVersion}/graphql.json`;

  // First, check if a token already exists
  const listResponse = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": session.accessToken!,
    },
    body: JSON.stringify({
      query: `
        {
          shop {
            storefrontAccessTokens(first: 10) {
              nodes {
                id
                title
                accessToken
              }
            }
          }
        }
      `,
    }),
  });

  if (!listResponse.ok) {
    throw new Error(`Admin API error: ${listResponse.status}`);
  }

  const listJson = await listResponse.json();
  const existingTokens =
    listJson.data?.shop?.storefrontAccessTokens?.nodes ?? [];

  const existing = existingTokens.find(
    (t: StorefrontAccessToken) => t.title === "AI Shopping Agent",
  );
  if (existing) {
    return existing;
  }

  // Create a new storefront access token
  const createResponse = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": session.accessToken!,
    },
    body: JSON.stringify({
      query: `
        mutation storefrontAccessTokenCreate($input: StorefrontAccessTokenInput!) {
          storefrontAccessTokenCreate(input: $input) {
            storefrontAccessToken {
              id
              title
              accessToken
            }
            userErrors {
              field
              message
            }
          }
        }
      `,
      variables: {
        input: {
          title: "AI Shopping Agent",
        },
      },
    }),
  });

  if (!createResponse.ok) {
    throw new Error(`Admin API error: ${createResponse.status}`);
  }

  const createJson = await createResponse.json();
  const result = createJson.data?.storefrontAccessTokenCreate;

  if (result?.userErrors?.length > 0) {
    throw new Error(
      `Failed to create storefront token: ${result.userErrors.map((e: { message: string }) => e.message).join(", ")}`,
    );
  }

  return result.storefrontAccessToken;
}

export async function getStorefrontAccessToken(
  session: Session,
): Promise<string> {
  const token = await createStorefrontAccessToken(session);
  return token.accessToken;
}
