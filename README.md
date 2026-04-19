# Agent SDK

**A powerful TypeScript AI agent framework for Node.js** — built-in agents, tools, handoffs, streaming, MCP, and more.

## Features

- 🤖 **Agent Abstraction** — Clean interface for defining AI agents with specific roles
- 🔗 **Tools** — Extend agents with custom tools (search, calculator, URL fetch, etc.)
- 🔀 **Agent Handoffs** — Agents can transfer conversations to other agents
- 🛡️ **Guardrails** — Validate input and output for safety/quality control
- 💾 **Memory** — Built-in conversation history management
- 📺 **Streaming** — Real-time streaming responses
- 🔌 **MCP Client** — Connect to Model Context Protocol servers
- ⚡ **TypeScript First** — Full type safety, works in Node.js, Deno, Bun, edge

## Installation

```bash
npm install agent-sdk
```

Or with Yarn:

```bash
yarn add agent-sdk
```

## Quick Start

```typescript
import { Agent, AgentRunner } from 'agent-sdk';

// Create an agent
const agent = new Agent({
  name: 'assistant',
  instructions: 'You are a helpful AI assistant.',
  model: 'gpt-4',
  temperature: 0.7,
});

// Create runner and run
const runner = new AgentRunner({ 
  apiKey: process.env.OPENAI_API_KEY 
});

const result = await runner.run(agent, 'What is TypeScript?');

console.log(result.output);
console.log(`Success: ${result.success}`);
```

## Adding Tools

```typescript
import { Agent, ToolCollection, createCalculatorTool, createSearchTool } from 'agent-sdk';

const tools = new ToolCollection()
  .add(createCalculatorTool())
  .add(createSearchTool({
    searchFunction: async (query) => {
      // Your search implementation
      return `Results for: ${query}`;
    }
  }));

const agent = new Agent({
  name: 'researcher',
  instructions: 'You research topics thoroughly.',
  tools: tools.list(),
});
```

## Multi-Agent System

```typescript
import { Agent, MultiAgentSystem, AgentRunner } from 'agent-sdk';

const researcher = new Agent({
  name: 'researcher',
  instructions: 'You research topics and find facts.',
});

const writer = new Agent({
  name: 'writer',
  instructions: 'You write clear content based on research.',
});

const system = new MultiAgentSystem({
  agents: [researcher, writer],
  defaultAgent: researcher,
});

const runner = new AgentRunner();
const result = await system.run('Explain quantum computing', 'researcher');
```

## Guardrails

```typescript
import { Agent, GuardrailConfig, maxLengthGuardrail, notEmptyGuardrail } from 'agent-sdk';

const guardrails = new GuardrailConfig()
  .addInput(maxLengthGuardrail(1000))
  .addInput(notEmptyGuardrail());

// Validate before running
const validation = await guardrails.validateInput(userInput);
if (!validation.passed) {
  console.log('Input rejected:', validation.failures);
}
```

## MCP Integration

```typescript
import { MCPClient, Agent, AgentRunner } from 'agent-sdk';

const mcp = new MCPClient({
  name: 'filesystem',
  command: 'npx',
  args: ['@modelcontextprotocol/server-filesystem', '/allowed/path'],
});

await mcp.start();
const tools = await mcp.listTools();

// Use MCP tools with an agent
const agent = new Agent({
  name: 'file-assistant',
  instructions: 'You help manage files.',
  tools: tools,
});
```

## CLI

```bash
npx agent-sdk --help
```

## Examples

See the `examples/` directory for more:

- Basic agent setup
- Tool usage
- Multi-agent orchestration
- Guardrails
- Streaming responses

## Architecture

```
src/
├── index.ts           # Main exports
├── core/
│   ├── agent.ts       # Agent class
│   ├── runner.ts      # Agent runner
│   ├── memory.ts      # Conversation memory
│   └── multi-agent.ts # Multi-agent system
├── tools/
│   └── index.ts       # Built-in tools
└── extensions/
    ├── guardrails.ts  # Guardrail system
    ├── streaming.ts    # Streaming support
    └── mcp.ts         # MCP client
```

## Testing

```bash
npm test
```

Tests use Vitest. Run in watch mode:

```bash
npm run test:watch
```

## License

MIT
