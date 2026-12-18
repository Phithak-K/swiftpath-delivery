import axios from 'axios';
import {
  createBrevoHttpsTransport,
  createMailerOptions,
  createResendHttpsTransport,
  CustomMailMessage,
  CustomMailTransport,
  CustomSentInfo,
  normalizeRecipients,
  parseEmailAddress,
} from './https-mail.transport';

function makeMockMail(data: CustomMailMessage['data']): CustomMailMessage {
  return {
    data,
    message: {
      getEnvelope: () => ({
        from: 'noreply@swiftpath-app.xyz',
        to: ['driver@example.com'],
      }),
    },
  };
}

function sendAsync(
  transport: CustomMailTransport,
  mail: CustomMailMessage,
): Promise<CustomSentInfo> {
  return new Promise((resolve, reject) => {
    transport.send(mail, (err, info) => {
      if (err) {
        reject(err);
      } else {
        resolve(info);
      }
    });
  });
}

describe('HTTPS Mail Transport (Brevo / Resend / SMTP Fallback)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Address helpers', () => {
    it('parses quoted display name and angle-bracket email', () => {
      expect(
        parseEmailAddress('"SwiftPath Logistics" <sender@gmail.com>'),
      ).toEqual({
        name: 'SwiftPath Logistics',
        email: 'sender@gmail.com',
      });
    });

    it('normalizes comma-separated and object recipients without duplicates', () => {
      expect(
        normalizeRecipients([
          'a@example.com, "B" <b@example.com>',
          { name: 'A', address: 'a@example.com' },
        ]),
      ).toEqual(['a@example.com', 'b@example.com']);
    });
  });

  describe('createMailerOptions() selection priority', () => {
    it('selects Brevo HTTPS transport when BREVO_API_KEY is present (even if RESEND_API_KEY is also set)', () => {
      const opts = createMailerOptions({
        BREVO_API_KEY: 'xkeysib-test',
        RESEND_API_KEY: 're_test',
        MAIL_FROM_NAME: 'SwiftPath',
        MAIL_FROM_EMAIL: 'verified@gmail.com',
      });
      const transport = opts.transport as unknown as CustomMailTransport;
      expect(transport.name).toBe('BrevoHttpsTransport');
      expect(typeof transport.send).toBe('function');
    });

    it('selects Resend HTTPS transport when only RESEND_API_KEY is present', () => {
      const opts = createMailerOptions({
        RESEND_API_KEY: 're_test',
        MAIL_FROM_EMAIL: 'noreply@swiftpath-app.xyz',
      });
      const transport = opts.transport as unknown as CustomMailTransport;
      expect(transport.name).toBe('ResendHttpsTransport');
      expect(typeof transport.send).toBe('function');
    });

    it('falls back to SMTP config when no HTTPS API key is configured', () => {
      const opts465 = createMailerOptions({
        MAIL_HOST: 'smtp.gmail.com',
        MAIL_PORT: '465',
        MAIL_USER: 'user@gmail.com',
        MAIL_PASS: 'app-pass',
      });
      expect(opts465.transport).toEqual({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: { user: 'user@gmail.com', pass: 'app-pass' },
      });

      const opts587 = createMailerOptions({
        MAIL_HOST: 'smtp.gmail.com',
        MAIL_PORT: '587',
        MAIL_USER: 'user@gmail.com',
        MAIL_PASS: 'app-pass',
      });
      expect((opts587.transport as { secure?: boolean }).secure).toBe(false);
    });
  });

  describe('BrevoHttpsTransport.send()', () => {
    it('posts formatted JSON payload to Brevo v3 HTTPS API', async () => {
      const postSpy = jest.spyOn(axios, 'post').mockResolvedValue({
        data: { messageId: '<brevo-123>' },
      });

      const transport = createBrevoHttpsTransport('xkeysib-secret', {
        name: 'SwiftPath Logistics',
        email: 'sender@gmail.com',
      });

      const info = await sendAsync(
        transport,
        makeMockMail({
          from: '"SwiftPath Logistics" <sender@gmail.com>',
          to: 'driver@example.com',
          subject: 'รหัสยืนยันสำหรับ SwiftPath',
          html: '<p>OTP: 123456</p>',
        }),
      );

      expect(postSpy).toHaveBeenCalledTimes(1);
      const [url, body, config] = postSpy.mock.calls[0];
      expect(url).toBe('https://api.brevo.com/v3/smtp/email');
      expect(body).toEqual({
        sender: { name: 'SwiftPath Logistics', email: 'sender@gmail.com' },
        to: [{ email: 'driver@example.com' }],
        subject: 'รหัสยืนยันสำหรับ SwiftPath',
        htmlContent: '<p>OTP: 123456</p>',
      });
      expect(config?.timeout).toBe(10000);
      expect((config?.headers as Record<string, string>)['api-key']).toBe(
        'xkeysib-secret',
      );
      expect(info.messageId).toBe('<brevo-123>');
    });

    it('surfaces clear error when Brevo API rejects request', async () => {
      jest.spyOn(axios, 'post').mockRejectedValue(new Error('Invalid API key'));

      const transport = createBrevoHttpsTransport('bad-key', {
        name: 'SwiftPath',
        email: 'sender@gmail.com',
      });

      await expect(
        sendAsync(
          transport,
          makeMockMail({
            to: 'driver@example.com',
            subject: 'Test',
            html: '<p>Hi</p>',
          }),
        ),
      ).rejects.toThrow('Brevo HTTPS send failed');
    });
  });

  describe('ResendHttpsTransport.send()', () => {
    it('posts formatted JSON payload to Resend HTTPS API', async () => {
      const postSpy = jest.spyOn(axios, 'post').mockResolvedValue({
        data: { id: 're_msg_001' },
      });

      const transport = createResendHttpsTransport('re_live_key', {
        name: 'SwiftPath Logistics',
        email: 'noreply@swiftpath-app.xyz',
      });

      const info = await sendAsync(
        transport,
        makeMockMail({
          to: 'driver@example.com',
          subject: 'รหัสรีเซ็ตรหัสผ่าน',
          html: '<p>Reset</p>',
        }),
      );

      expect(postSpy).toHaveBeenCalledTimes(1);
      const [url, body, config] = postSpy.mock.calls[0];
      expect(url).toBe('https://api.resend.com/emails');
      expect(body).toEqual({
        from: 'SwiftPath Logistics <noreply@swiftpath-app.xyz>',
        to: ['driver@example.com'],
        subject: 'รหัสรีเซ็ตรหัสผ่าน',
        html: '<p>Reset</p>',
      });
      expect(config?.timeout).toBe(10000);
      expect((config?.headers as Record<string, string>).Authorization).toBe(
        'Bearer re_live_key',
      );
      expect(info.messageId).toBe('re_msg_001');
    });
  });
});
