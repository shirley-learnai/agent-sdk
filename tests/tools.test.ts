/**
 * Tests for tools
 */

import { describe, it, expect } from 'vitest';
import { 
  createCalculatorTool, 
  createTimeTool,
  ToolCollection 
} from '../src/tools/index.js';

describe('createCalculatorTool', () => {
  it('should create a calculator tool', () => {
    const tool = createCalculatorTool();
    
    expect(tool.name).toBe('calculator');
    expect(tool.description).toBe('Evaluate a mathematical expression');
    expect(tool.parameters.required).toContain('expression');
  });

  it('should evaluate simple expressions', async () => {
    const tool = createCalculatorTool();
    
    const result = await tool.execute({ expression: '2 + 2' });
    expect(result).toBe('4');
  });

  it('should evaluate complex expressions', async () => {
    const tool = createCalculatorTool();
    
    const result = await tool.execute({ expression: '(10 + 5) * 2' });
    expect(result).toBe('30');
  });

  it('should reject invalid expressions', async () => {
    const tool = createCalculatorTool();
    
    const result = await tool.execute({ expression: '2 + script' });
    expect(result).toContain('Error');
  });

  it('should handle division', async () => {
    const tool = createCalculatorTool();
    
    const result = await tool.execute({ expression: '10 / 2' });
    expect(result).toBe('5');
  });

  it('should handle decimal results', async () => {
    const tool = createCalculatorTool();
    
    const result = await tool.execute({ expression: '10 / 4' });
    expect(result).toBe('2.5');
  });
});

describe('createTimeTool', () => {
  it('should create a time tool', () => {
    const tool = createTimeTool();
    
    expect(tool.name).toBe('get_time');
    expect(tool.description).toBe('Get the current date and time');
  });

  it('should return current time', async () => {
    const tool = createTimeTool();
    
    const result = await tool.execute({});
    
    // Should be a valid ISO date string
    expect(() => new Date(result)).not.toThrow();
  });
});

describe('ToolCollection', () => {
  it('should create empty collection', () => {
    const collection = new ToolCollection();
    
    expect(collection.length).toBe(0);
    expect(collection.list()).toEqual([]);
  });

  it('should add tools', () => {
    const collection = new ToolCollection();
    
    collection.add({
      name: 'test',
      description: 'A test tool',
      parameters: { type: 'object', properties: {} },
      execute: () => 'result',
    });
    
    expect(collection.length).toBe(1);
    expect(collection.has('test')).toBe(true);
  });

  it('should remove tools', () => {
    const collection = new ToolCollection();
    
    collection.add({
      name: 'removeme',
      description: 'To be removed',
      parameters: { type: 'object', properties: {} },
      execute: () => 'result',
    });
    
    collection.remove('removeme');
    
    expect(collection.length).toBe(0);
    expect(collection.has('removeme')).toBe(false);
  });

  it('should get tool by name', () => {
    const collection = new ToolCollection();
    
    collection.add({
      name: 'getme',
      description: 'Get me',
      parameters: { type: 'object', properties: {} },
      execute: () => 'found',
    });
    
    const tool = collection.get('getme');
    expect(tool).toBeDefined();
    expect(tool?.description).toBe('Get me');
  });

  it('should return undefined for missing tool', () => {
    const collection = new ToolCollection();
    
    const tool = collection.get('nonexistent');
    expect(tool).toBeUndefined();
  });

  it('should list all tools', () => {
    const collection = new ToolCollection();
    
    collection.add({ name: 'tool1', description: 'Tool 1', parameters: {}, execute: () => '1' });
    collection.add({ name: 'tool2', description: 'Tool 2', parameters: {}, execute: () => '2' });
    
    const tools = collection.list();
    
    expect(tools).toHaveLength(2);
    expect(tools.map(t => t.name)).toContain('tool1');
    expect(tools.map(t => t.name)).toContain('tool2');
  });

  it('should execute a tool', async () => {
    const collection = new ToolCollection();
    
    collection.add({
      name: 'adder',
      description: 'Adds numbers',
      parameters: { type: 'object', properties: { a: {}, b: {} }, required: ['a', 'b'] },
      execute: ({ a, b }) => String(Number(a) + Number(b)),
    });
    
    const result = await collection.execute('adder', { a: 5, b: 3 });
    
    expect(result.success).toBe(true);
    expect(result.result).toBe('8');
  });

  it('should return error for missing tool', async () => {
    const collection = new ToolCollection();
    
    const result = await collection.execute('missing', {});
    
    expect(result.success).toBe(false);
    expect(result.error).toContain("'missing'");
  });

  it('should handle tool execution errors', async () => {
    const collection = new ToolCollection();
    
    collection.add({
      name: 'broken',
      description: 'A broken tool',
      parameters: { type: 'object', properties: {} },
      execute: () => { throw new Error('Tool failed'); },
    });
    
    const result = await collection.execute('broken', {});
    
    expect(result.success).toBe(false);
    expect(result.error).toContain('Tool failed');
  });

  it('should support chaining', () => {
    const collection = new ToolCollection();
    
    collection
      .add({ name: 'a', description: 'A', parameters: {}, execute: () => 'a' })
      .add({ name: 'b', description: 'B', parameters: {}, execute: () => 'b' })
      .remove('b');
    
    expect(collection.length).toBe(1);
    expect(collection.has('a')).toBe(true);
    expect(collection.has('b')).toBe(false);
  });
});
