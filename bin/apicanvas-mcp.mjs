#!/usr/bin/env node
import readline from 'node:readline';
import { ApiCanvasClient } from '../src/client.mjs';

const SERVER_INFO = {
  name: 'apicanvas-mcp-server',
  version: '1.0.0',
};

const PROTOCOL_VERSION = '2024-11-05';

export const TOOLS = [
  {
    name: 'apicanvas_list_models',
    description:
      'List live cloud AI video, image, upscale, and audio generation models available on API Canvas (https://apihuabu.cc/?lang=en), including live pricing notes and status telemetry.',
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['all', 'video', 'image', 'audio'], default: 'all' },
        status: { type: 'string', enum: ['all', 'green'], default: 'all' },
        keyword: { type: 'string', description: 'Optional case-insensitive filter string' },
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 25 },
      },
    },
  },
  {
    name: 'apicanvas_quote',
    description:
      'Get an exact zero-charge pre-flight cost quote (POST /v1/quote) for an image, video, upscale, or audio job before queuing.',
    inputSchema: {
      type: 'object',
      required: ['modelId'],
      properties: {
        modelId: { type: 'string', description: 'Target model ID from apicanvas_list_models' },
        prompt: { type: 'string' },
        ratio: { type: 'string', description: 'Aspect ratio e.g. 16:9, 9:16, 1:1' },
        size: { type: 'string', description: 'Resolution e.g. 720P, 1080P, 2K, 4K' },
        duration: { type: 'integer', description: 'Video duration in seconds' },
        count: { type: 'integer', description: 'Image count (1-4)' },
      },
    },
  },
  {
    name: 'apicanvas_generate_image',
    description:
      'Submit a cloud AI image generation job via API Canvas (instant auto-refund on failure or rejection). Optionally waits for completion and returns signed download URLs.',
    inputSchema: {
      type: 'object',
      required: ['modelId', 'prompt'],
      properties: {
        modelId: { type: 'string' },
        prompt: { type: 'string' },
        ratio: { type: 'string', default: '16:9' },
        size: { type: 'string', default: '2K' },
        count: { type: 'integer', minimum: 1, maximum: 4, default: 1 },
        image_urls: { type: 'array', items: { type: 'string' }, description: 'Optional HTTPS reference image URLs' },
        requestKey: { type: 'string', description: 'Optional idempotency key (8-100 chars)' },
        wait: { type: 'boolean', default: true, description: 'Wait for task completion and return signed download URLs' },
      },
    },
  },
  {
    name: 'apicanvas_generate_video',
    description:
      'Submit a cloud AI text-to-video, image-to-video, or audio-synced video generation job via API Canvas (instant auto-refund on failure or rejection).',
    inputSchema: {
      type: 'object',
      required: ['modelId', 'prompt'],
      properties: {
        modelId: { type: 'string' },
        prompt: { type: 'string' },
        ratio: { type: 'string', default: '16:9' },
        size: { type: 'string', default: '720P' },
        duration: { type: 'integer', default: 5 },
        image_urls: { type: 'array', items: { type: 'string' }, description: 'Optional HTTPS reference or keyframe URLs' },
        generateAudio: { type: 'boolean', default: false },
        requestKey: { type: 'string' },
        wait: { type: 'boolean', default: false, description: 'Set true to poll until finished; false returns taskId immediately' },
      },
    },
  },
  {
    name: 'apicanvas_generate_audio',
    description:
      'Generate cloud AI music, instrumental BGM, or sound effects via API Canvas (instant auto-refund on failure).',
    inputSchema: {
      type: 'object',
      required: ['modelId', 'prompt'],
      properties: {
        modelId: { type: 'string' },
        prompt: { type: 'string' },
        audioMode: { type: 'string', enum: ['inspiration', 'custom', 'sound'], default: 'inspiration' },
        make_instrumental: { type: 'boolean', default: true },
        tags: { type: 'string', default: 'cinematic, instrumental' },
        title: { type: 'string' },
        requestKey: { type: 'string' },
        wait: { type: 'boolean', default: false },
      },
    },
  },
  {
    name: 'apicanvas_get_task',
    description:
      'Check status of an API Canvas task and retrieve temporary signed download URLs once completed (auto-refunded if failed or rejected).',
    inputSchema: {
      type: 'object',
      required: ['taskId'],
      properties: {
        taskId: { type: 'string' },
      },
    },
  },
];

export async function handleToolCall(client, name, args = {}) {
  switch (name) {
    case 'apicanvas_list_models':
      return client.listModels(args);

    case 'apicanvas_quote': {
      const payload = { ...args };
      return client.quote(payload);
    }

    case 'apicanvas_generate_image': {
      const { wait = true, ...payload } = args;
      const task = await client.submit('/v1/images/generations', payload);
      return wait ? client.waitForTask(task.id, { pollIntervalMs: 3000 }) : task;
    }

    case 'apicanvas_generate_video': {
      const { wait = false, ...payload } = args;
      const task = await client.submit('/v1/videos/generations', payload);
      return wait ? client.waitForTask(task.id, { pollIntervalMs: 4000 }) : task;
    }

    case 'apicanvas_generate_audio': {
      const { wait = false, audioMode = 'inspiration', prompt, ...rest } = args;
      const payload = { ...rest, audioMode };
      if (audioMode === 'inspiration') payload.gpt_description_prompt = prompt;
      else payload.prompt = prompt;
      const task = await client.submit('/v1/audio/generations', payload);
      return wait ? client.waitForTask(task.id, { pollIntervalMs: 4000 }) : task;
    }

    case 'apicanvas_get_task':
      return client.getTask(args.taskId, { includeDownloadUrls: true });

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export async function handleJsonRpcMessage(client, msg) {
  if (!msg || typeof msg !== 'object') return null;
  const { id, method, params } = msg;

  // Notifications have no id and require no response
  if (id === undefined || id === null) return null;

  try {
    if (method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const data = await handleToolCall(client, toolName, toolArgs);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  } catch (err) {
    if (method === 'tools/call') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: `Error: ${err.message}` }],
        },
      };
    }
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32000, message: err.message || 'Internal error' },
    };
  }
}

export function startStdioServer(client = new ApiCanvasClient()) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return;
    }
    const resp = await handleJsonRpcMessage(client, parsed);
    if (resp) process.stdout.write(`${JSON.stringify(resp)}\n`);
  });
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('apicanvas-mcp.mjs')) {
  startStdioServer();
}
