/**
 * Tests for Human-in-the-Loop
 */

import { describe, it, expect } from 'vitest';
import {
  ApprovalAction,
  ApprovalStatus,
  ApprovalPolicy,
  CallbackHumanProvider,
} from '../src/extensions/human-in-the-loop.js';

describe('ApprovalPolicy', () => {
  it('should create with defaults', () => {
    const policy = new ApprovalPolicy();
    
    // FINAL_OUTPUT should always require approval by default
    expect(policy).toBeDefined();
  });

  it('should set always approve actions', () => {
    const policy = new ApprovalPolicy();
    
    policy.setAlwaysApprove([ApprovalAction.TOOL_CALL]);
    
    // Should not require approval for tool calls
    const request = {
      actionType: ApprovalAction.TOOL_CALL,
      description: 'Test tool call',
    };
    
    expect(policy.requiresApproval(request)).toBe(false);
  });

  it('should set always require actions', () => {
    const policy = new ApprovalPolicy();
    
    policy.setAlwaysRequire([ApprovalAction.TOOL_CALL]);
    
    const request = {
      actionType: ApprovalAction.TOOL_CALL,
      description: 'Test tool call',
    };
    
    expect(policy.requiresApproval(request)).toBe(true);
  });

  it('should add custom rules', () => {
    const policy = new ApprovalPolicy();
    
    // Custom rule: require approval if description contains "dangerous"
    policy.addRule((request) => {
      if (request.description.includes('dangerous')) {
        return true;
      }
      return null; // Defer to other rules
    });
    
    const safeRequest = {
      actionType: ApprovalAction.TOOL_CALL,
      description: 'Safe operation',
    };
    
    const dangerousRequest = {
      actionType: ApprovalAction.TOOL_CALL,
      description: 'dangerous operation',
    };
    
    expect(policy.requiresApproval(safeRequest)).toBe(false);
    expect(policy.requiresApproval(dangerousRequest)).toBe(true);
  });

  it('should check multiple custom rules in order', () => {
    const policy = new ApprovalPolicy();
    let rule2Called = false;
    
    policy
      .addRule(() => {
        return false; // Not require
      })
      .addRule(() => {
        rule2Called = true;
        return true; // Require
      });
    
    const request = {
      actionType: ApprovalAction.TOOL_CALL,
      description: 'Test',
    };
    
    policy.requiresApproval(request);
    
    expect(rule2Called).toBe(false); // First rule returned, second not called
  });
});

describe('CallbackHumanProvider', () => {
  it('should always report available', () => {
    const provider = new CallbackHumanProvider(async () => ({
      status: ApprovalStatus.APPROVED,
    }));
    
    expect(provider.isAvailable()).toBe(true);
  });

  it('should call the callback with request', async () => {
    let receivedRequest = null;
    
    const provider = new CallbackHumanProvider(async (request) => {
      receivedRequest = request;
      return { status: ApprovalStatus.APPROVED };
    });
    
    const request = {
      actionType: ApprovalAction.TOOL_CALL,
      description: 'Test request',
    };
    
    await provider.requestApproval(request);
    
    expect(receivedRequest).not.toBeNull();
    expect(receivedRequest!.actionType).toBe(ApprovalAction.TOOL_CALL);
    expect(receivedRequest!.description).toBe('Test request');
  });

  it('should return callback result', async () => {
    const provider = new CallbackHumanProvider(async () => ({
      status: ApprovalStatus.REJECTED,
      comment: 'Not approved',
    }));
    
    const result = await provider.requestApproval({
      actionType: ApprovalAction.FINAL_OUTPUT,
      description: 'Test',
    });
    
    expect(result.status).toBe(ApprovalStatus.REJECTED);
    expect(result.comment).toBe('Not approved');
  });
});

describe('ApprovalStatus', () => {
  it('should have correct values', () => {
    expect(ApprovalStatus.APPROVED).toBe('approved');
    expect(ApprovalStatus.REJECTED).toBe('rejected');
    expect(ApprovalStatus.MODIFIED).toBe('modified');
    expect(ApprovalStatus.TIMEOUT).toBe('timeout');
  });
});

describe('ApprovalAction', () => {
  it('should have correct values', () => {
    expect(ApprovalAction.TOOL_CALL).toBe('tool_call');
    expect(ApprovalAction.AGENT_HANDOFF).toBe('agent_handoff');
    expect(ApprovalAction.FINAL_OUTPUT).toBe('final_output');
  });
});
