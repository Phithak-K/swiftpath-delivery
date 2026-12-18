import { Logger } from '@nestjs/common';
import type { MailerOptions } from '@nestjs-modules/mailer';
import axios from 'axios';

export interface ParsedEmailAddress {
  name: string;
  email: string;
}

type AddressInput =
  | string
  | { name?: string; address: string }
  | Array<string | { name?: string; address: string }>
  | undefined;

export interface CustomMailData {
  from?: AddressInput;
  to?: AddressInput;
  subject?: string;
  html?: string | Buffer;
  text?: string | Buffer;
}

export interface CustomMailMessage {
  data: CustomMailData;
  message: {
    getEnvelope: () => Record<string, unknown>;
  };
}

export interface CustomSentInfo {
  envelope?: Record<string, unknown>;
  messageId?: string;
  accepted?: string[];
  rejected?: string[];
  pending?: string[];
  response?: string;
}

export interface CustomMailTransport {
  name: string;
  version: string;
  send: (
    mail: CustomMailMessage,
    callback: (err: Error | null, info: CustomSentInfo) => void,
  ) => void;
}

const mailLogger = new Logger('MailTransport');

export function parseEmailAddress(
  input: AddressInput,
  fallbackName = 'SwiftPath Logistics',
  fallbackEmail = 'noreply@swiftpath-app.xyz',
): ParsedEmailAddress {
  if (!input) {
    return { name: fallbackName, email: fallbackEmail };
  }
  const first = Array.isArray(input) ? input[0] : input;
  if (!first) {
    return { name: fallbackName, email: fallbackEmail };
  }
  if (typeof first !== 'string') {
    return {
      name: (first.name || fallbackName).trim(),
      email: (first.address || fallbackEmail).trim(),
    };
  }
  const trimmed = first.trim();
  const angleMatch = trimmed.match(/^(.*?)\s*<([^>]+)>$/);
  if (angleMatch) {
    const rawName = angleMatch[1].trim().replace(/^["']|["']$/g, '');
    const email = angleMatch[2].trim();
    return {
      name: rawName || fallbackName,
      email: email || fallbackEmail,
    };
  }
  return {
    name: fallbackName,
    email: trimmed || fallbackEmail,
  };
}

export function normalizeRecipients(to: AddressInput): string[] {
  if (!to) return [];
  const items = Array.isArray(to) ? to : [to];
  const emails: string[] = [];

  for (const item of items) {
    if (typeof item === 'string') {
      for (const part of item.split(',')) {
        const parsed = parseEmailAddress(part, '', '');
        if (parsed.email) emails.push(parsed.email);
      }
    } else if (item && typeof item === 'object' && item.address) {
      const email = item.address.trim();
      if (email) emails.push(email);
    }
  }

  return Array.from(new Set(emails));
}

function extractAxiosErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const data = err.response?.data as
      | { message?: string; error?: string }
      | string
      | undefined;
    const detail =
      typeof data === 'string'
        ? data
        : data?.message || data?.error || err.message;
    return status ? `HTTP ${status}: ${detail}` : detail;
  }
  return err instanceof Error ? err.message : String(err);
}

export function createBrevoHttpsTransport(
  apiKey: string,
  fallbackFrom: ParsedEmailAddress,
): CustomMailTransport {
  return {
    name: 'BrevoHttpsTransport',
    version: '1.0.0',
    send(
      mail: CustomMailMessage,
      callback: (err: Error | null, info: CustomSentInfo) => void,
    ): void {
      const sender = parseEmailAddress(
        mail.data.from,
        fallbackFrom.name,
        fallbackFrom.email,
      );
      const recipients = normalizeRecipients(mail.data.to);
      const subject = String(mail.data.subject || 'SwiftPath Notification');
      const htmlContent =
        typeof mail.data.html === 'string' ? mail.data.html : undefined;
      const textContent =
        typeof mail.data.text === 'string' ? mail.data.text : undefined;

      if (recipients.length === 0) {
        callback(new Error('Brevo transport: missing recipient email'), {});
        return;
      }

      const payload: Record<string, unknown> = {
        sender: { name: sender.name, email: sender.email },
        to: recipients.map((email) => ({ email })),
        subject,
        ...(htmlContent ? { htmlContent } : {}),
        ...(textContent ? { textContent } : {}),
      };

      axios
        .post<{ messageId?: string }>(
          'https://api.brevo.com/v3/smtp/email',
          payload,
          {
            headers: {
              'api-key': apiKey,
              'content-type': 'application/json',
              accept: 'application/json',
            },
            timeout: 10000,
          },
        )
        .then((res) => {
          callback(null, {
            envelope: mail.message.getEnvelope(),
            messageId: res.data?.messageId || `brevo-${Date.now()}`,
            accepted: recipients,
            rejected: [],
            pending: [],
            response: '201 Brevo HTTPS API',
          });
        })
        .catch((err: unknown) => {
          const msg = extractAxiosErrorMessage(err);
          mailLogger.error(`Brevo HTTPS send failed: ${msg}`);
          callback(new Error(`Brevo HTTPS send failed: ${msg}`), {});
        });
    },
  };
}

