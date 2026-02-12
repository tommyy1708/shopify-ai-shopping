import type { ChatCompletionTool } from "openai/resources/chat/completions";

export const agentTools: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_products",
      description:
        "Search for products in the store by keyword, with optional filters for price range and product type.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search keywords (e.g., 'waterproof jacket')",
          },
          maxPrice: {
            type: "number",
            description: "Maximum price filter in store currency",
          },
          minPrice: {
            type: "number",
            description: "Minimum price filter in store currency",
          },
          productType: {
            type: "string",
            description: "Filter by product type",
          },
          first: {
            type: "number",
            description: "Number of results to return (default 5, max 10)",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_product_details",
      description:
        "Get detailed information about a specific product including all variants, options, and pricing.",
      parameters: {
        type: "object",
        properties: {
          productId: {
            type: "string",
            description: "The Shopify product GID (e.g., gid://shopify/Product/123)",
          },
        },
        required: ["productId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_cart",
      description:
        "Create a shopping cart with selected items and return a checkout URL for the customer.",
      parameters: {
        type: "object",
        properties: {
          items: {
            type: "array",
            description: "Array of items to add to the cart",
            items: {
              type: "object",
              properties: {
                variantId: {
                  type: "string",
                  description: "The Shopify variant GID",
                },
                quantity: {
                  type: "number",
                  description: "Quantity (default 1)",
                },
              },
              required: ["variantId"],
            },
          },
        },
        required: ["items"],
      },
    },
  },
];
