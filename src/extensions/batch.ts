/**
 * Batch runner - process multiple prompts efficiently.
 */

import { Agent, RunResult } from '../core/agent.js';
import { AgentRunner } from '../core/runner.js';

export interface BatchConfig {
  maxWorkers?: number;
  retryFailed?: boolean;
  maxRetries?: number;
  stopOnError?: boolean;
}

export interface BatchResult {
  total: number;
  successful: number;
  failed: number;
  successRate: number;
  durationMs: number | null;
  results: RunResult[];
}

/**
 * BatchRunner - run an agent on multiple prompts.
 */
export class BatchRunner {
  private runner: AgentRunner;
  private config: Required<BatchConfig>;

  constructor(runner?: AgentRunner, config: BatchConfig = {}) {
    this.runner = runner ?? new AgentRunner();
    this.config = {
      maxWorkers: config.maxWorkers ?? 3,
      retryFailed: config.retryFailed ?? false,
      maxRetries: config.maxRetries ?? 2,
      stopOnError: config.stopOnError ?? false,
    };
  }

  /**
   * Run agent on multiple prompts synchronously
   */
  async run(agent: Agent, prompts: string[]): Promise<BatchResult> {
    const startTime = Date.now();
    const results: RunResult[] = [];
    let successful = 0;
    let failed = 0;

    for (let i = 0; i < prompts.length; i++) {
      if (this.config.stopOnError && failed > 0) break;

      const prompt = prompts[i];
      let result: RunResult;
      let attempts = 0;

      do {
        result = await this.runner.run(agent, prompt);
        attempts++;
      } while (
        !result.success &&
        this.config.retryFailed &&
        attempts < this.config.maxRetries
      );

      results.push(result);

      if (result.success) {
        successful++;
      } else {
        failed++;
      }
    }

    return {
      total: prompts.length,
      successful,
      failed,
      successRate: successful / prompts.length,
      durationMs: Date.now() - startTime,
      results,
    };
  }

  /**
   * Run with limited concurrency
   */
  async runWithConcurrency(agent: Agent, prompts: string[]): Promise<BatchResult> {
    const startTime = Date.now();
    const results: RunResult[] = [];
    const queue = [...prompts];
    const running: Promise<void>[] = [];
    let successful = 0;
    let failed = 0;

    while (queue.length > 0 || running.length > 0) {
      // Start new tasks up to maxWorkers
      while (running.length < this.config.maxWorkers && queue.length > 0) {
        const prompt = queue.shift()!;
        
        const task = this.runner.run(agent, prompt).then(result => {
          results.push(result);
          if (result.success) successful++;
          else failed++;
        });

        running.push(task as unknown as Promise<void>);
      }

      // Wait for at least one to complete
      if (running.length > 0) {
        const done = await Promise.race(running);
        // Remove completed tasks
        const idx = running.findIndex(t => t === done);
        if (idx !== -1) running.splice(idx, 1);
      }
    }

    // Wait for all remaining
    await Promise.all(running);

    return {
      total: prompts.length,
      successful,
      failed,
      successRate: successful / prompts.length,
      durationMs: Date.now() - startTime,
      results,
    };
  }
}
