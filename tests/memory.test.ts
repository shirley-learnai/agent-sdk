/**
 * Tests for ConversationMemory class
 */

import { describe, it, expect } from 'vitest';
import { ConversationMemory } from '../src/core/memory.js';

describe('ConversationMemory', () => {
  it('should create empty memory', () => {
    const memory = new ConversationMemory();
    expect(memory.length).toBe(0);
    expect(memory.getMessages()).toEqual([]);
  });

  it('should add messages', () => {
    const memory = new ConversationMemory();
    
    memory.add('user', 'Hello');
    memory.add('assistant', 'Hi there!');
    
    expect(memory.length).toBe(2);
    
    const messages = memory.getMessages();
    expect(messages[0].role).toBe('user');
    expect(messages[0].content).toBe('Hello');
    expect(messages[1].role).toBe('assistant');
    expect(messages[1].content).toBe('Hi there!');
  });

  it('should add user messages', () => {
    const memory = new ConversationMemory();
    memory.addUser('Test message');
    
    expect(memory.getMessages()[0].role).toBe('user');
    expect(memory.getMessages()[0].content).toBe('Test message');
  });

  it('should add assistant messages', () => {
    const memory = new ConversationMemory();
    memory.addAssistant('I am an assistant');
    
    expect(memory.getMessages()[0].role).toBe('assistant');
  });

  it('should add system messages', () => {
    const memory = new ConversationMemory();
    memory.addSystem('You are helpful');
    
    expect(memory.getMessages()[0].role).toBe('system');
  });

  it('should add tool messages with name', () => {
    const memory = new ConversationMemory();
    memory.addTool('Weather: Sunny', 'get_weather');
    
    const msg = memory.getMessages()[0];
    expect(msg.role).toBe('tool');
    expect(msg.content).toBe('Weather: Sunny');
    expect(msg.name).toBe('get_weather');
  });

  it('should clear all messages', () => {
    const memory = new ConversationMemory();
    memory.addUser('Hello');
    memory.addAssistant('Hi');
    
    memory.clear();
    
    expect(memory.length).toBe(0);
  });

  it('should trim messages when exceeding max', () => {
    const memory = new ConversationMemory({ maxMessages: 3 });
    
    memory.addUser('1');
    memory.addUser('2');
    memory.addUser('3');
    memory.addUser('4'); // Should push out the first one
    
    expect(memory.length).toBe(3);
    expect(memory.getMessages()[0].content).toBe('2');
    expect(memory.getMessages()[2].content).toBe('4');
  });

  it('should export in OpenAI message format', () => {
    const memory = new ConversationMemory();
    memory.addUser('Hello');
    memory.addAssistant('Hi there');
    memory.addTool('Result', 'tool_name');
    
    const openAIMessages = memory.toOpenAIMessages();
    
    expect(openAIMessages).toHaveLength(3);
    expect(openAIMessages[0]).toEqual({ role: 'user', content: 'Hello' });
    expect(openAIMessages[1]).toEqual({ role: 'assistant', content: 'Hi there' });
    expect(openAIMessages[2]).toEqual({ role: 'tool', content: 'Result', name: 'tool_name' });
  });

  it('should create from existing messages', () => {
    const messages = [
      { role: 'user' as const, content: 'Hello' },
      { role: 'assistant' as const, content: 'Hi' },
    ];
    
    const memory = ConversationMemory.from(messages);
    
    expect(memory.length).toBe(2);
    expect(memory.getMessages()[0].content).toBe('Hello');
  });

  it('should return a copy of messages', () => {
    const memory = new ConversationMemory();
    memory.addUser('Hello');
    
    const messages1 = memory.getMessages();
    const messages2 = memory.getMessages();
    
    expect(messages1).not.toBe(messages2);
    expect(messages1).toEqual(messages2);
  });
});
