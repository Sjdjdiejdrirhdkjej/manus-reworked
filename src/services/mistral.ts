import { sandboxService } from './sandboxService';
import type { ProcessMessage } from '@e2b/sdk';

export type ChatMode = 'chat' | 'cua' | 'high-effort';

export async function getChatResponse(message: string): Promise<string> {
  const session = await sandboxService.getSession();
  const exec = await session.process.start({
    cmd: `my-agent "${message}"`, // This assumes you have an agent script that can take a message
    onStdout: (data: ProcessMessage) => console.log('Agent:', data.line),
  });
  await exec.wait;

  if (exec.output.stderr) {
    return `Error: ${exec.output.stderr}`;
  }
  return exec.output.stdout;
}
