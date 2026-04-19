/**
 * Agent SDK - A powerful TypeScript AI agent framework for Node.js
 * 
 * @example
 * ```typescript
 * import { Agent, AgentRunner } from 'agent-sdk';
 * 
 * const agent = new Agent({
 *   name: 'assistant',
 *   instructions: 'You are a helpful assistant.'
 * });
 * 
 * const runner = new AgentRunner({ apiKey: 'your-api-key' });
 * const result = await runner.run(agent, 'Hello!');
 * 
 * console.log(result.output);
 * ```
 */

// Core
export { 
  Agent, 
  AgentConfig, 
  RunResult, 
  Message, 
  Tool, 
  Handoff, 
  Guardrail, 
  GuardrailResult 
} from './core/agent.js';
export { AgentRunner, RunnerConfig, StreamEvent, StreamHandler } from './core/runner.js';
export { ConversationMemory, MemoryConfig } from './core/memory.js';
export { MultiAgentSystem, MultiAgentConfig } from './core/multi-agent.js';

// Tools
export { 
  createSearchTool,
  createCalculatorTool,
  createTimeTool,
  createURLFetchTool,
  ToolCollection,
} from './tools/index.js';

// Extensions - Guardrails
export {
  GuardrailConfig,
  InputGuardrail,
  OutputGuardrail,
  maxLengthGuardrail,
  notEmptyGuardrail,
  contentFilterGuardrail,
} from './extensions/guardrails.js';

// Extensions - Streaming
export { Stream, StreamEvent, createStream, fromReadableStream } from './extensions/streaming.js';

// Extensions - MCP
export { MCPClient, MCPServerConfig, MCPMultiClient } from './extensions/mcp.ts';

// Extensions - Human in the Loop
export {
  ApprovalAction,
  ApprovalStatus,
  ApprovalRequest,
  ApprovalResult,
  HumanProvider,
  ConsoleHumanProvider,
  CallbackHumanProvider,
  ApprovalPolicy,
  AgentWithHumanLoop,
} from './extensions/human-in-the-loop.ts';

// Extensions - Batch
export { BatchRunner, BatchConfig, BatchResult } from './extensions/batch.ts';

// Extensions - Persistence
export { AgentPersistence, AgentSnapshot, AgentRegistry } from './extensions/persistence.ts';

// Version
export const VERSION = '0.1.0';
