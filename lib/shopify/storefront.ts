import type { Product, Cart, CartLine } from "../types";

const ADMIN_API_VERSION = "2024-10";

interface AdminClientConfig {
  shopDomain: string;
  accessToken: string;
}

async function adminFetch<T>(
  config: AdminClientConfig,
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const url = `https://${config.shopDomain}/admin/api/${ADMIN_API_VERSION}/graphql.json`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": config.accessToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Admin API error (${response.status}): ${text}`);
  }

  const json = await response.json();

  if (json.errors) {
    throw new Error(`Admin GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  return json.data as T;
}

const PRODUCT_FRAGMENT = `
  fragment ProductFields on Product {
    id
    title
    description
    handle
    productType
    vendor
    status
    featuredMedia {
      preview {
        image {
          url
          altText
          width
          height
        }
      }
    }
    media(first: 5) {
      nodes {
        preview {
          image {
            url
            altText
            width
            height
          }
        }
      }
    }
    variants(first: 10) {
      nodes {
        id
        title
        availableForSale
        price
        compareAtPrice
        selectedOptions {
          name
          value
        }
      }
    }
    priceRangeV2 {
      minVariantPrice {
        amount
        currencyCode
      }
      maxVariantPrice {
        amount
        currencyCode
      }
    }
  }
`;

interface SearchProductsFilters {
  minPrice?: number;
  maxPrice?: number;
  productType?: string;
}

// Legacy interface kept for compatibility with session.ts
interface StorefrontClientConfig {
  shopDomain: string;
  storefrontAccessToken: string;
}

export async function searchProducts(
  config: StorefrontClientConfig | AdminClientConfig,
  query: string,
  filters?: SearchProductsFilters,
): Promise<Product[]> {
  // Determine which token to use — prefer accessToken (Admin), fall back to storefrontAccessToken
  const accessToken = (config as AdminClientConfig).accessToken
    || (config as StorefrontClientConfig).storefrontAccessToken;

  const adminConfig: AdminClientConfig = {
    shopDomain: config.shopDomain,
    accessToken,
  };

  let searchQuery = query;
  if (filters?.productType) {
    searchQuery += ` product_type:${filters.productType}`;
  }

  const graphqlQuery = `
    ${PRODUCT_FRAGMENT}
    query SearchProducts($query: String!, $first: Int!) {
      products(first: $first, query: $query) {
        nodes {
          ...ProductFields
        }
      }
    }
  `;

  interface SearchData {
    products: {
      nodes: Array<RawAdminProduct>;
    };
  }

  const data = await adminFetch<SearchData>(adminConfig, graphqlQuery, {
    query: searchQuery,
    first: 10,
  });

  let products = data.products.nodes.map(mapAdminProduct);

  if (filters?.minPrice !== undefined) {
    products = products.filter((p) => {
      const price = parseFloat(p.priceRange.minVariantPrice.amount);
      return price >= (filters.minPrice ?? 0);
    });
  }

  if (filters?.maxPrice !== undefined) {
    products = products.filter((p) => {
      const price = parseFloat(p.priceRange.minVariantPrice.amount);
      return price <= (filters.maxPrice ?? Infinity);
    });
  }

  return products;
}

export async function getProductById(
  config: StorefrontClientConfig | AdminClientConfig,
  productId: string,
): Promise<Product | null> {
  const accessToken = (config as AdminClientConfig).accessToken
    || (config as StorefrontClientConfig).storefrontAccessToken;

  const adminConfig: AdminClientConfig = {
    shopDomain: config.shopDomain,
    accessToken,
  };

  const graphqlQuery = `
    ${PRODUCT_FRAGMENT}
    query GetProduct($id: ID!) {
      product(id: $id) {
        ...ProductFields
      }
    }
  `;

  interface ProductData {
    product: RawAdminProduct | null;
  }

  const data = await adminFetch<ProductData>(adminConfig, graphqlQuery, {
    id: productId,
  });

  if (!data.product) return null;

  return mapAdminProduct(data.product);
}

export async function createCart(
  config: StorefrontClientConfig | AdminClientConfig,
  lines: CartLine[],
): Promise<Cart> {
  // Cart creation still needs Storefront API — but we can build a checkout URL manually
  // For now, create a simple cart object with a direct checkout URL
  const items = lines.map((line) => `${line.merchandiseId.split("/").pop()}:${line.quantity}`);
  const shopDomain = config.shopDomain;

  // Build a /cart URL for Shopify stores
  const variantIds = lines.map((line) => {
    const id = line.merchandiseId.split("/").pop();
    return `${id}:${line.quantity}`;
  });

  const checkoutUrl = `https://${shopDomain}/cart/${variantIds.join(",")}`;

  return {
    id: `cart_${Date.now()}`,
    checkoutUrl,
    totalQuantity: lines.reduce((sum, l) => sum + l.quantity, 0),
    cost: {
      totalAmount: { amount: "0", currencyCode: "USD" },
      subtotalAmount: { amount: "0", currencyCode: "USD" },
    },
    lines: [],
  };
}

export async function getCart(
  config: StorefrontClientConfig | AdminClientConfig,
  cartId: string,
): Promise<Cart | null> {
  // Not supported via Admin API — return null
  return null;
}

// Raw types from Admin GraphQL

interface RawAdminProduct {
  id: string;
  title: string;
  description: string;
  handle: string;
  productType: string;
  vendor: string;
  status: string;
  featuredMedia: {
    preview: {
      image: {
        url: string;
        altText: string | null;
        width: number;
        height: number;
      } | null;
    } | null;
  } | null;
  media: {
    nodes: Array<{
      preview: {
        image: {
          url: string;
          altText: string | null;
          width: number;
          height: number;
        } | null;
      } | null;
    }>;
  };
  variants: {
    nodes: Array<{
      id: string;
      title: string;
      availableForSale: boolean;
      price: string;
      compareAtPrice: string | null;
      selectedOptions: Array<{ name: string; value: string }>;
    }>;
  };
  priceRangeV2: {
    minVariantPrice: { amount: string; currencyCode: string };
    maxVariantPrice: { amount: string; currencyCode: string };
  };
}

function mapAdminProduct(raw: RawAdminProduct): Product {
  const featuredImage = raw.featuredMedia?.preview?.image
    ? {
        url: raw.featuredMedia.preview.image.url,
        altText: raw.featuredMedia.preview.image.altText,
        width: raw.featuredMedia.preview.image.width,
        height: raw.featuredMedia.preview.image.height,
      }
    : null;

  const images = raw.media.nodes
    .filter((m) => m.preview?.image)
    .map((m) => ({
      url: m.preview!.image!.url,
      altText: m.preview!.image!.altText,
      width: m.preview!.image!.width,
      height: m.preview!.image!.height,
    }));

  const variants = raw.variants.nodes.map((v) => ({
    id: v.id,
    title: v.title,
    availableForSale: v.availableForSale,
    price: { amount: v.price, currencyCode: raw.priceRangeV2.minVariantPrice.currencyCode },
    compareAtPrice: v.compareAtPrice
      ? { amount: v.compareAtPrice, currencyCode: raw.priceRangeV2.minVariantPrice.currencyCode }
      : null,
    selectedOptions: v.selectedOptions,
  }));

  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    handle: raw.handle,
    productType: raw.productType,
    vendor: raw.vendor,
    availableForSale: raw.status === "ACTIVE",
    featuredImage,
    images,
    variants,
    priceRange: raw.priceRangeV2,
  };
}
