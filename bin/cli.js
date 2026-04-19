#!/usr/bin/env node

/**
 * Simple CLI for agent-sdk
 */

const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Agent SDK CLI

Usage:
  agent-sdk run <prompt>     Run a simple agent with a prompt
  agent-sdk chat             Start an interactive chat
  agent-sdk --help           Show this help

Environment:
  OPENAI_API_KEY             Your OpenAI API key
`);
    process.exit(0);
  }

  if (args.includes('chat')) {
    console.log('Agent SDK Chat (type "exit" to quit)\n');
    
    const rl2 = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const prompt = () => {
      rl2.question('You: ', async (input) => {
        if (input.toLowerCase() === 'exit') {
          console.log('Goodbye!');
          process.exit(0);
        }
        console.log(`Agent: [Response would appear here with full SDK]\n`);
        prompt();
      });
    };
    prompt();
    return;
  }

  if (args.includes('run')) {
    const prompt = args.slice(args.indexOf('run') + 1).join(' ');
    if (!prompt) {
      console.error('Error: Provide a prompt after "run"');
      process.exit(1);
    }
    console.log(`Running agent with prompt: "${prompt}"`);
    console.log('(Full execution requires OPENAI_API_KEY to be set)');
    return;
  }

  console.log(`Agent SDK v0.1.0`);
  console.log(`Run "agent-sdk --help" for usage information.`);
}

main().catch(console.error);
