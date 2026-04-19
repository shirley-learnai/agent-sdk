/**
 * Tests for MultiAgentSystem
 */

import { describe, it, expect } from 'vitest';
import { MultiAgentSystem } from '../src/core/multi-agent.js';
import { Agent } from '../src/core/agent.js';

describe('MultiAgentSystem', () => {
  it('should create a multi-agent system', () => {
    const agent1 = new Agent({ name: 'agent1', instructions: 'Agent 1' });
    const agent2 = new Agent({ name: 'agent2', instructions: 'Agent 2' });

    const system = new MultiAgentSystem({
      agents: [agent1, agent2],
    });

    expect(system.agentNames).toContain('agent1');
    expect(system.agentNames).toContain('agent2');
  });

  it('should throw error with no agents', () => {
    expect(() => {
      new MultiAgentSystem({ agents: [] });
    }).toThrow('At least one agent is required');
  });

  it('should get agent by name', () => {
    const agent1 = new Agent({ name: 'agent1', instructions: 'Agent 1' });
    const agent2 = new Agent({ name: 'agent2', instructions: 'Agent 2' });

    const system = new MultiAgentSystem({
      agents: [agent1, agent2],
    });

    const found = system.getAgent('agent1');
    expect(found?.name).toBe('agent1');

    const notFound = system.getAgent('nonexistent');
    expect(notFound).toBeUndefined();
  });

  it('should use first agent as default', () => {
    const agent1 = new Agent({ name: 'first', instructions: 'First' });
    const agent2 = new Agent({ name: 'second', instructions: 'Second' });

    const system = new MultiAgentSystem({
      agents: [agent1, agent2],
    });

    expect(system.default.name).toBe('first');
  });

  it('should use specified default agent', () => {
    const agent1 = new Agent({ name: 'agent1', instructions: 'Agent 1' });
    const agent2 = new Agent({ name: 'agent2', instructions: 'Agent 2' });

    const system = new MultiAgentSystem({
      agents: [agent1, agent2],
      defaultAgent: agent2,
    });

    expect(system.default.name).toBe('agent2');
  });

  it('should throw error when running with nonexistent agent', async () => {
    const agent1 = new Agent({ name: 'agent1', instructions: 'Agent 1' });

    const system = new MultiAgentSystem({
      agents: [agent1],
    });

    const result = await system.run('test prompt', 'nonexistent');

    expect(result.success).toBe(false);
    expect(result.error).toContain("'nonexistent'");
    expect(result.error).toContain('not found');
  });

  it('should set max turns', () => {
    const agent = new Agent({ name: 'agent1', instructions: 'Agent 1' });

    const system = new MultiAgentSystem({
      agents: [agent],
      maxTurns: 5,
    });

    // The system should be created with maxTurns=5
    expect(system).toBeDefined();
  });
});
