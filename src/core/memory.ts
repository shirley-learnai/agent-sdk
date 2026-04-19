/**
 * Conversation Memory - manages chat history for agents.
 */

import { Message } from './agent.js';

export interface MemoryConfig {
  maxMessages?: number;
}

/**
 * ConversationMemory - stores message history for agents.
 */
export class ConversationMemory {
  private messages: Message[] = [];
  private readonly maxMessages: number;

  constructor(config: MemoryConfig = {}) {
    this.maxMessages = config.maxMessages ?? 100;
  }

  /**
   * Add a message to memory
   */
  add(role: Message['role'], content: string, name?: string): this {
    this.messages.push({ role, content, ...(name ? { name } : {}) });
    
    // Trim if exceeds max
    if (this.messages.length > this.maxMessages) {
      this.messages = this.messages.slice(-this.maxMessages);
    }
    
    return this;
  }

  addUser(content: string): this {
    return this.add('user', content);
  }

  addAssistant(content: string): this {
    return this.add('assistant', content);
  }

  addSystem(content: string): this {
    return this.add('system', content);
  }

  addTool(content: string, name: string): this {
    return this.add('tool', content, name);
  }

  /**
   * Get all messages
   */
  getMessages(): Message[] {
    return [...this.messages];
  }

  /**
   * Clear all messages
   */
  clear(): this {
    this.messages = [];
    return this;
  }

  /**
   * Get message count
   */
  get length(): number {
    return this.messages.length;
  }

  /**
   * Export as OpenAI message format
   */
  toOpenAIMessages(): Array<{ role: string; content: string; name?: string }> {
    return this.messages.map(m => ({
      role: m.role,
      content: m.content,
      ...(m.name ? { name: m.name } : {}),
    }));
  }

  /**
   * Create from existing messages
   */
  static from(messages: Message[], config: MemoryConfig = {}): ConversationMemory {
    const memory = new ConversationMemory(config);
    for (const msg of messages) {
      memory.add(msg.role, msg.content, msg.name);
    }
    return memory;
  }
}

export default ConversationMemory;
