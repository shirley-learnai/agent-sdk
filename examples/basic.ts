/**
 * Basic example - simple agent with tools
 */

import { Agent, AgentRunner, ToolCollection, createCalculatorTool, createTimeTool } from '../src/index.js';

async function main() {
  console.log('=== Agent SDK Basic Example ===\n');

  // Create tools
  const tools = new ToolCollection()
    .add(createCalculatorTool())
    .add(createTimeTool());

  // Create agent
  const agent = new Agent({
    name: 'assistant',
    instructions: 'You are a helpful assistant. Use tools when needed.',
    model: 'gpt-4',
    temperature: 0.7,
    tools: tools.list(),
  });

  console.log(`Agent: ${agent.toString()}\n`);

  // Check for API key
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.log('Note: Set OPENAI_API_KEY to run with real API');
    console.log('Example: export OPENAI_API_KEY=sk-...');
    return;
  }

  // Create runner
  const runner = new AgentRunner({ apiKey });

  // Run agent
  console.log('Running agent with prompt: "What is 15 * 23? What time is it?"\n');

  const result = await runner.run(agent, 'What is 15 * 23? What time is it?');

  console.log(`Success: ${result.success}`);
  console.log(`Output: ${result.output}`);
  
  if (result.usage) {
    console.log(`Tokens: ${result.usage.totalTokens} (prompt: ${result.usage.promptTokens}, completion: ${result.usage.completionTokens})`);
  }
}

main().catch(console.error);
