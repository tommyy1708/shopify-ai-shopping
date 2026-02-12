import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Badge,
  Button,
  Banner,
  Box,
  List,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);

  const response = await admin.graphql(`
    {
      shop {
        name
        myshopifyDomain
        plan {
          displayName
        }
        productCount: productsCount {
          count
        }
      }
    }
  `);

  const { data } = await response.json();

  return json({
    shopName: data?.shop?.name ?? session.shop,
    shopDomain: session.shop,
    plan: data?.shop?.plan?.displayName ?? "Unknown",
    productCount: data?.shop?.productCount?.count ?? 0,
  });
};

export default function Index() {
  const { shopName, shopDomain, plan, productCount } =
    useLoaderData<typeof loader>();

  return (
    <Page title="AI Shopping Agent">
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Banner tone="info">
              <p>
                Your AI Shopping Agent is ready to help customers find products
                and checkout. Make sure to configure your settings and activate
                the chat widget in your theme.
              </p>
            </Banner>
          </Layout.Section>

          <Layout.Section variant="oneHalf">
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Store Connection
                </Text>
                <InlineStack gap="200" align="start">
                  <Badge tone="success">Connected</Badge>
                  <Text as="span" variant="bodyMd">
                    {shopName}
                  </Text>
                </InlineStack>
                <BlockStack gap="100">
                  <Text as="p" variant="bodySm" tone="subdued">
                    Domain: {shopDomain}
                  </Text>
                  <Text as="p" variant="bodySm" tone="subdued">
                    Plan: {plan}
                  </Text>
                </BlockStack>
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneHalf">
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Quick Stats
                </Text>
                <BlockStack gap="200">
                  <InlineStack align="space-between">
                    <Text as="span" variant="bodyMd">
                      Products Available
                    </Text>
                    <Text as="span" variant="headingSm">
                      {productCount}
                    </Text>
                  </InlineStack>
                  <InlineStack align="space-between">
                    <Text as="span" variant="bodyMd">
                      Chat Sessions Today
                    </Text>
                    <Text as="span" variant="headingSm">
                      --
                    </Text>
                  </InlineStack>
                  <InlineStack align="space-between">
                    <Text as="span" variant="bodyMd">
                      Checkouts Created
                    </Text>
                    <Text as="span" variant="headingSm">
                      --
                    </Text>
                  </InlineStack>
                </BlockStack>
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section>
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Getting Started
                </Text>
                <List type="number">
                  <List.Item>
                    Configure your AI assistant settings (personality, welcome
                    message)
                  </List.Item>
                  <List.Item>
                    Activate the Chat Widget in your store theme (Online Store
                    &gt; Customize &gt; App embeds)
                  </List.Item>
                  <List.Item>
                    Test the chat by visiting your store and clicking the chat
                    bubble
                  </List.Item>
                </List>
                <Box>
                  <Button url="/app/settings" variant="primary">
                    Configure Settings
                  </Button>
                </Box>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
