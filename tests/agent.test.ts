/**
 * Tests for Agent class
 */

import { describe, it, expect } from 'vitest';
import { Agent } from '../src/core/agent.js';

describe('Agent', () => {
  it('should create an agent with required properties', () => {
    const agent = new Agent({
      name: 'test-agent',
      instructions: 'You are a helpful assistant.',
    });

    expect(agent.name).toBe('test-agent');
    expect(agent.instructions).toBe('You are a helpful assistant.');
    expect(agent.model).toBe('gpt-4');
    expect(agent.temperature).toBe(0.7);
    expect(agent.tools).toEqual([]);
    expect(agent.handoffs).toEqual([]);
  });

  it('should create an agent with custom model and temperature', () => {
    const agent = new Agent({
      name: 'custom-agent',
      instructions: 'You are a creative writer.',
      model: 'gpt-3.5-turbo',
      temperature: 1.0,
      maxTokens: 1000,
    });

    expect(agent.model).toBe('gpt-3.5-turbo');
    expect(agent.temperature).toBe(1.0);
    expect(agent.maxTokens).toBe(1000);
  });

  it('should throw error when name is missing', () => {
    expect(() => {
      new Agent({
        name: '',
        instructions: 'test',
      });
    }).toThrow('Agent name and instructions are required');
  });

  it('should throw error when instructions are missing', () => {
    expect(() => {
      new Agent({
        name: 'test',
        instructions: '',
      });
    }).toThrow('Agent name and instructions are required');
  });

  it('should add and remove tools', () => {
    const agent = new Agent({
      name: 'tool-agent',
      instructions: 'You use tools.',
    });

    const tool = {
      name: 'calculator',
      description: 'A calculator',
      parameters: { type: 'object', properties: {} },
      execute: () => '42',
    };

    agent.addTool(tool);
    expect(agent.tools).toHaveLength(1);
    expect(agent.tools[0].name).toBe('calculator');

    agent.removeTool('calculator');
    expect(agent.tools).toHaveLength(0);
  });

  it('should add handoffs', () => {
    const agent1 = new Agent({ name: 'agent1', instructions: 'Agent 1' });
    const agent2 = new Agent({ name: 'agent2', instructions: 'Agent 2' });

    agent1.addHandoff({ name: 'agent2', description: 'Transfer to agent 2', agent: agent2 });

    expect(agent1.handoffs).toHaveLength(1);
    expect(agent1.handoffs[0].name).toBe('agent2');
  });

  it('should get tool definitions in OpenAI format', () => {
    const agent = new Agent({
      name: 'test',
      instructions: 'test',
    });

    agent.addTool({
      name: 'search',
      description: 'Search the web',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string' },
        },
        required: ['query'],
      },
      execute: () => 'results',
    });

    const defs = agent.getToolDefinitions();

    expect(defs).toHaveLength(1);
    expect(defs[0].type).toBe('function');
    expect(defs[0].function.name).toBe('search');
    expect(defs[0].function.description).toBe('Search the web');
  });

  it('should get handoff definitions', () => {
    const agent1 = new Agent({ name: 'agent1', instructions: 'Agent 1' });
    const agent2 = new Agent({ name: 'agent2', instructions: 'Agent 2' });

    agent1.addHandoff({
      name: 'agent2',
      description: 'For writing tasks',
      agent: agent2,
    });

    const defs = agent1.getHandoffDefinitions();

    expect(defs).toHaveLength(1);
    expect(defs[0].name).toBe('agent2');
    expect(defs[0].description).toBe('For writing tasks');
  });

  it('should have a proper toString representation', () => {
    const agent = new Agent({
      name: 'my-agent',
      instructions: 'You are helpful.',
    });

    expect(agent.toString()).toBe('Agent(name=my-agent, model=gpt-4, tools=0, handoffs=0)');
  });
});
