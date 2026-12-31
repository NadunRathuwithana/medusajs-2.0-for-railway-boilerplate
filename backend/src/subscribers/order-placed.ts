import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import {
  INotificationModuleService,
  IOrderModuleService,
} from "@medusajs/framework/types";
import { SubscriberArgs, SubscriberConfig } from "@medusajs/medusa";
import { EmailTemplates } from "../modules/email-notifications/templates";
import { sendPurchaseEvent } from "../lib/meta-capi";
import { sendGa4Purchase } from "../lib/ga4-mp";
import { sendTikTokPurchase } from "../lib/tiktok-events";

export default async function orderPlacedHandler({
  event: { data },
  container,
}: SubscriberArgs<any>) {
  let notificationModuleService: INotificationModuleService | undefined;
  try {
    notificationModuleService = container.resolve(Modules.NOTIFICATION);
  } catch (err) {}
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: [order] } = await query.graph({
    entity: "order",
    filters: { id: data.id },
    fields: [
      "*",
      "total",
      "subtotal",
      "item_subtotal",
      "item_total",
      "item_tax_total",
      "shipping_total",
      "shipping_subtotal",
      "shipping_tax_total",
      "discount_total",
      "discount_subtotal",
      "gift_card_total",
      "tax_total",
      "original_total",
      "items.*",
      "items.adjustments.*",
      "items.total",
      "items.subtotal",
      "items.discount_total",
      "summary.*",
      "shipping_methods.*",
      "shipping_address.*",
      "billing_address.*",
      "customer.*",
      "payment_collections.*",
      "payment_collections.payments.*",
    ],
  });

  if (!order) {
    console.error(`[Order Placed] Order not found for id: ${data.id}`);
    return;
  }

  const shippingAddress = order.shipping_address || {};

  // Our own server-side Purchase (Direct Conversions API) is OFF unless
  // META_DIRECT_CAPI=true. The browser pixel plus Meta's own hosted
  // Conversions API already report every Purchase with its value. When this
  // direct copy started reaching Meta (Dec 5), Meta counted it on top of the
  // pixel ("+75% additional conversions") and reported purchase value as $0,
  // which starved the Sales campaigns of the signal they optimise for.
  if (process.env.META_DIRECT_CAPI === "true") {
    try {
      await sendPurchaseEvent(order);
    } catch (error: any) {
      console.error("[Meta CAPI] Error:", error?.message);
    }
  }
  await sendGa4Purchase(order);
  await sendTikTokPurchase(order);

  try {
    if (notificationModuleService)
      await notificationModuleService.createNotifications({
        to: order.email,
        channel: "email",
        template: EmailTemplates.ORDER_PLACED,
        // One confirmation per order even if the event is retried.
        idempotency_key: `order-placed-${order.id}`,
        data: {
          emailOptions: {
            replyTo: "hello@cardle.lk",
            subject: `Cardle order #${order.display_id} confirmed`,
          },
          order,
          shippingAddress,
          preview: "Thank you for your order!",
        },
      });
  } catch (error) {
    console.error("[Email] Error sending order confirmation:", error);
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
};
