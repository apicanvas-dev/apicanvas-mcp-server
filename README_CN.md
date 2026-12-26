# @apicanvas/mcp-server（API画布零依赖 MCP 服务）

**中文说明** | [English](./README.md)

零第三方 npm 依赖的标准 **Model Context Protocol (MCP)** 服务，让 **Cursor、Claude Desktop、Windsurf、Antigravity** 等 AI 客户端一键调用 **[API画布（apihuabu.cc）](https://apihuabu.cc/)** 云端 600+ 文生视频、图生视频、2K/4K 超分、商业生图与 AI 配乐音效接口，支持提交前精准报价与**失败/拒单 0 秒自动退币**。

## 内置工具
- `apicanvas_list_models`：拉取实时在架视频/图像/音频线路列表与参考状态
- `apicanvas_quote`：提交前 0 扣费精准报价（`POST /v1/quote`）
- `apicanvas_generate_image`：云端生图并返回签名直链
- `apicanvas_generate_video`：云端文生/图生/音画视频生成
- `apicanvas_generate_audio`：云端纯乐 BGM / 歌曲 / 音效生成
- `apicanvas_get_task`：查询异步任务终态并获取签名下载直链

## 快速配置
前往 **[https://apihuabu.cc/](https://apihuabu.cc/)** 注册（支持 Google 一键登录或邮箱注册）获取 `sk-hb-...` 密钥，在 MCP 客户端配置中填入 `API_CANVAS_KEY` 即可运行（需 Node.js 18+，无需 `npm install` 第三方依赖）。

## 合规声明
所有调用均遵循 API画布平台《服务条款》与内容安全审核规范，严禁生成违法、侵权或未授权肖像内容。
