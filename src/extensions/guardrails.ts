/**
 * Guardrails - validate input and output for safety/quality.
 */

import { Guardrail, GuardrailResult } from '../core/agent.js';

export type GuardrailType = 'input' | 'output';

/**
 * Input guardrail - validates user input before it reaches the agent
 */
export interface InputGuardrail {
  name: string;
  check: (input: string) => GuardrailResult | Promise<GuardrailResult>;
}

/**
 * Output guardrail - validates agent output before returning
 */
export interface OutputGuardrail {
  name: string;
  check: (output: string) => GuardrailResult | Promise<GuardrailResult>;
}

/**
 * Pre-built guardrail: reject inputs over a certain length
 */
export function maxLengthGuardrail(maxChars: number): InputGuardrail {
  return {
    name: 'max_length',
    check: (input: string) => {
      if (input.length > maxChars) {
        return { passed: false, message: `Input exceeds ${maxChars} characters` };
      }
      return { passed: true };
    },
  };
}

/**
 * Pre-built guardrail: reject empty inputs
 */
export function notEmptyGuardrail(): InputGuardrail {
  return {
    name: 'not_empty',
    check: (input: string) => {
      if (!input.trim()) {
        return { passed: false, message: 'Input is empty' };
      }
      return { passed: true };
    },
  };
}

/**
 * Pre-built guardrail: check for prohibited content
 */
export function contentFilterGuardrail(prohibited: string[]): InputGuardrail {
  return {
    name: 'content_filter',
    check: (input: string) => {
      const lower = input.toLowerCase();
      for (const word of prohibited) {
        if (lower.includes(word.toLowerCase())) {
          return { passed: false, message: `Input contains prohibited content: ${word}` };
        }
      }
      return { passed: true };
    },
  };
}

/**
 * Guardrail configuration for an agent
 */
export class GuardrailConfig {
  private inputGuardrails: InputGuardrail[] = [];
  private outputGuardrails: OutputGuardrail[] = [];

  addInput(guardrail: InputGuardrail): this {
    this.inputGuardrails.push(guardrail);
    return this;
  }

  addOutput(guardrail: OutputGuardrail): this {
    this.outputGuardrails.push(guardrail);
    return this;
  }

  /**
   * Validate input against all input guardrails
   */
  async validateInput(input: string): Promise<{ passed: boolean; failures: string[] }> {
    const failures: string[] = [];
    
    for (const guardrail of this.inputGuardrails) {
      const result = await guardrail.check(input);
      if (!result.passed && result.message) {
        failures.push(result.message);
      }
    }

    return { passed: failures.length === 0, failures };
  }

  /**
   * Validate output against all output guardrails
   */
  async validateOutput(output: string): Promise<{ passed: boolean; failures: string[] }> {
    const failures: string[] = [];
    
    for (const guardrail of this.outputGuardrails) {
      const result = await guardrail.check(output);
      if (!result.passed && result.message) {
        failures.push(result.message);
      }
    }

    return { passed: failures.length === 0, failures };
  }

  get inputCount(): number {
    return this.inputGuardrails.length;
  }

  get outputCount(): number {
    return this.outputGuardrails.length;
  }
}
