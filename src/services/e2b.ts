import { CodeInterpreter } from '@e2b/code-interpreter';

let sandboxInstance: CodeInterpreter | null = null;
let sandboxPromise: Promise<CodeInterpreter> | null = null;

const E2B_API_KEY = import.meta.env.VITE_E2B_API_KEY;

/**
 * Get or create a singleton E2B sandbox instance
 */
export async function getSandbox(): Promise<CodeInterpreter> {
  if (sandboxInstance) {
    return sandboxInstance;
  }

  if (sandboxPromise) {
    return sandboxPromise;
  }

  if (!E2B_API_KEY) {
    throw new Error('E2B API key is not configured. Please set VITE_E2B_API_KEY in your environment.');
  }

  sandboxPromise = CodeInterpreter.create({ apiKey: E2B_API_KEY })
    .then(sandbox => {
      sandboxInstance = sandbox;
      sandboxPromise = null;
      console.log('E2B sandbox created successfully');
      return sandbox;
    })
    .catch(error => {
      sandboxPromise = null;
      console.error('Failed to create E2B sandbox:', error);
      throw error;
    });

  return sandboxPromise;
}

/**
 * Close the current sandbox instance
 */
export async function closeSandbox(): Promise<void> {
  if (sandboxInstance) {
    try {
      await sandboxInstance.close();
      console.log('E2B sandbox closed successfully');
    } catch (error) {
      console.error('Error closing E2B sandbox:', error);
    } finally {
      sandboxInstance = null;
      sandboxPromise = null;
    }
  }
}

/**
 * Reset the sandbox by closing and creating a new one
 */
export async function resetSandbox(): Promise<CodeInterpreter> {
  await closeSandbox();
  return getSandbox();
}

/**
 * Check if sandbox is currently active
 */
export function isSandboxActive(): boolean {
  return sandboxInstance !== null;
}

/**
 * Execute code in the sandbox
 */
export async function executeCode(code: string, language: 'python' | 'javascript' | 'bash' = 'python') {
  const sandbox = await getSandbox();
  
  try {
    const execution = await sandbox.notebook.execCell(code);
    
    return {
      success: !execution.error,
      results: execution.results,
      logs: execution.logs,
      error: execution.error,
    };
  } catch (error) {
    return {
      success: false,
      results: [],
      logs: { stdout: [], stderr: [] },
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Write a file to the sandbox filesystem
 */
export async function writeFile(path: string, content: string): Promise<{ success: boolean; message: string }> {
  const sandbox = await getSandbox();
  
  try {
    await sandbox.files.write(path, content);
    return {
      success: true,
      message: `File written successfully: ${path}`,
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to write file: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Read a file from the sandbox filesystem
 */
export async function readFile(path: string): Promise<{ success: boolean; content?: string; message: string }> {
  const sandbox = await getSandbox();
  
  try {
    const content = await sandbox.files.read(path);
    return {
      success: true,
      content,
      message: `File read successfully: ${path}`,
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to read file: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * List files in a directory
 */
export async function listFiles(path: string = '.'): Promise<{ success: boolean; files?: string[]; message: string }> {
  const sandbox = await getSandbox();
  
  try {
    const files = await sandbox.files.list(path);
    return {
      success: true,
      files: files.map(f => f.name),
      message: `Listed ${files.length} files in ${path}`,
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to list files: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Execute a shell command in the sandbox
 */
export async function executeCommand(command: string, timeout: number = 30000): Promise<{ 
  success: boolean; 
  stdout?: string; 
  stderr?: string; 
  exitCode?: number;
  message: string;
}> {
  const sandbox = await getSandbox();
  
  try {
    const process = await sandbox.process.start({
      cmd: command,
    });

    // Wait for the process to finish with timeout
    const result = await Promise.race([
      process.wait(),
      new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Command timeout')), timeout)
      ),
    ]);

    return {
      success: result.exitCode === 0,
      stdout: result.stdout,
      stderr: result.stderr,
      exitCode: result.exitCode,
      message: result.exitCode === 0 ? 'Command executed successfully' : `Command failed with exit code ${result.exitCode}`,
    };
  } catch (error) {
    return {
      success: false,
      message: `Failed to execute command: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Install a package in the sandbox
 */
export async function installPackage(packageName: string, manager: 'npm' | 'pip' = 'npm'): Promise<{
  success: boolean;
  message: string;
}> {
  const command = manager === 'npm' 
    ? `npm install ${packageName}` 
    : `pip install ${packageName}`;
  
  const result = await executeCommand(command, 60000); // 60 second timeout for installations
  
  return {
    success: result.success,
    message: result.success 
      ? `Package ${packageName} installed successfully`
      : `Failed to install ${packageName}: ${result.message}`,
  };
}
