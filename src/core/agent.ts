/**
 * Core Agent class for the Agent SDK.
 * 
 * @example
 * ```typescript
 * import { Agent } from 'agent-sdk';
 * 
 * const agent = new Agent({
 *   name: 'assistant',
 *   instructions: 'You are a helpful AI assistant.',
 *   model: 'gpt-4'
 * });
 * ```
 */

export interface AgentConfig {
  /** Unique name for the agent */
  name: string;
  /** System instructions defining the agent's role and behavior */
  instructions: string;
  /** LLM model to use (default: gpt-4) */
  model?: string;
  /** Sampling temperature (default: 0.7) */
  temperature?: number;
  /** Maximum tokens in response */
  maxTokens?: number;
  /** Tool collection available to this agent */
  tools?: Tool[];
  /** Handoff configurations */
  handoffs?: Handoff[];
  /** Guardrail configurations */
  guardrails?: Guardrail[];
}

export interface Tool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  execute: (params: Record<string, unknown>) => Promise<string> | string;
}

export interface Handoff {
  name: string;
  description: string;
  agent: Agent;
}

export interface Guardrail {
  name: string;
  check: (input: string) => Promise<GuardrailResult> | GuardrailResult;
}

export interface GuardrailResult {
  passed: boolean;
  message?: string;
}

export interface Message {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  name?: string;
}

export interface RunResult {
  output: string;
  agentName: string;
  success: boolean;
  error?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * Agent class - the core building block of the SDK.
 * 
 * Agents have instructions, can use tools, and can hand off to other agents.
 */
export class Agent {
  public readonly name: string;
  public readonly instructions: string;
  public readonly model: string;
  public readonly temperature: number;
  public readonly maxTokens?: number;
  public tools: Tool[];
  public handoffs: Handoff[];
  public guardrails: Guardrail[];

  constructor(config: AgentConfig) {
    if (!config.name || !config.instructions) {
      throw new Error('Agent name and instructions are required');
    }

    this.name = config.name;
    this.instructions = config.instructions;
    this.model = config.model ?? 'gpt-4';
    this.temperature = config.temperature ?? 0.7;
    this.maxTokens = config.maxTokens;
    this.tools = config.tools ?? [];
    this.handoffs = config.handoffs ?? [];
    this.guardrails = config.guardrails ?? [];
  }

  /**
   * Add a tool to this agent
   */
  addTool(tool: Tool): this {
    this.tools.push(tool);
    return this;
  }

  /**
   * Remove a tool from this agent
   */
  removeTool(name: string): this {
    this.tools = this.tools.filter(t => t.name !== name);
    return this;
  }

  /**
   * Add a handoff to another agent
   */
  addHandoff(handoff: Handoff): this {
    this.handoffs.push(handoff);
    return this;
  }

  /**
   * Add a guardrail to this agent
   */
  addGuardrail(guardrail: Guardrail): this {
    this.guardrails.push(guardrail);
    return this;
  }

  /**
   * Get tool definitions in OpenAI format
   */
  getToolDefinitions(): Array<{
    type: 'function';
    function: {
      name: string;
      description: string;
      parameters: Record<string, unknown>;
    };
  }> {
    return this.tools.map(tool => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }

  /**
   * Get handoff definitions for the model to decide when to transfer
   */
  getHandoffDefinitions(): Array<{
    name: string;
    description: string;
  }> {
    return this.handoffs.map(h => ({
      name: h.name,
      description: h.description,
    }));
  }

  toString(): string {
    return `Agent(name=${this.name}, model=${this.model}, tools=${this.tools.length}, handoffs=${this.handoffs.length})`;
  }
}

export default Agent;
