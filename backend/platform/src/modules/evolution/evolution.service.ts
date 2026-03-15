import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface EvolutionInstance {
  instanceName: string;
  status: string;
}

interface EvolutionQR {
  pairingCode: string | null;
  code: string;
  base64: string;
  count: number;
}

@Injectable()
export class EvolutionService {
  private readonly logger = new Logger(EvolutionService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(private config: ConfigService) {
    this.baseUrl = this.config.getOrThrow('EVOLUTION_API_URL');
    this.apiKey = this.config.getOrThrow('EVOLUTION_API_KEY');
  }

  private async request<T>(
    method: string,
    path: string,
    body?: any,
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    this.logger.debug(`${method} ${url}`);

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        apikey: this.apiKey,
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const text = await res.text();
      this.logger.error(`Evolution API error ${res.status}: ${text}`);
      throw new Error(`Evolution API ${res.status}: ${text}`);
    }

    return res.json() as Promise<T>;
  }

  async createInstance(
    instanceName: string,
    webhookUrl: string,
  ): Promise<EvolutionInstance> {
    return this.request('POST', '/instance/create', {
      instanceName,
      integration: 'WHATSAPP-BAILEYS',
      qrcode: true,
      webhook: {
        url: webhookUrl,
        enabled: true,
        webhookByEvents: true,
        events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE'],
      },
    });
  }

  async getQrCode(instanceName: string): Promise<EvolutionQR> {
    return this.request('GET', `/instance/connect/${instanceName}`);
  }

  async getConnectionState(
    instanceName: string,
  ): Promise<{ state: string; statusReason?: number }> {
    const result = await this.request<{ instance: { state: string; statusReason?: number } }>(
      'GET',
      `/instance/connectionState/${instanceName}`,
    );
    return result.instance;
  }

  async fetchInstance(
    instanceName: string,
  ): Promise<any> {
    return this.request(
      'GET',
      `/instance/fetchInstances?instanceName=${instanceName}`,
    );
  }

  async sendText(
    instanceName: string,
    to: string,
    text: string,
  ): Promise<any> {
    return this.request('POST', `/message/sendText/${instanceName}`, {
      number: to,
      text,
    });
  }

  async logoutInstance(instanceName: string): Promise<void> {
    await this.request('DELETE', `/instance/logout/${instanceName}`);
  }

  async deleteInstance(instanceName: string): Promise<void> {
    await this.request('DELETE', `/instance/delete/${instanceName}`);
  }
}
