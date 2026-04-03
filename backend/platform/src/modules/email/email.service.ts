import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private resend: Resend | null = null;
  private readonly from: string;

  constructor(private config: ConfigService) {
    const apiKey = this.config.get('RESEND_API_KEY');
    if (apiKey) {
      this.resend = new Resend(apiKey);
    } else {
      this.logger.warn('RESEND_API_KEY not configured — emails disabled');
    }
    this.from =
      this.config.get('EMAIL_FROM') || 'Chatiro <noreply@chatiro.com>';
  }

  async sendNewLeadNotification(
    ownerEmail: string,
    tenantName: string,
    lead: { name?: string; phone?: string; email?: string; interest?: string },
  ) {
    await this.send({
      to: ownerEmail,
      subject: `Nuevo lead capturado — ${tenantName}`,
      html: `
        <h2>Nuevo lead capturado por tu bot</h2>
        <p><strong>Negocio:</strong> ${tenantName}</p>
        <table style="border-collapse:collapse;margin:16px 0">
          <tr><td style="padding:4px 12px 4px 0;color:#666">Nombre:</td><td>${lead.name || '—'}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#666">Telefono:</td><td>${lead.phone || '—'}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#666">Email:</td><td>${lead.email || '—'}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#666">Interes:</td><td>${lead.interest || '—'}</td></tr>
        </table>
        <p style="color:#888;font-size:12px">Enviado por Chatiro</p>
      `,
    });
  }

  async sendNewAppointmentNotification(
    ownerEmail: string,
    tenantName: string,
    appointment: {
      name: string;
      date?: string;
      time?: string;
      service?: string;
      phone?: string;
    },
  ) {
    await this.send({
      to: ownerEmail,
      subject: `Nueva cita solicitada — ${tenantName}`,
      html: `
        <h2>Nueva solicitud de cita</h2>
        <p><strong>Negocio:</strong> ${tenantName}</p>
        <table style="border-collapse:collapse;margin:16px 0">
          <tr><td style="padding:4px 12px 4px 0;color:#666">Cliente:</td><td>${appointment.name}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#666">Fecha:</td><td>${appointment.date || '—'}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#666">Hora:</td><td>${appointment.time || '—'}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#666">Servicio:</td><td>${appointment.service || '—'}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#666">Telefono:</td><td>${appointment.phone || '—'}</td></tr>
        </table>
        <p style="color:#888;font-size:12px">Enviado por Chatiro</p>
      `,
    });
  }

  async sendUsageLimitAlert(
    ownerEmail: string,
    tenantName: string,
    usedPercent: number,
    used: number,
    limit: number,
  ) {
    const isExhausted = usedPercent >= 100;
    await this.send({
      to: ownerEmail,
      subject: isExhausted
        ? `Limite de mensajes alcanzado — ${tenantName}`
        : `Alerta de uso: ${usedPercent}% — ${tenantName}`,
      html: `
        <h2>${isExhausted ? 'Has alcanzado el limite de mensajes' : `Alerta de uso: ${usedPercent}%`}</h2>
        <p><strong>Negocio:</strong> ${tenantName}</p>
        <p>Has usado <strong>${used}</strong> de <strong>${limit}</strong> mensajes este mes.</p>
        ${isExhausted ? '<p style="color:red">Tu bot dejara de responder hasta el proximo mes o hasta que amplies tu plan.</p>' : '<p>Considera ampliar tu plan si necesitas mas mensajes.</p>'}
        <p style="color:#888;font-size:12px">Enviado por Chatiro</p>
      `,
    });
  }

  private async send(params: { to: string; subject: string; html: string }) {
    if (!this.resend) {
      this.logger.debug(
        `Email skipped (no API key): ${params.subject} -> ${params.to}`,
      );
      return;
    }

    try {
      await this.resend.emails.send({
        from: this.from,
        to: params.to,
        subject: params.subject,
        html: params.html,
      });
      this.logger.log(`Email sent: ${params.subject} -> ${params.to}`);
    } catch (err) {
      this.logger.error(`Email send failed: ${params.subject}`, err);
    }
  }
}
