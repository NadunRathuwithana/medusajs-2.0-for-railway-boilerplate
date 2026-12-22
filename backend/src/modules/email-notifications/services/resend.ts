import { Logger, NotificationTypes } from '@medusajs/framework/types'
import { AbstractNotificationProviderService, MedusaError } from '@medusajs/framework/utils'
import { Resend, CreateEmailOptions } from 'resend'
import { ReactNode } from 'react'
import { generateEmailTemplate } from '../templates'
import { isGuestPlaceholderEmail } from '../../../lib/guest-email'

type InjectedDependencies = {
  logger: Logger
}

interface ResendServiceConfig {
  apiKey: string
  from: string
}

export interface ResendNotificationServiceOptions {
  api_key: string
  from: string
}

type NotificationEmailOptions = Omit<
  CreateEmailOptions,
  'to' | 'from' | 'react' | 'html' | 'attachments'
>

/**
 * Service to handle email notifications using the Resend API.
 */
export class ResendNotificationService extends AbstractNotificationProviderService {
  static identifier = "resend"
  protected config_: ResendServiceConfig // Configuration for Resend API
  protected logger_: Logger // Logger for error and event logging
  protected resend: Resend // Instance of the Resend API client

  constructor({ logger }: InjectedDependencies, options: ResendNotificationServiceOptions) {
    super()
    this.config_ = {
      apiKey: options.api_key,
      from: options.from
    }
    this.logger_ = logger
    this.resend = new Resend(this.config_.apiKey)
  }

  async send(
    notification: NotificationTypes.ProviderSendNotificationDTO
  ): Promise<NotificationTypes.ProviderSendNotificationResultsDTO> {
    if (!notification) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `No notification information provided`)
    }
    if (isGuestPlaceholderEmail(notification.to)) {
      this.logger_.info(`[Resend] Skipped "${notification.template}": customer gave no email`)
      return {}
    }
    if (notification.channel === 'sms') {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `SMS notification not supported`)
    }

    // Generate the email content using the template
    let emailContent: ReactNode

    try {
      emailContent = generateEmailTemplate(notification.template, notification.data)
    } catch (error) {
      if (error instanceof MedusaError) {
        throw error // Re-throw MedusaError for invalid template data
      }
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `Failed to generate email content for template: ${notification.template}`
      )
    }

    const emailOptions = notification.data.emailOptions as NotificationEmailOptions

    // Compose the message body to send via API to Resend
    const message: CreateEmailOptions = {
      to: notification.to,
      from: notification.from?.trim() ?? this.config_.from,
      react: emailContent,
      subject: emailOptions.subject ?? 'You have a new notification',
      headers: emailOptions.headers,
      replyTo: emailOptions.replyTo,
      cc: emailOptions.cc,
      bcc: emailOptions.bcc,
      tags: emailOptions.tags,
      text: emailOptions.text,
      attachments: Array.isArray(notification.attachments)
        ? notification.attachments.map((attachment) => ({
            content: attachment.content,
            filename: attachment.filename,
            content_type: attachment.content_type,
            disposition: attachment.disposition ?? 'attachment',
            id: attachment.id ?? undefined
          }))
        : undefined,
      scheduledAt: emailOptions.scheduledAt
    }

    // Send the email via Resend
    try {
      this.logger_.info(`[Resend] Attempting to send "${notification.template}" email to ${notification.to}`);
      const { data, error } = await this.resend.emails.send(message);
      
      if (error) {
        this.logger_.error(`[Resend Error] Failed to send email to ${notification.to}: ${JSON.stringify(error)}`);
        throw new MedusaError(
          MedusaError.Types.UNEXPECTED_STATE,
          `Failed to send "${notification.template}" email to ${notification.to} via Resend: ${error.name} - ${error.message}`
        );
      }

      this.logger_.info(
        `[Resend] Successfully sent "${notification.template}" email to ${notification.to} via Resend (ID: ${data?.id})`
      )
      return {} // Return an empty object on success
    } catch (err: any) {
      this.logger_.error(`[Resend Exception] Exception while sending email: ${err.message}`, err);
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `Exception sending "${notification.template}" email to ${notification.to} via Resend: ${err.message}`
      )
    }
  }
}
