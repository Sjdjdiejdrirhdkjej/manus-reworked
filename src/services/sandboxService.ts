import Session from '@e2b/sdk';

class SandboxService {
  private session: Session | null = null;

  async getSession(): Promise<Session> {
    if (!this.session) {
      this.session = await Session.create({
        id: 'my-sandbox',
        apiKey: import.meta.env.VITE_E2B_API_KEY,
      });

      const agentScript = `#!/bin/bash
echo "Received message: $1"`;

      await this.session.filesystem.write('/usr/bin/my-agent', agentScript);
      await this.session.process.start({ cmd: 'chmod +x /usr/bin/my-agent' });

    }
    return this.session;
  }

  async closeSession(): Promise<void> {
    if (this.session) {
      await this.session.close();
      this.session = null;
    }
  }
}

export const sandboxService = new SandboxService();
