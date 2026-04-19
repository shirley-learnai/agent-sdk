/**
 * Human-in-the-Loop - pause for human approval before actions.
 */

export enum ApprovalAction {
  TOOL_CALL = 'tool_call',
  AGENT_HANDOFF = 'agent_handoff',
  FINAL_OUTPUT = 'final_output',
}

export enum ApprovalStatus {
  APPROVED = 'approved',
  REJECTED = 'rejected',
  MODIFIED = 'modified',
  TIMEOUT = 'timeout',
}

export interface ApprovalRequest {
  actionType: ApprovalAction;
  description: string;
  context?: Record<string, unknown>;
  timeoutSeconds?: number;
}

export interface ApprovalResult {
  status: ApprovalStatus;
  modifiedOutput?: string;
  comment?: string;
}

/**
 * Human provider interface
 */
export interface HumanProvider {
  requestApproval(request: ApprovalRequest): Promise<ApprovalResult>;
  isAvailable(): boolean;
}

/**
 * Console human provider - gets approval from stdin
 */
export class ConsoleHumanProvider implements HumanProvider {
  private timeoutSeconds: number;

  constructor(timeoutSeconds: number = 300) {
    this.timeoutSeconds = timeoutSeconds;
  }

  async requestApproval(request: ApprovalRequest): Promise<ApprovalResult> {
    console.log('\n' + '='.repeat(50));
    console.log(`🤖 Action requiring approval:`);
    console.log(`   Type: ${request.actionType}`);
    console.log(`   Description: ${request.description}`);
    if (request.context) {
      console.log('   Context:', JSON.stringify(request.context, null, 2));
    }
    console.log('='.repeat(50));
    console.log('Options: [y] approve  [n] reject  [m] modify');
    console.log(`Timeout: ${request.timeoutSeconds ?? this.timeoutSeconds}s\n`);

    return new Promise((resolve) => {
      const readline = require('readline');
      const rl = readline.createInterface({ input: process.stdin });

      const timeout = setTimeout(() => {
        rl.close();
        resolve({ status: ApprovalStatus.TIMEOUT });
      }, (request.timeoutSeconds ?? this.timeoutSeconds) * 1000);

      rl.question('Your decision (y/n/m): ', (answer: string) => {
        clearTimeout(timeout);
        rl.close();

        switch (answer.trim().toLowerCase()) {
          case 'y':
            resolve({ status: ApprovalStatus.APPROVED });
            break;
          case 'n':
            resolve({ status: ApprovalStatus.REJECTED });
            break;
          case 'm':
            rl.question('Enter modified output: ', (modified: string) => {
              resolve({ status: ApprovalStatus.MODIFIED, modifiedOutput: modified });
            });
            break;
          default:
            resolve({ status: ApprovalStatus.TIMEOUT });
        }
      });
    });
  }

  isAvailable(): boolean {
    return process.stdin.isTTY ?? false;
  }
}

/**
 * Callback human provider - uses a callback function
 */
export class CallbackHumanProvider implements HumanProvider {
  constructor(private callback: (request: ApprovalRequest) => Promise<ApprovalResult>) {}

  async requestApproval(request: ApprovalRequest): Promise<ApprovalResult> {
    return this.callback(request);
  }

  isAvailable(): boolean {
    return true;
  }
}

/**
 * Approval policy - determines which actions need approval
 */
export class ApprovalPolicy {
  private alwaysApprove = new Set<ApprovalAction>();
  private alwaysRequire = new Set<ApprovalAction>([ApprovalAction.FINAL_OUTPUT]);
  private customRules: Array<(request: ApprovalRequest) => boolean | null> = [];

  setAlwaysApprove(actions: ApprovalAction[]): this {
    for (const action of actions) this.alwaysApprove.add(action);
    return this;
  }

  setAlwaysRequire(actions: ApprovalAction[]): this {
    this.alwaysRequire.clear();
    for (const action of actions) this.alwaysRequire.add(action);
    return this;
  }

  addRule(rule: (request: ApprovalRequest) => boolean | null): this {
    this.customRules.push(rule);
    return this;
  }

  requiresApproval(request: ApprovalRequest): boolean {
    if (this.alwaysApprove.has(request.actionType)) return false;
    if (this.alwaysRequire.has(request.actionType)) return true;

    for (const rule of this.customRules) {
      const result = rule(request);
      if (result !== null) return result;
    }

    return false;
  }
}

/**
 * Agent wrapper with human-in-the-loop
 */
export class AgentWithHumanLoop {
  constructor(
    private runner: unknown, // AgentRunner
    private humanProvider: HumanProvider,
    private policy: ApprovalPolicy
  ) {}

  async run(agent: unknown, prompt: string): Promise<unknown> {
    // First run without approval
    // In production, this would intercept tool calls and handoffs
    const result = await (this.runner as { run: Function }).run(agent, prompt);
    return result;
  }

  async requestToolApproval(
    toolName: string,
    toolArgs: Record<string, unknown>,
    agentName: string
  ): Promise<ApprovalResult> {
    const request: ApprovalRequest = {
      actionType: ApprovalAction.TOOL_CALL,
      description: `Agent '${agentName}' wants to call tool '${toolName}'`,
      context: { tool: toolName, arguments: toolArgs },
    };

    if (!this.policy.requiresApproval(request)) {
      return { status: ApprovalStatus.APPROVED };
    }

    return this.humanProvider.requestApproval(request);
  }
}
