/**
 * Built-in Tools for agents.
 */

import { Tool } from '../core/agent.js';

/**
 * Create a tool that searches the web
 */
export function createSearchTool(config: {
  name?: string;
  description?: string;
  searchFunction: (query: string) => Promise<string>;
}): Tool {
  return {
    name: config.name ?? 'search',
    description: config.description ?? 'Search the web for information',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The search query' },
      },
      required: ['query'],
    },
    execute: async (params) => {
      return config.searchFunction(params.query as string);
    },
  };
}

/**
 * Create a calculator tool
 */
export function createCalculatorTool(): Tool {
  return {
    name: 'calculator',
    description: 'Evaluate a mathematical expression',
    parameters: {
      type: 'object',
      properties: {
        expression: { 
          type: 'string', 
          description: 'Mathematical expression to evaluate (e.g., "2 + 2", "Math.sqrt(16)")' 
        },
      },
      required: ['expression'],
    },
    execute: (params) => {
      try {
        // Safe evaluation - only allow numbers and math operators
        const expr = String(params.expression);
        if (!/^[\d+\-*/().\s]+$/.test(expr)) {
          return 'Error: Invalid characters in expression';
        }
        const result = Function(`"use strict"; return (${expr})`)();
        return String(result);
      } catch {
        return 'Error: Invalid expression';
      }
    },
  };
}

/**
 * Create a tool that gets current time
 */
export function createTimeTool(): Tool {
  return {
    name: 'get_time',
    description: 'Get the current date and time',
    parameters: {
      type: 'object',
      properties: {},
      required: [],
    },
    execute: () => {
      return new Date().toISOString();
    },
  };
}

/**
 * Create a tool that reads a URL
 */
export function createURLFetchTool(config: {
  name?: string;
  fetchFunction?: (url: string) => Promise<string>;
}): Tool {
  return {
    name: config.name ?? 'fetch_url',
    description: 'Fetch and extract text content from a URL',
    parameters: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'URL to fetch' },
      },
      required: ['url'],
    },
    execute: async (params) => {
      const url = params.url as string;
      
      if (config.fetchFunction) {
        return config.fetchFunction(url);
      }
      
      // Default implementation using fetch
      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': 'agent-sdk/1.0' }
        });
        
        if (!response.ok) {
          return `Error: HTTP ${response.status}`;
        }
        
        const text = await response.text();
        // Simple extraction - in production use proper HTML parsing
        return text.slice(0, 2000);
      } catch (error) {
        return `Error: ${error instanceof Error ? error.message : String(error)}`;
      }
    },
  };
}

/**
 * Tool collection - manage multiple tools
 */
export class ToolCollection {
  private tools: Map<string, Tool> = new Map();

  constructor(tools: Tool[] = []) {
    for (const tool of tools) {
      this.tools.set(tool.name, tool);
    }
  }

  add(tool: Tool): this {
    this.tools.set(tool.name, tool);
    return this;
  }

  remove(name: string): this {
    this.tools.delete(name);
    return this;
  }

  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  has(name: string): boolean {
    return this.tools.has(name);
  }

  list(): Tool[] {
    return Array.from(this.tools.values());
  }

  get length(): number {
    return this.tools.size;
  }

  /**
   * Execute a tool by name
   */
  async execute(name: string, params: Record<string, unknown>): Promise<{ success: boolean; result?: string; error?: string }> {
    const tool = this.tools.get(name);
    
    if (!tool) {
      return { success: false, error: `Tool '${name}' not found` };
    }

    try {
      const result = await tool.execute(params);
      return { success: true, result };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }
}
