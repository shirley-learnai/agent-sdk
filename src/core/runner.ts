/**
 * Agent Runner - executes agents using AI providers.
 */

import { Agent, RunResult, Message, Tool } from './agent.js';

export interface RunnerConfig {
  /** API key for the AI provider */
  apiKey?: string;
  /** Base URL for the API (defaults to OpenAI) */
  baseURL?: string;
  /** Default model for all agents */
  defaultModel?: string;
}

export interface StreamEvent {
  type: 'chunk' | 'tool_call' | 'tool_result' | 'done' | 'error';
  delta?: string;
  toolName?: string;
  toolResult?: string;
  error?: string;
}

type StreamHandler = (event: StreamEvent) => void;

/**
 * AgentRunner - runs agents with AI providers.
 * 
 * Currently supports OpenAI-compatible APIs. 
 * Extend with Anthropic, Google AI, etc.
 */
export class AgentRunner {
  private apiKey: string;
  private baseURL: string;
  private defaultModel: string;

  constructor(config: RunnerConfig = {}) {
    this.apiKey = config.apiKey ?? process.env.OPENAI_API_KEY ?? '';
    this.baseURL = config.baseURL ?? 'https://api.openai.com/v1';
    this.defaultModel = config.defaultModel ?? 'gpt-4';
  }

  /**
   * Run an agent with a user prompt
   */
  async run(
    agent: Agent,
    prompt: string,
    options: {
      messages?: Message[];
      stream?: boolean;
      onStream?: StreamHandler;
    } = {}
  ): Promise<RunResult> {
    const { messages: existingMessages = [], stream = false, onStream } = options;

    // Build messages array
    const messages: Message[] = [
      { role: 'system', content: agent.instructions },
      ...existingMessages,
      { role: 'user', content: prompt },
    ];

    try {
      if (stream) {
        return await this.runStreaming(agent, messages, onStream);
      }

      return await this.runBasic(agent, messages);
    } catch (error) {
      return {
        output: '',
        agentName: agent.name,
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Run with streaming response
   */
  private async runStreaming(
    agent: Agent,
    messages: Message[],
    onStream?: StreamHandler
  ): Promise<RunResult> {
    // For now, fall back to basic run if streaming not fully implemented
    // In production, this would use the AI SDK's streaming capabilities
    if (onStream) {
      onStream({ type: 'chunk', delta: '' });
      onStream({ type: 'done' });
    }

    return this.runBasic(agent, messages);
  }

  /**
   * Basic non-streaming run
   */
  private async runBasic(agent: Agent, messages: Message[]): Promise<RunResult> {
    // Build request body for OpenAI-compatible API
    const body: Record<string, unknown> = {
      model: agent.model,
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
        ...(m.name ? { name: m.name } : {}),
      })),
      temperature: agent.temperature,
      ...(agent.maxTokens ? { max_tokens: agent.maxTokens } : {}),
    };

    // Add tools if agent has them
    if (agent.tools.length > 0) {
      body.tools = agent.getToolDefinitions();
    }

    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API error ${response.status}: ${errorText}`);
    }

    const data = await response.json() as {
      choices: Array<{
        message: { content: string | null; tool_calls?: Array<{
          id: string;
          function: { name: string; arguments: string };
        }> };
        finish_reason: string;
      }>;
      usage?: {
        prompt_tokens: number;
        completion_tokens: number;
        total_tokens: number;
      };
    };

    const choice = data.choices[0];
    let output = choice.message.content ?? '';

    // Handle tool calls
    if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
      const toolCalls = choice.message.tool_calls;
      
      // Execute tools and add results
      const toolResults: Message[] = [];
      
      for (const toolCall of toolCalls) {
        const toolName = toolCall.function.name;
        const args = JSON.parse(toolCall.function.arguments);
        
        const tool = agent.tools.find(t => t.name === toolName);
        
        if (tool) {
          try {
            const result = await tool.execute(args);
            toolResults.push({
              role: 'tool',
              content: result,
              name: toolName,
            });
          } catch (error) {
            toolResults.push({
              role: 'tool',
              content: `Error: ${error instanceof Error ? error.message : String(error)}`,
              name: toolName,
            });
          }
        }
      }

      // Continue conversation with tool results
      if (toolResults.length > 0) {
        const continuationMessages = [
          ...messages,
          choice.message as Message,
          ...toolResults,
        ];

        return this.runBasic(agent, continuationMessages);
      }
    }

    return {
      output,
      agentName: agent.name,
      success: true,
      usage: data.usage ? {
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens,
      } : undefined,
    };
  }

  /**
   * Run multiple agents in parallel and return all results
   */
  async runParallel(
    agents: Agent[],
    prompt: string
  ): Promise<RunResult[]> {
    return Promise.all(agents.map(agent => this.run(agent, prompt)));
  }
}

export default AgentRunner;
