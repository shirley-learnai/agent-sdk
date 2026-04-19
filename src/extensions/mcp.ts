/**
 * MCP (Model Context Protocol) Client for TypeScript.
 * 
 * Allows agents to use tools from MCP-compatible servers.
 */

import { Tool } from '../core/agent.js';

export interface MCPServerConfig {
  /** Display name for this server */
  name: string;
  /** Command to start the server (e.g., "npx", "node") */
  command: string;
  /** Arguments to pass to the command */
  args?: string[];
  /** Environment variables */
  env?: Record<string, string>;
}

interface MCPRequest {
  jsonrpc: '2.0';
  id: number | string;
  method: string;
  params?: Record<string, unknown>;
}

interface MCPResponse {
  jsonrpc: '2.0';
  id: number | string;
  result?: unknown;
  error?: {
    code: number;
    message: string;
  };
}

/**
 * MCP Client - connects to MCP servers and exposes their tools.
 */
export class MCPClient {
  private config: MCPServerConfig;
  private process?: import('child_process').ChildProcess;
  private requestId = 0;
  private pendingRequests = new Map<number | string, {
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
  }>();
  private initialized = false;
  private capabilities: Record<string, unknown> = {};

  constructor(config: MCPServerConfig) {
    this.config = {
      args: [],
      env: {},
      ...config,
    };
  }

  /**
   * Start the MCP server process
   */
  async start(): Promise<void> {
    if (this.initialized) return;

    const { spawn } = await import('child_process');
    
    this.process = spawn(this.config.command, this.config.args ?? [], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, ...this.config.env },
    });

    // Handle process events
    this.process.on('error', (err) => {
      console.error(`MCP server error: ${err.message}`);
    });

    this.process.on('exit', (code) => {
      if (code !== 0) {
        console.error(`MCP server exited with code ${code}`);
      }
    });

    // Read responses
    this.process.stdout?.on('data', (data: Buffer) => {
      const lines = data.toString().split('\n').filter(Boolean);
      for (const line of lines) {
        try {
          const response = JSON.parse(line) as MCPResponse;
          const pending = this.pendingRequests.get(response.id);
          if (pending) {
            if ('result' in response) {
              pending.resolve(response.result);
            } else if (response.error) {
              pending.reject(new Error(response.error.message));
            }
            this.pendingRequests.delete(response.id);
          }
        } catch {
          // Ignore parse errors
        }
      }
    });

    // Initialize
    const response = await this.sendRequest({
      method: 'initialize',
      params: {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'agent-sdk', version: '0.1.0' },
      },
    });

    this.capabilities = (response as { capabilities?: Record<string, unknown> })?.capabilities ?? {};
    this.initialized = true;
  }

  /**
   * Stop the MCP server
   */
  stop(): void {
    if (this.process) {
      this.process.terminate();
      this.process = undefined;
      this.initialized = false;
    }
  }

  /**
   * Send a request to the MCP server
   */
  private sendRequest(request: Omit<MCPRequest, 'id'>): Promise<unknown> {
    return new Promise((resolve, reject) => {
      if (!this.process?.stdin) {
        reject(new Error('MCP server not running'));
        return;
      }

      const id = ++this.requestId;
      const fullRequest: MCPRequest = { ...request, id };
      
      this.pendingRequests.set(id, { resolve, reject });
      this.process.stdin.write(JSON.stringify(fullRequest) + '\n');
    });
  }

  /**
   * List available tools from the MCP server
   */
  async listTools(): Promise<Tool[]> {
    if (!this.initialized) {
      await this.start();
    }

    const response = await this.sendRequest({
      method: 'tools/list',
    }) as { tools?: Array<{
      name: string;
      description?: string;
      inputSchema?: Record<string, unknown>;
    }> };

    return (response.tools ?? []).map((t) => ({
      name: t.name,
      description: t.description ?? '',
      parameters: t.inputSchema ?? { type: 'object', properties: {} },
      execute: async (params: Record<string, unknown>) => {
        const result = await this.sendRequest({
          method: 'tools/call',
          params: { name: t.name, arguments: params },
        }) as { content?: Array<{ type: string; text?: string }> };
        
        return result.content?.[0]?.text ?? 'No result';
      },
    }));
  }

  /**
   * Call a specific tool
   */
  async callTool(name: string, args: Record<string, unknown>): Promise<string> {
    if (!this.initialized) {
      await this.start();
    }

    const result = await this.sendRequest({
      method: 'tools/call',
      params: { name, arguments: args },
    }) as { content?: Array<{ type: string; text?: string }> };

    return result.content?.[0]?.text ?? 'No result';
  }

  get isRunning(): boolean {
    return this.process !== undefined && this.initialized;
  }
}

/**
 * MCP Multi-client - manage multiple MCP server connections
 */
export class MCPMultiClient {
  private clients = new Map<string, MCPClient>();

  constructor(servers: MCPServerConfig[]) {
    for (const server of servers) {
      this.clients.set(server.name, new MCPClient(server));
    }
  }

  /**
   * Start all servers
   */
  async startAll(): Promise<void> {
    await Promise.all(
      Array.from(this.clients.values()).map(c => c.start())
    );
  }

  /**
   * Stop all servers
   */
  stopAll(): void {
    for (const client of this.clients.values()) {
      client.stop();
    }
  }

  /**
   * Get tools from all servers
   */
  async getAllTools(): Promise<Tool[]> {
    const allTools: Tool[] = [];
    for (const client of this.clients.values()) {
      const tools = await client.listTools();
      allTools.push(...tools);
    }
    return allTools;
  }

  getClient(name: string): MCPClient | undefined {
    return this.clients.get(name);
  }

  get serverNames(): string[] {
    return Array.from(this.clients.keys());
  }
}
