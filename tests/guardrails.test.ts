/**
 * Tests for guardrails
 */

import { describe, it, expect } from 'vitest';
import {
  GuardrailConfig,
  maxLengthGuardrail,
  notEmptyGuardrail,
  contentFilterGuardrail,
} from '../src/extensions/guardrails.js';

describe('maxLengthGuardrail', () => {
  it('should pass for short input', async () => {
    const guardrail = maxLengthGuardrail(100);
    const result = await guardrail.check('Hello, world!');
    
    expect(result.passed).toBe(true);
  });

  it('should fail for long input', async () => {
    const guardrail = maxLengthGuardrail(10);
    const result = await guardrail.check('This is a very long message');
    
    expect(result.passed).toBe(false);
    expect(result.message).toContain('10 characters');
  });
});

describe('notEmptyGuardrail', () => {
  it('should pass for non-empty input', async () => {
    const guardrail = notEmptyGuardrail();
    const result = await guardrail.check('Hello');
    
    expect(result.passed).toBe(true);
  });

  it('should fail for empty input', async () => {
    const guardrail = notEmptyGuardrail();
    const result = await guardrail.check('');
    
    expect(result.passed).toBe(false);
    expect(result.message).toContain('empty');
  });

  it('should fail for whitespace-only input', async () => {
    const guardrail = notEmptyGuardrail();
    const result = await guardrail.check('   ');
    
    expect(result.passed).toBe(false);
  });
});

describe('contentFilterGuardrail', () => {
  it('should pass for clean input', async () => {
    const guardrail = contentFilterGuardrail(['bad', 'word']);
    const result = await guardrail.check('This is a nice message');
    
    expect(result.passed).toBe(true);
  });

  it('should fail for prohibited content', async () => {
    const guardrail = contentFilterGuardrail(['bad', 'offensive']);
    const result = await guardrail.check('This contains bad content');
    
    expect(result.passed).toBe(false);
    expect(result.message).toContain('prohibited');
  });

  it('should be case insensitive', async () => {
    const guardrail = contentFilterGuardrail(['bad']);
    const result = await guardrail.check('This is BAD');
    
    expect(result.passed).toBe(false);
  });
});

describe('GuardrailConfig', () => {
  it('should create empty config', () => {
    const config = new GuardrailConfig();
    
    expect(config.inputCount).toBe(0);
    expect(config.outputCount).toBe(0);
  });

  it('should add input guardrails', () => {
    const config = new GuardrailConfig();
    
    config.addInput(maxLengthGuardrail(100));
    config.addInput(notEmptyGuardrail());
    
    expect(config.inputCount).toBe(2);
  });

  it('should add output guardrails', () => {
    const config = new GuardrailConfig();
    
    config.addOutput(maxLengthGuardrail(500));
    
    expect(config.outputCount).toBe(1);
  });

  it('should validate input against all guardrails', async () => {
    const config = new GuardrailConfig();
    config.addInput(maxLengthGuardrail(10));
    config.addInput(notEmptyGuardrail());
    
    const result = await config.validateInput('Hello');
    
    expect(result.passed).toBe(true);
    expect(result.failures).toHaveLength(0);
  });

  it('should fail input validation', async () => {
    const config = new GuardrailConfig();
    config.addInput(maxLengthGuardrail(5));
    config.addInput(notEmptyGuardrail());
    
    const result = await config.validateInput('This is too long');
    
    expect(result.passed).toBe(false);
    expect(result.failures.length).toBeGreaterThan(0);
  });

  it('should validate output', async () => {
    const config = new GuardrailConfig();
    config.addOutput(maxLengthGuardrail(100));
    
    const result = await config.validateOutput('Short output');
    
    expect(result.passed).toBe(true);
  });

  it('should support chaining', () => {
    const config = new GuardrailConfig();
    
    config
      .addInput(maxLengthGuardrail(100))
      .addInput(notEmptyGuardrail())
      .addOutput(maxLengthGuardrail(500));
    
    expect(config.inputCount).toBe(2);
    expect(config.outputCount).toBe(1);
  });
});
