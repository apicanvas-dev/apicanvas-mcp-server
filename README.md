# @apicanvas/mcp-server

[中文说明](./README_CN.md) | **English**

[![apicanvas-dev/apicanvas-mcp-server MCP server](https://glama.ai/mcp/servers/apicanvas-dev/apicanvas-mcp-server/badges/score.svg)](https://glama.ai/mcp/servers/apicanvas-dev/apicanvas-mcp-server)

Zero-dependency **Model Context Protocol (MCP)** server connecting **Cursor**, **Claude Desktop**, **Windsurf**, and any MCP-compatible AI agent to **[API Canvas](https://apihuabu.cc/?lang=en)** — **600+ unified cloud AI video, image, 2K/4K upscale & audio generation endpoints** with **instant 0-second auto-refund** on failed or rejected jobs.

## Glama MCP Server Listing

Explore **[API Canvas MCP Server on Glama](https://glama.ai/mcp/servers/apicanvas-dev/apicanvas-mcp-server)** before installing locally:
- Browse all 6 exposed tools and inspect the automated quality, license, and maintenance scores.
- Test the server online with [Glama MCP Inspector](https://glama.ai/mcp/inspector).

<a href="https://glama.ai/mcp/servers/apicanvas-dev/apicanvas-mcp-server">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/apicanvas-dev/apicanvas-mcp-server/badge" alt="API Canvas MCP Server" />
</a>

## Available Tools

| Tool | Description |
|---|---|
| `apicanvas_list_models` | Query live online endpoints (`video` / `image` / `audio`) with pricing notes & real-time health status. |
| `apicanvas_quote` | Zero-charge pre-flight cost estimate (`POST /v1/quote`) before submitting any job. |
| `apicanvas_generate_image` | Generate high-resolution images with optional reference image URLs and automatic signed download URL retrieval. |
| `apicanvas_generate_video` | Generate text-to-video, image-to-video, or audio-synced video clips with idempotent `requestKey`. |
| `apicanvas_generate_audio` | Generate music tracks, instrumental BGM, or sound effects (`inspiration` / `custom` / `sound`). |
| `apicanvas_get_task` | Poll task completion and retrieve signed download URLs. |

## Quick Setup

1. Create a free account (Google 1-click or email) and generate an API key (`sk-hb-...`) at **[https://apihuabu.cc/?lang=en](https://apihuabu.cc/?lang=en)**.
2. Add to your MCP client configuration (Claude Desktop / Cursor / Windsurf / Antigravity):

```json
{
  "mcpServers": {
    "apicanvas": {
      "command": "node",
      "args": ["/path/to/apicanvas-mcp-server/bin/apicanvas-mcp.mjs"],
      "env": {
        "API_CANVAS_KEY": "sk-hb-your-api-key"
      }
    }
  }
}
```

Or run directly via GitHub clone (Node.js 18+, **zero npm dependencies required**):

```bash
git clone https://github.com/apicanvas-dev/apicanvas-mcp-server.git
cd apicanvas-mcp-server
npm test
```

## Compliance & Terms
All API requests are governed by the [API Canvas Terms of Service](https://apihuabu.cc/?lang=en) and automated safety moderation. Do not generate unlawful, infringing, or unauthorized content.

## License
MIT
