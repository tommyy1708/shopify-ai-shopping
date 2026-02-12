import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useActionData, useLoaderData, useSubmit } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  TextField,
  Button,
  Banner,
  Select,
  FormLayout,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { useCallback, useState } from "react";

interface ShopSettings {
  welcomeMessage: string;
  personality: string;
  storeName: string;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  const chatSession = await prisma.chatSession.findFirst({
    where: {
      shopDomain: session.shop,
      sessionToken: `settings_${session.shop}`,
    },
  });

  let settings: ShopSettings = {
    welcomeMessage:
      "Hi there! I'm your shopping assistant. How can I help you find the perfect product today?",
    personality: "friendly",
    storeName: session.shop.replace(".myshopify.com", ""),
  };

  if (chatSession) {
    try {
      const stored = JSON.parse(chatSession.messages);
      if (stored.welcomeMessage) settings = stored;
    } catch {
      // Use defaults
    }
  }

  return json({ settings, shopDomain: session.shop });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();

  const settings: ShopSettings = {
    welcomeMessage:
      formData.get("welcomeMessage")?.toString() ||
      "Hi there! How can I help you today?",
    personality: formData.get("personality")?.toString() || "friendly",
    storeName:
      formData.get("storeName")?.toString() ||
      session.shop.replace(".myshopify.com", ""),
  };

  await prisma.chatSession.upsert({
    where: { sessionToken: `settings_${session.shop}` },
    update: { messages: JSON.stringify(settings) },
    create: {
      shopDomain: session.shop,
      sessionToken: `settings_${session.shop}`,
      messages: JSON.stringify(settings),
    },
  });

  return json({ success: true });
};

export default function Settings() {
  const { settings } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();

  const [welcomeMessage, setWelcomeMessage] = useState(
    settings.welcomeMessage,
  );
  const [personality, setPersonality] = useState(settings.personality);
  const [storeName, setStoreName] = useState(settings.storeName);

  const personalityOptions = [
    { label: "Friendly & Casual", value: "friendly" },
    { label: "Professional & Formal", value: "professional" },
    { label: "Enthusiastic & Energetic", value: "enthusiastic" },
    { label: "Concise & Direct", value: "concise" },
  ];

  const handleSave = useCallback(() => {
    const formData = new FormData();
    formData.set("welcomeMessage", welcomeMessage);
    formData.set("personality", personality);
    formData.set("storeName", storeName);
    submit(formData, { method: "post" });
  }, [welcomeMessage, personality, storeName, submit]);

  return (
    <Page
      title="Settings"
      backAction={{ content: "Home", url: "/app" }}
    >
      <BlockStack gap="500">
        {actionData?.success && (
          <Banner tone="success" onDismiss={() => {}}>
            <p>Settings saved successfully.</p>
          </Banner>
        )}

        <Layout>
          <Layout.AnnotatedSection
            title="AI Assistant Configuration"
            description="Customize how the AI shopping assistant behaves when interacting with your customers."
          >
            <Card>
              <FormLayout>
                <TextField
                  label="Store Name"
                  value={storeName}
                  onChange={setStoreName}
                  helpText="The name your AI assistant will use when referring to your store."
                  autoComplete="off"
                />
                <Select
                  label="AI Personality"
                  options={personalityOptions}
                  value={personality}
                  onChange={setPersonality}
                  helpText="Choose the tone and style of your AI assistant's responses."
                />
                <TextField
                  label="Welcome Message"
                  value={welcomeMessage}
                  onChange={setWelcomeMessage}
                  multiline={3}
                  helpText="The first message customers see when they open the chat."
                  autoComplete="off"
                />
                <Button variant="primary" onClick={handleSave}>
                  Save Settings
                </Button>
              </FormLayout>
            </Card>
          </Layout.AnnotatedSection>
        </Layout>
      </BlockStack>
    </Page>
  );
}
