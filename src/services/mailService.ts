import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';

/**
 * Envio de e-mails via SMTP (Gmail, Zoho, Brevo, SES...).
 * Variáveis: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM.
 * Sem SMTP configurado (ambiente de desenvolvimento), o e-mail é
 * apenas impresso no console — útil para testar os códigos localmente.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter | null {
    if (this.transporter) return this.transporter;
    const host = process.env.SMTP_HOST;
    if (!host) return null;

    const port = Number(process.env.SMTP_PORT ?? 587);
    this.transporter = createTransport({
      host,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
    return this.transporter;
  }

  async send(to: string, subject: string, html: string, text: string) {
    const transporter = this.getTransporter();
    if (!transporter) {
      if (process.env.NODE_ENV === 'production') {
        this.logger.error(
          `SMTP não configurado: e-mail "${subject}" para ${to} não foi enviado.`,
        );
        return;
      }
      this.logger.warn(
        `SMTP não configurado — e-mail para ${to}\nAssunto: ${subject}\n${text}`,
      );
      return;
    }

    await transporter.sendMail({
      from: process.env.MAIL_FROM ?? `Vozes do Verbo <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      text,
    });
  }

  sendVerificationCode(to: string, name: string, code: string) {
    return this.send(
      to,
      `${code} é o seu código de confirmação — Vozes do Verbo`,
      codeTemplate({
        name,
        title: 'Confirme seu e-mail',
        intro:
          'Que alegria ter você no Vozes do Verbo! Use o código abaixo para confirmar seu e-mail e ativar sua conta.',
        code,
      }),
      `Olá, ${name}! Seu código de confirmação do Vozes do Verbo é ${code}. Ele vale por 15 minutos.`,
    );
  }

  sendPasswordResetCode(to: string, name: string, code: string) {
    return this.send(
      to,
      `${code} é o seu código para redefinir a senha — Vozes do Verbo`,
      codeTemplate({
        name,
        title: 'Redefinição de senha',
        intro:
          'Recebemos um pedido para redefinir a senha da sua conta. Use o código abaixo para criar uma nova senha.',
        code,
        footer:
          'Se você não fez esse pedido, ignore este e-mail: sua senha continua a mesma.',
      }),
      `Olá, ${name}! Seu código para redefinir a senha do Vozes do Verbo é ${code}. Ele vale por 15 minutos. Se não foi você, ignore este e-mail.`,
    );
  }
}

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ] as string,
  );

function codeTemplate({
  name,
  title,
  intro,
  code,
  footer = 'Se você não criou uma conta, pode ignorar este e-mail.',
}: {
  name: string;
  title: string;
  intro: string;
  code: string;
  footer?: string;
}) {
  return `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;padding:0;background:#F8F4EE;font-family:Arial,Helvetica,sans-serif;color:#2B2018">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F8F4EE;padding:32px 12px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden">
          <tr><td style="background:#1E130B;padding:28px 32px;text-align:center">
            <div style="font-family:Georgia,serif;font-size:22px;letter-spacing:2px;color:#ffffff">VOZES DO VERBO</div>
            <div style="font-size:11px;letter-spacing:3px;color:#E0C38E;margin-top:6px">VERBO ENCARNADO</div>
          </td></tr>
          <tr><td style="padding:32px">
            <h1 style="font-family:Georgia,serif;font-size:22px;margin:0 0 12px">${escapeHtml(title)}</h1>
            <p style="margin:0 0 8px;line-height:1.6">Olá, ${escapeHtml(name)}!</p>
            <p style="margin:0 0 24px;line-height:1.6">${escapeHtml(intro)}</p>
            <div style="text-align:center;margin:0 0 24px">
              <span style="display:inline-block;font-size:34px;letter-spacing:10px;font-weight:bold;color:#E35B00;background:#FFF4EC;border-radius:14px;padding:14px 22px">${code}</span>
            </div>
            <p style="margin:0 0 8px;line-height:1.6;color:#6B5F56;font-size:14px">O código vale por 15 minutos.</p>
            <p style="margin:0;line-height:1.6;color:#6B5F56;font-size:14px">${escapeHtml(footer)}</p>
          </td></tr>
          <tr><td style="padding:20px 32px;border-top:1px solid #EFE6DA;color:#6B5F56;font-size:12px;text-align:center">
            Vozes do Verbo · Família Religiosa do Verbo Encarnado
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}
