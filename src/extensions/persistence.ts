/**
 * Persistence - save/load agent configurations to disk.
 */

import { Agent, AgentConfig, Message } from '../core/agent.js';
import { ConversationMemory } from '../core/memory.js';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface AgentSnapshot {
  agent: AgentConfig;
  memory?: {
    messages: Array<{ role: string; content: string; name?: string }>;
    maxMessages: number;
  };
  metadata: Record<string, unknown>;
  savedAt: string;
}

/**
 * AgentPersistence - save/load agents to disk.
 */
export class AgentPersistence {
  constructor(private basePath: string = './agents/') {}

  /**
   * Save an agent to disk
   */
  async save(
    agent: Agent,
    name?: string,
    memory?: ConversationMemory
  ): Promise<string> {
    const agentName = name ?? agent.name;
    const filePath = path.join(this.basePath, `${agentName}.json`);

    // Ensure directory exists
    await fs.mkdir(this.basePath, { recursive: true });

    const snapshot: AgentSnapshot = {
      agent: {
        name: agent.name,
        instructions: agent.instructions,
        model: agent.model,
        temperature: agent.temperature,
        maxTokens: agent.maxTokens,
      },
      metadata: {},
      savedAt: new Date().toISOString(),
    };

    if (memory) {
      snapshot.memory = {
        messages: memory.getMessages().map(m => ({
          role: m.role,
          content: m.content,
          ...(m.name ? { name: m.name } : {}),
        })),
        maxMessages: memory['maxMessages'] ?? 100,
      };
    }

    await fs.writeFile(filePath, JSON.stringify(snapshot, null, 2));
    return filePath;
  }

  /**
   * Load an agent from disk
   */
  async load(name: string): Promise<{ agent: Agent; memory?: ConversationMemory } | null> {
    const filePath = path.join(this.basePath, `${name}.json`);

    try {
      const data = await fs.readFile(filePath, 'utf-8');
      const snapshot = JSON.parse(data) as AgentSnapshot;

      const agent = new Agent(snapshot.agent);

      let memory: ConversationMemory | undefined;
      if (snapshot.memory) {
        memory = new ConversationMemory({ maxMessages: snapshot.memory.maxMessages });
        for (const msg of snapshot.memory.messages) {
          memory.add(msg.role as Message['role'], msg.content, msg.name);
        }
      }

      return { agent, memory };
    } catch {
      return null;
    }
  }

  /**
   * Check if an agent exists
   */
  async exists(name: string): Promise<boolean> {
    const filePath = path.join(this.basePath, `${name}.json`);
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Delete a saved agent
   */
  async delete(name: string): Promise<boolean> {
    const filePath = path.join(this.basePath, `${name}.json`);
    try {
      await fs.unlink(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * List all saved agents
   */
  async list(): Promise<string[]> {
    try {
      const files = await fs.readdir(this.basePath);
      return files
        .filter(f => f.endsWith('.json'))
        .map(f => f.replace('.json', ''));
    } catch {
      return [];
    }
  }
}

/**
 * AgentRegistry - in-memory registry with persistence.
 */
export class AgentRegistry {
  private agents = new Map<string, Agent>();
  private memories = new Map<string, ConversationMemory>();
  private persistence: AgentPersistence;

  constructor(basePath?: string) {
    this.persistence = new AgentPersistence(basePath);
  }

  /**
   * Register an agent
   */
  register(agent: Agent, memory?: ConversationMemory, persist: boolean = true): void {
    this.agents.set(agent.name, agent);
    if (memory) {
      this.memories.set(agent.name, memory);
    }
    if (persist) {
      this.persistence.save(agent, undefined, memory);
    }
  }

  /**
   * Get an agent
   */
  get(name: string): Agent | undefined {
    if (this.agents.has(name)) {
      return this.agents.get(name);
    }

    // Try to load from disk
    const loaded = this.persistence.load(name);
    if (loaded) {
      this.agents.set(name, loaded.agent);
      if (loaded.memory) {
        this.memories.set(name, loaded.memory);
      }
      return loaded.agent;
    }

    return undefined;
  }

  /**
   * Get an agent's memory
   */
  getMemory(name: string): ConversationMemory | undefined {
    if (this.memories.has(name)) {
      return this.memories.get(name);
    }

    // Try to load from disk
    const loaded = this.persistence.load(name);
    if (loaded?.memory) {
      this.memories.set(name, loaded.memory);
      return loaded.memory;
    }

    return undefined;
  }

  /**
   * List all agents
   */
  list(): string[] {
    const inMemory = Array.from(this.agents.keys());
    const onDisk = this.persistence.list();
    return [...new Set([...inMemory, ...onDisk])].sort();
  }

  /**
   * Unregister an agent
   */
  unregister(name: string, deleteFromDisk: boolean = true): void {
    this.agents.delete(name);
    this.memories.delete(name);
    if (deleteFromDisk) {
      this.persistence.delete(name);
    }
  }

  /**
   * Save all agents to disk
   */
  async saveAll(): Promise<void> {
    for (const agent of this.agents.values()) {
      const memory = this.memories.get(agent.name);
      await this.persistence.save(agent, undefined, memory);
    }
  }
}
