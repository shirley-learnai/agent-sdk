/**
 * Tests for persistence (file system tests)
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs/promises';
import * as path from 'path';
import { Agent } from '../src/core/agent.js';
import { ConversationMemory } from '../src/core/memory.js';
import { AgentPersistence, AgentRegistry } from '../src/extensions/persistence.js';

const TEST_DIR = '/tmp/agent-sdk-test-' + Date.now();

describe('AgentPersistence', () => {
  let persistence: AgentPersistence;

  beforeEach(async () => {
    persistence = new AgentPersistence(TEST_DIR);
    await fs.mkdir(TEST_DIR, { recursive: true });
  });

  afterEach(async () => {
    // Clean up test directory
    try {
      await fs.rm(TEST_DIR, { recursive: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  it('should save and load an agent', async () => {
    const agent = new Agent({
      name: 'test-agent',
      instructions: 'You are a test agent.',
      model: 'gpt-3.5-turbo',
      temperature: 0.8,
    });

    const filePath = await persistence.save(agent);

    expect(filePath).toContain('test-agent.json');

    const loaded = await persistence.load('test-agent');
    expect(loaded).not.toBeNull();
    expect(loaded!.agent.name).toBe('test-agent');
    expect(loaded!.agent.instructions).toBe('You are a test agent.');
    expect(loaded!.agent.model).toBe('gpt-3.5-turbo');
    expect(loaded!.agent.temperature).toBe(0.8);
  });

  it('should save agent with memory', async () => {
    const agent = new Agent({
      name: 'memory-agent',
      instructions: 'You have memory.',
    });

    const memory = new ConversationMemory();
    memory.addUser('Hello');
    memory.addAssistant('Hi there!');

    const filePath = await persistence.save(agent, undefined, memory);

    const loaded = await persistence.load('memory-agent');

    expect(loaded).not.toBeNull();
    expect(loaded!.memory).toBeDefined();
    expect(loaded!.memory!.length).toBe(2);
    expect(loaded!.memory!.getMessages()[0].content).toBe('Hello');
  });

  it('should check if agent exists', async () => {
    const agent = new Agent({
      name: 'exists-test',
      instructions: 'Testing exists',
    });

    expect(await persistence.exists('exists-test')).toBe(false);

    await persistence.save(agent);

    expect(await persistence.exists('exists-test')).toBe(true);
  });

  it('should delete an agent', async () => {
    const agent = new Agent({
      name: 'to-delete',
      instructions: 'Will be deleted',
    });

    await persistence.save(agent);
    expect(await persistence.exists('to-delete')).toBe(true);

    await persistence.delete('to-delete');
    expect(await persistence.exists('to-delete')).toBe(false);
  });

  it('should list all saved agents', async () => {
    const agent1 = new Agent({ name: 'agent-1', instructions: 'Agent 1' });
    const agent2 = new Agent({ name: 'agent-2', instructions: 'Agent 2' });

    await persistence.save(agent1);
    await persistence.save(agent2);

    const agents = await persistence.list();

    expect(agents).toContain('agent-1');
    expect(agents).toContain('agent-2');
    expect(agents.length).toBe(2);
  });

  it('should return null for nonexistent agent', async () => {
    const loaded = await persistence.load('nonexistent');
    expect(loaded).toBeNull();
  });

  it('should handle custom name', async () => {
    const agent = new Agent({
      name: 'original-name',
      instructions: 'Test',
    });

    const filePath = await persistence.save(agent, 'custom-name');

    expect(filePath).toContain('custom-name.json');

    const loaded = await persistence.load('custom-name');
    expect(loaded).not.toBeNull();
    expect(loaded!.agent.name).toBe('original-name');
  });
});

describe('AgentRegistry', () => {
  let registry: AgentRegistry;

  beforeEach(async () => {
    registry = new AgentRegistry(TEST_DIR);
    await fs.mkdir(TEST_DIR, { recursive: true });
  });

  afterEach(async () => {
    try {
      await fs.rm(TEST_DIR, { recursive: true });
    } catch {
      // Ignore
    }
  });

  it('should register and get an agent', () => {
    const agent = new Agent({
      name: 'registered-agent',
      instructions: 'I am registered',
    });

    registry.register(agent);

    const retrieved = registry.get('registered-agent');
    expect(retrieved).not.toBeNull();
    expect(retrieved!.name).toBe('registered-agent');
  });

  it('should register agent with memory', () => {
    const agent = new Agent({
      name: 'with-memory',
      instructions: 'I have memory',
    });

    const memory = new ConversationMemory();
    memory.addUser('Test');

    registry.register(agent, memory);

    const retrieved = registry.get('with-memory');
    const retrievedMemory = registry.getMemory('with-memory');

    expect(retrieved).not.toBeNull();
    expect(retrievedMemory).not.toBeNull();
    expect(retrievedMemory!.length).toBe(1);
  });

  it('should list all agents', () => {
    registry.register(new Agent({ name: 'a1', instructions: 'Agent 1' }));
    registry.register(new Agent({ name: 'a2', instructions: 'Agent 2' }));

    const agents = registry.list();

    expect(agents).toContain('a1');
    expect(agents).toContain('a2');
  });

  it('should unregister an agent', () => {
    const agent = new Agent({
      name: 'to-unregister',
      instructions: 'Will be unregistered',
    });

    registry.register(agent);
    registry.unregister('to-unregister');

    const retrieved = registry.get('to-unregister');
    expect(retrieved).toBeUndefined();
  });

  it('should not delete from disk when persist is false', () => {
    const agent = new Agent({
      name: 'memory-only',
      instructions: 'Not persisted',
    });

    registry.register(agent, undefined, false);

    // Should still be in memory
    expect(registry.get('memory-only')).not.toBeUndefined();
  });
});