export function createResendHttpsTransport(
  apiKey: string,
  fallbackFrom: ParsedEmailAddress,
): CustomMailTransport {
  return {
    name: 'ResendHttpsTransport',
    version: '1.0.0',
    send(
      mail: CustomMailMessage,
      callback: (err: Error | null, info: CustomSentInfo) => void,
    ): void {
      const sender = parseEmailAddress(
        mail.data.from,
        fallbackFrom.name,
        fallbackFrom.email,
      );
      const recipients = normalizeRecipients(mail.data.to);
      const subject = String(mail.data.subject || 'SwiftPath Notification');
      const html =
        typeof mail.data.html === 'string' ? mail.data.html : undefined;
      const text =
        typeof mail.data.text === 'string' ? mail.data.text : undefined;

      if (recipients.length === 0) {
        callback(new Error('Resend transport: missing recipient email'), {});
        return;
      }

      const formattedFrom = sender.name
        ? `${sender.name} <${sender.email}>`
        : sender.email;

      const payload: Record<string, unknown> = {
        from: formattedFrom,
        to: recipients,
        subject,
        ...(html ? { html } : {}),
        ...(text ? { text } : {}),
      };

      axios
        .post<{ id?: string }>('https://api.resend.com/emails', payload, {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        })
        .then((res) => {
          callback(null, {
            envelope: mail.message.getEnvelope(),
            messageId: res.data?.id || `resend-${Date.now()}`,
            accepted: recipients,
            rejected: [],
            pending: [],
            response: '200 Resend HTTPS API',
          });
        })
        .catch((err: unknown) => {
          const msg = extractAxiosErrorMessage(err);
          mailLogger.error(`Resend HTTPS send failed: ${msg}`);
          callback(new Error(`Resend HTTPS send failed: ${msg}`), {});
        });
    },
  };
}

export function createMailerOptions(
  env: NodeJS.ProcessEnv = process.env,
): MailerOptions {
  const fromName = (env.MAIL_FROM_NAME || 'SwiftPath Logistics').trim();
  const fromEmail = (
    env.MAIL_FROM_EMAIL ||
    env.MAIL_USER ||
    'noreply@swiftpath-app.xyz'
  ).trim();
  const fallbackFrom: ParsedEmailAddress = { name: fromName, email: fromEmail };
  const defaults = {
    from: `"${fromName}" <${fromEmail}>`,
  };

  const brevoKey = env.BREVO_API_KEY?.trim();
  if (brevoKey) {
    mailLogger.log('Active mail transport: Brevo HTTPS API (port 443)');
    return {
      transport: createBrevoHttpsTransport(brevoKey, fallbackFrom),
      defaults,
    } as MailerOptions;
  }

  const resendKey = env.RESEND_API_KEY?.trim();
  if (resendKey) {
    mailLogger.log('Active mail transport: Resend HTTPS API (port 443)');
    return {
      transport: createResendHttpsTransport(resendKey, fallbackFrom),
      defaults,
    } as MailerOptions;
  }

  const port = Number(env.MAIL_PORT) || 465;
  mailLogger.log(
    `Active mail transport: SMTP (${env.MAIL_HOST || 'unset'}:${port})`,
  );
  return {
    transport: {
      host: env.MAIL_HOST,
      port,
      secure: port === 465,
      auth: {
        user: env.MAIL_USER,
        pass: env.MAIL_PASS,
      },
    },
    defaults,
  };
}
