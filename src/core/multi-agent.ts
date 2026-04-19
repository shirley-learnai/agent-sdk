/**
 * Multi-Agent System - orchestrates multiple agents working together.
 */

import { Agent, RunResult } from './agent.js';
import { AgentRunner } from './runner.js';
import { ConversationMemory } from './memory.js';

export interface MultiAgentConfig {
  agents: Agent[];
  defaultAgent?: Agent;
  maxTurns?: number;
}

/**
 * MultiAgentSystem - coordinates multiple agents.
 * 
 * @example
 * ```typescript
 * const system = new MultiAgentSystem({
 *   agents: [researcher, writer, editor],
 *   maxTurns: 10
 * });
 * 
 * const result = await system.run("Write about AI");
 * ```
 */
export class MultiAgentSystem {
  private readonly agents: Agent[];
  private readonly defaultAgent: Agent;
  private readonly maxTurns: number;

  constructor(config: MultiAgentConfig) {
    if (config.agents.length === 0) {
      throw new Error('At least one agent is required');
    }

    this.agents = config.agents;
    this.defaultAgent = config.defaultAgent ?? config.agents[0];
    this.maxTurns = config.maxTurns ?? 10;
  }

  /**
   * Get an agent by name
   */
  getAgent(name: string): Agent | undefined {
    return this.agents.find(a => a.name === name);
  }

  /**
   * Run a task through the agent system
   */
  async run(
    prompt: string,
    initialAgent?: string,
    runner?: AgentRunner
  ): Promise<RunResult> {
    const agentRunner = runner ?? new AgentRunner();
    const agent = initialAgent ? this.getAgent(initialAgent) : this.defaultAgent;

    if (!agent) {
      return {
        output: '',
        agentName: initialAgent ?? this.defaultAgent.name,
        success: false,
        error: `Agent '${initialAgent}' not found`,
      };
    }

    // Simple implementation - just run the agent
    // In production, this would handle handoffs, memory, etc.
    const memory = new ConversationMemory();
    let currentAgent = agent;
    let turns = 0;

    while (turns < this.maxTurns) {
      const result = await agentRunner.run(agent, prompt);

      if (!result.success) {
        return result;
      }

      // Check for handoff
      // For now, just return the result
      return result;
    }

    return {
      output: '',
      agentName: currentAgent.name,
      success: false,
      error: 'Max turns exceeded',
    };
  }

  /**
   * List all agent names
   */
  get agentNames(): string[] {
    return this.agents.map(a => a.name);
  }

  /**
   * Get the default agent
   */
  get default(): Agent {
    return this.defaultAgent;
  }
}

export default MultiAgentSystem;
