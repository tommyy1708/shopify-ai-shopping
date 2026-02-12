export interface ProductImage {
  url: string;
  altText: string | null;
  width: number;
  height: number;
}

export interface ProductVariant {
  id: string;
  title: string;
  availableForSale: boolean;
  price: {
    amount: string;
    currencyCode: string;
  };
  compareAtPrice: {
    amount: string;
    currencyCode: string;
  } | null;
  selectedOptions: Array<{
    name: string;
    value: string;
  }>;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  handle: string;
  productType: string;
  vendor: string;
  featuredImage: ProductImage | null;
  images: ProductImage[];
  variants: ProductVariant[];
  priceRange: {
    minVariantPrice: {
      amount: string;
      currencyCode: string;
    };
    maxVariantPrice: {
      amount: string;
      currencyCode: string;
    };
  };
  availableForSale: boolean;
}

export interface CartLine {
  merchandiseId: string;
  quantity: number;
}

export interface CartLineItem {
  id: string;
  quantity: number;
  merchandise: {
    id: string;
    title: string;
    product: {
      title: string;
    };
    price: {
      amount: string;
      currencyCode: string;
    };
    image: ProductImage | null;
  };
}

export interface Cart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: {
    totalAmount: {
      amount: string;
      currencyCode: string;
    };
    subtotalAmount: {
      amount: string;
      currencyCode: string;
    };
  };
  lines: CartLineItem[];
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  products?: Product[];
  checkoutUrl?: string;
  timestamp?: string;
}

export interface ChatResponse {
  message: string;
  products?: Product[];
  checkoutUrl?: string;
  sessionId: string;
}

export type AgentToolName =
  | "search_products"
  | "get_product_details"
  | "create_cart"
  | "get_checkout_url";

export interface AgentToolResult {
  tool: AgentToolName;
  result: unknown;
  error?: string;
}
