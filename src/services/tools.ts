import * as e2b from './e2b';

export interface ToolResult {
  status: 'success' | 'error';
  output: string;
}

export interface Tool {
  name: string;
  description: string;
  execute: (params: Record<string, any>) => Promise<ToolResult>;
}

export const availableTools: Tool[] = [
  // File Operations
  {
    name: 'write_file',
    description: 'Write content to a file in the E2B sandbox',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      try {
        const { fileName, content } = params;
        const result = await e2b.writeFile(fileName, content);
        return {
          status: result.success ? 'success' : 'error',
          output: result.message + `\n\nFile: ${fileName}\nSize: ${content.length} bytes`
        };
      } catch (error) {
        return {
          status: 'error',
          output: `Failed to write file: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
      }
    }
  },
  {
    name: 'read_file',
    description: 'Read file contents from the E2B sandbox',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      try {
        const { fileName, lineStart, lineEnd } = params;
        const result = await e2b.readFile(fileName);
        
        if (!result.success || !result.content) {
          return {
            status: 'error',
            output: result.message
          };
        }

        let content = result.content;
        
        // Handle line range if specified
        if (lineStart !== undefined) {
          const lines = content.split('\n');
          const start = parseInt(lineStart, 10);
          const end = lineEnd !== undefined ? parseInt(lineEnd, 10) : lines.length;
          content = lines.slice(start, end).join('\n');
        }

        return {
          status: 'success',
          output: `File: ${fileName}\n\n${content}`
        };
      } catch (error) {
        return {
          status: 'error',
          output: `Failed to read file: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
      }
    }
  },
  {
    name: 'list_files',
    description: 'List files in a directory',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      try {
        const { path = '.' } = params;
        const result = await e2b.listFiles(path);
        
        if (!result.success || !result.files) {
          return {
            status: 'error',
            output: result.message
          };
        }

        return {
          status: 'success',
          output: `Files in ${path}:\n${result.files.join('\n')}`
        };
      } catch (error) {
        return {
          status: 'error',
          output: `Failed to list files: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
      }
    }
  },

  // Terminal Operations
  {
    name: 'execute_command',
    description: 'Execute command in E2B sandbox terminal',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      try {
        const { command } = params;
        const result = await e2b.executeCommand(command);
        
        let output = `Command: ${command}\n`;
        output += `Exit Code: ${result.exitCode ?? 'N/A'}\n\n`;
        
        if (result.stdout) {
          output += `STDOUT:\n${result.stdout}\n`;
        }
        
        if (result.stderr) {
          output += `STDERR:\n${result.stderr}\n`;
        }
        
        if (!result.success) {
          output += `\nError: ${result.message}`;
        }

        return {
          status: result.success ? 'success' : 'error',
          output
        };
      } catch (error) {
        return {
          status: 'error',
          output: `Failed to execute command: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
      }
    }
  },
  {
    name: 'run_in_background',
    description: 'Run command in background (same as execute_command in E2B)',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      try {
        const { command } = params;
        // For now, we'll execute normally. In a full implementation,
        // you might want to track background processes differently
        const result = await e2b.executeCommand(command, 5000); // Shorter timeout for background
        
        return {
          status: 'success',
          output: `Started background command: ${command}\n${result.message}`
        };
      } catch (error) {
        return {
          status: 'error',
          output: `Failed to run command in background: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
      }
    }
  },
  {
    name: 'install_package',
    description: 'Install a package (npm or pip)',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      try {
        const { packageName, manager = 'npm' } = params;
        const result = await e2b.installPackage(packageName, manager);
        
        return {
          status: result.success ? 'success' : 'error',
          output: result.message
        };
      } catch (error) {
        return {
          status: 'error',
          output: `Failed to install package: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
      }
    }
  },
  {
    name: 'execute_code',
    description: 'Execute Python, JavaScript, or Bash code in the sandbox',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      try {
        const { code, language = 'python' } = params;
        const result = await e2b.executeCode(code, language);
        
        let output = `Executed ${language} code:\n\n`;
        
        if (result.logs.stdout.length > 0) {
          output += `STDOUT:\n${result.logs.stdout.join('\n')}\n\n`;
        }
        
        if (result.logs.stderr.length > 0) {
          output += `STDERR:\n${result.logs.stderr.join('\n')}\n\n`;
        }
        
        if (result.results.length > 0) {
          output += `Results:\n${JSON.stringify(result.results, null, 2)}\n\n`;
        }
        
        if (result.error) {
          output += `Error: ${result.error}`;
        }

        return {
          status: result.success ? 'success' : 'error',
          output
        };
      } catch (error) {
        return {
          status: 'error',
          output: `Failed to execute code: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
      }
    }
  },

  // Sandbox Management
  {
    name: 'reset_sandbox',
    description: 'Reset the E2B sandbox (close and create new)',
    async execute(): Promise<ToolResult> {
      try {
        await e2b.resetSandbox();
        return {
          status: 'success',
          output: 'Sandbox reset successfully'
        };
      } catch (error) {
        return {
          status: 'error',
          output: `Failed to reset sandbox: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
      }
    }
  },
  {
    name: 'close_sandbox',
    description: 'Close the E2B sandbox',
    async execute(): Promise<ToolResult> {
      try {
        await e2b.closeSandbox();
        return {
          status: 'success',
          output: 'Sandbox closed successfully'
        };
      } catch (error) {
        return {
          status: 'error',
          output: `Failed to close sandbox: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
      }
    }
  },

  // Legacy browser/search operations (kept for compatibility but not E2B-powered)
  {
    name: 'search_google',
    description: 'Search Google (simulated)',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      const { query } = params;
      return {
        status: 'success',
        output: `Searching Google for: ${query}\n\nNote: This is a simulated search. For real web browsing, consider integrating a web scraping service.`
      };
    }
  },
  {
    name: 'go_to',
    description: 'Navigate to URL (simulated)',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      const { url } = params;
      return {
        status: 'success',
        output: `Navigating to ${url}\n\nNote: This is simulated. For real web browsing, consider integrating Playwright or Puppeteer.`
      };
    }
  },
  {
    name: 'click',
    description: 'Click element (simulated)',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      const { index } = params;
      return {
        status: 'success',
        output: `Clicking element at index ${index}\n\nNote: This is simulated.`
      };
    }
  },
  {
    name: 'scroll_down',
    description: 'Scroll down (simulated)',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      const { pixels } = params;
      return {
        status: 'success',
        output: `Scrolling down ${pixels} pixels\n\nNote: This is simulated.`
      };
    }
  },
  {
    name: 'scroll_up',
    description: 'Scroll up (simulated)',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      const { pixels } = params;
      return {
        status: 'success',
        output: `Scrolling up ${pixels} pixels\n\nNote: This is simulated.`
      };
    }
  },
  {
    name: 'press_key',
    description: 'Press key (simulated)',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      const { key } = params;
      return {
        status: 'success',
        output: `Pressing key: ${key}\n\nNote: This is simulated.`
      };
    }
  },
  {
    name: 'switch_tab',
    description: 'Switch tab (simulated)',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      const { tabIndex } = params;
      return {
        status: 'success',
        output: `Switching to tab ${tabIndex}\n\nNote: This is simulated.`
      };
    }
  },
  {
    name: 'new_tab',
    description: 'Open new tab (simulated)',
    async execute(): Promise<ToolResult> {
      return {
        status: 'success',
        output: 'Opening new tab\n\nNote: This is simulated.'
      };
    }
  },
  {
    name: 'write_to_terminal',
    description: 'Write to terminal (use execute_command instead)',
    async execute(params: Record<string, any>): Promise<ToolResult> {
      const { text } = params;
      return {
        status: 'success',
        output: `Writing to terminal: ${text}\n\nNote: For E2B, use execute_command instead.`
      };
    }
  }
];
