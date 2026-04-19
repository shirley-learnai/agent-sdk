/**
 * Streaming support for real-time agent responses.
 */

export type StreamEventType = 
  | 'chunk'        // Text chunk received
  | 'tool_call'    // Tool call initiated
  | 'tool_result'  // Tool result received
  | 'handoff'     // Agent handoff
  | 'done'         // Stream complete
  | 'error';       // Error occurred

export interface StreamEvent {
  type: StreamEventType;
  delta?: string;
  toolName?: string;
  toolArgs?: Record<string, unknown>;
  toolResult?: string;
  agentName?: string;
  error?: string;
}

export type StreamHandler = (event: StreamEvent) => void;

/**
 * Abstract base for streaming responses.
 */
export abstract class Stream {
  abstract [Symbol.asyncIterator](): AsyncIterator<StreamEvent>;
  
  /**
   * Collect all chunks into a single string
   */
  async collect(): Promise<string> {
    let result = '';
    for await (const event of this) {
      if (event.type === 'chunk' && event.delta) {
        result += event.delta;
      }
    }
    return result;
  }
}

/**
 * Create a simple in-memory stream from an array of events
 */
export function createStream(events: StreamEvent[]): Stream {
  return new (class extends Stream {
    private eventList = events;
    private index = 0;

    async *[Symbol.asyncIterator](): AsyncIterator<StreamEvent> {
      while (this.index < this.eventList.length) {
        yield this.eventList[this.index++];
      }
    }
  })();
}

/**
 * Wrap a ReadableStream as a Stream
 */
export function fromReadableStream(stream: ReadableStream<string>): Stream {
  const reader = stream.getReader();
  
  return new (class extends Stream {
    async *[Symbol.asyncIterator](): AsyncIterator<StreamEvent> {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          yield { type: 'chunk', delta: value };
        }
      } finally {
        reader.releaseLock();
      }
    }
  })();
}
