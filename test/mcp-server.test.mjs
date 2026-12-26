import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { ApiCanvasClient } from '../src/client.mjs';
import { handleJsonRpcMessage, TOOLS } from '../bin/apicanvas-mcp.mjs';

describe('apicanvas-mcp-server', () => {
  it('handles initialize, tools/list, quote, generate_image, and download URL retrieval', async () => {
    const server = http.createServer((req, res) => {
      res.setHeader('Content-Type', 'application/json');
      if (req.url.startsWith('/v1/models')) {
        return res.end(JSON.stringify({
          data: [{ id: 'prod_demo_img', name: 'Demo Image 2K', kind: 'image', priceNote: '¥0.12/img', modelStatus: { level: 'green' } }],
        }));
      }
      if (req.url === '/v1/quote') {
        return res.end(JSON.stringify({ amountYuan: 0.12, coins: 1.2 }));
      }
      if (req.url === '/v1/images/generations') {
        return res.end(JSON.stringify({ id: 't_img_001', status: 'queued' }));
      }
      if (req.url === '/v1/tasks/t_img_001') {
        return res.end(JSON.stringify({
          id: 't_img_001',
          status: 'completed',
          outputs: [{ assetId: 'ast_001', kind: 'image' }],
        }));
      }
      if (req.url === '/v1/assets/ast_001/download') {
        return res.end(JSON.stringify({ url: 'https://media.apihuabu.cc/signed/ast_001.png' }));
      }
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'Not found' }));
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    try {
      const client = new ApiCanvasClient({ apiKey: 'sk-hb-test-key', baseUrl: `http://127.0.0.1:${port}` });

      const init = await handleJsonRpcMessage(client, { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
      assert.equal(init.result.serverInfo.name, 'apicanvas-mcp-server');

      const listTools = await handleJsonRpcMessage(client, { jsonrpc: '2.0', id: 2, method: 'tools/list' });
      assert.equal(listTools.result.tools.length, TOOLS.length);

      const modelsRes = await handleJsonRpcMessage(client, {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'apicanvas_list_models', arguments: { kind: 'image' } },
      });
      const modelsJson = JSON.parse(modelsRes.result.content[0].text);
      assert.equal(modelsJson.items[0].id, 'prod_demo_img');

      const imgRes = await handleJsonRpcMessage(client, {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'apicanvas_generate_image', arguments: { modelId: 'prod_demo_img', prompt: 'Studio portrait', wait: true } },
      });
      const imgJson = JSON.parse(imgRes.result.content[0].text);
      assert.equal(imgJson.status, 'completed');
      assert.equal(imgJson.downloads[0].url, 'https://media.apihuabu.cc/signed/ast_001.png');
    } finally {
      server.close();
    }
  });
});
