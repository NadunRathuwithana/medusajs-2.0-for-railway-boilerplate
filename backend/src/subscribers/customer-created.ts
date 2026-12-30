import { Modules } from '@medusajs/framework/utils'
import { INotificationModuleService, ICustomerModuleService } from '@medusajs/framework/types'
import { SubscriberArgs, SubscriberConfig } from '@medusajs/medusa'
import { signup, signupEnabled } from '../lib/email-flows/signup'
import { EmailTemplates } from '../modules/email-notifications/templates'

export default async function customerCreatedHandler({
  event: { data },
  container,
}: SubscriberArgs<any>) {
  let notificationModuleService: INotificationModuleService | undefined;
  try {
    notificationModuleService = container.resolve(Modules.NOTIFICATION);
  } catch (err) {}
  const customerModuleService: ICustomerModuleService = container.resolve(Modules.CUSTOMER)

  try {
    const customer = await customerModuleService.retrieveCustomer(data.id)

    if (!customer?.email) return
    // Guest checkouts also create a customer record: welcome only real accounts.
    if ((customer as any).has_account === false) return

    if (signupEnabled()) {
      await signup(container, { email: customer.email, name: customer.first_name, source: 'account' })
      return
    }

    if (notificationModuleService) await notificationModuleService.createNotifications({
      to: customer.email,
      channel: 'email',
      template: EmailTemplates.CUSTOMER_WELCOME,
      idempotency_key: `welcome-${customer.id}`,
      data: {
        emailOptions: {
          replyTo: 'hello@cardle.lk',
          subject: 'Welcome to Cardle!',
        },
        customerFirstName: customer.first_name ?? 'Customer',
        customerEmail: customer.email,
        shopUrl: process.env.STORE_URL || process.env.NEXT_PUBLIC_BASE_URL || 'https://cardle.lk',
        preview: 'Welcome! Your account has been created.',
      },
    })
  } catch (error) {
    console.error('[Email] Error sending welcome email:', error)
  }
}

export const config: SubscriberConfig = {
  event: 'customer.created',
}
