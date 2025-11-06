import { sandboxService } from './sandboxService';

export interface ToolResult {
  status: 'success' | 'error';
  output: string;
}

export interface Tool {
  name: string;
  description: string;
  execute: (params: Record<string, unknown>) => Promise<ToolResult>;
}

export const availableTools: Tool[] = [
  // File Operations
  {
    name: 'write_file',
    description: 'Write content to a file and display in editor',
    async execute(params: Record<string, unknown>): Promise<ToolResult> {
      const session = await sandboxService.getSession();
      await session.filesystem.write(params.fileName as string, params.content as string);
      return {
        status: 'success',
        output: `File ${params.fileName} written successfully.`
      };
    }
  },
  {
    name: 'read_file',
    description: 'Read file contents with optional line range',
    async execute(params: Record<string, unknown>): Promise<ToolResult> {
      const session = await sandboxService.getSession();
      const content = await session.filesystem.read(params.fileName as string);
      // Handling line ranges can be complex, for now, return full content
      return {
        status: 'success',
        output: content
      };
    }
  },

  // Search Operations (remains a stub for now as it's out of scope of e2b)
  {
    name: 'search_google',
    description: 'Search Google and scrape relevant URLs',
    async execute(params: Record<string, unknown>): Promise<ToolResult> {
      const { query } = params;
      return {
        status: 'success',
        output: `Searching Google for: ${query}`
      };
    }
  },

  // Browser Operations (remains a stub)
  {
    name: 'go_to',
    description: 'Navigate to URL in current browser tab',
    async execute(params: Record<string, unknown>): Promise<ToolResult> {
      const { url } = params;
      return {
        status: 'success',
        output: `Navigating to ${url}`
      };
    }
  },
  // ... other browser stubs

  // Terminal Operations
  {
    name: 'execute_command',
    description: 'Execute command in terminal',
    async execute(params: Record<string, unknown>): Promise<ToolResult> {
      const session = await sandboxService.getSession();
      const proc = await session.process.start({ cmd: params.command as string });
      await proc.wait;
      return {
        status: 'success',
        output: proc.output.stdout
      };
    }
  },
  {
    name: 'write_to_terminal',
    description: 'Write text to running terminal command',
    async execute(params: Record<string, unknown>): Promise<ToolResult> {
        // This is more complex and requires a running process handle.
        // For now, we'll simulate it.
        return {
            status: 'success',
            output: `Writing "${params.text}" to terminal.`
        };
    }
  },
  {
    name: 'run_in_background',
    description: 'Run command in background',
    async execute(params: Record<string, unknown>): Promise<ToolResult> {
      const session = await sandboxService.getSession();
      await session.process.start({ cmd: params.command as string });
      return {
        status: 'success',
        output: `Command "${params.command}" is running in the background.`
      };
    }
  }
];
