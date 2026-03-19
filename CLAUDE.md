# 晓晓 —— 企业微信智能机器人

## 技术栈

- **运行时**: Node.js + TypeScript
- **核心 SDK**: `@wecom/aibot-node-sdk` — 官方企业微信 AI 机器人 SDK，基于 WebSocket 长连接
- **构建**: `tsc`，开发热重载: `tsx watch`

## 项目结构

```
src/
├── index.ts           # 入口：创建 WSClient、注册处理器、管理连接生命周期
├── config.ts          # 从 .env 读取配置，缺少必填项时启动报错
└── handlers/
    ├── message.ts     # 消息处理：text / voice / image / file / mixed
    └── event.ts       # 事件处理：enter_chat / template_card_event / feedback_event
```

## 配置

复制 `.env.example` 为 `.env` 并填写：

```
WECOM_BOT_ID=...      # 企业微信后台「智能机器人」获取
WECOM_BOT_SECRET=...  # 同上
BOT_NAME=晓晓         # 机器人名称（可选，默认晓晓）
```

## 常用命令

```bash
npm run dev    # 开发模式（文件变更自动重启）
npm run build  # 编译到 dist/
npm start      # 运行编译产物
```

## 部署

服务以 systemctl 托管，**每次修改代码后需要重新构建并重启服务**：

```bash
npm run build && sudo systemctl restart weixin-xiaoxiao
```

其他常用命令：

```bash
sudo systemctl status weixin-xiaoxiao   # 查看运行状态
sudo journalctl -u weixin-xiaoxiao -f   # 实时查看日志
```

## 连接机制

SDK 自动处理以下内容，无需手动干预：

- WebSocket 连接到 `wss://openws.work.weixin.qq.com`
- 连接后自动发送认证帧（botId + secret）
- 心跳保活（默认 30s 间隔）
- 断线指数退避重连（1s→2s→4s→…→30s 上限），当前配置为无限重连

## 消息处理

### 已实现

| 消息类型 | 处理逻辑 |
|---------|---------|
| `message.text` | 打印日志，流式回复原文 |
| `message.voice` | 打印日志（含转写文字），流式回复转写内容 |
| `message.image` | 打印日志，暂不回复 |
| `message.file` | 打印日志，暂不回复 |
| `message.mixed` | 打印日志，暂不回复 |
| `event.enter_chat` | 发送欢迎语（用户当天首次进入单聊触发） |
| `event.template_card_event` | 打印日志（用户点击卡片按钮） |
| `event.feedback_event` | 打印日志（用户反馈） |

### 回复方式

- **流式文本回复**: `client.replyStream(frame, generateReqId('stream'), content, true)`
- **欢迎语**: `client.replyWelcome(frame, { msgtype: 'text', text: { content } })`（须在 `enter_chat` 事件 5 秒内调用）
- **主动推送**: `client.sendMessage(chatid, { msgtype: 'markdown', markdown: { content } })`

### 平台注意事项

- 所有经 `aibot_respond_msg` 通道的回复，企业微信平台会自动标注「由 AI 生成」，无法关闭，这是平台合规要求
- `frame.body.chatid` 为群聊 ID，`frame.body.from.userid` 为发送者 ID，单聊时 `chatid` 为空

## 扩展指南

**添加新的消息处理逻辑**：在 `src/handlers/message.ts` 对应的事件回调中添加。

**添加新的事件处理逻辑**：在 `src/handlers/event.ts` 对应的事件回调中添加。

**新增功能模块**（如 LLM 对接、数据库、定时任务等）：在 `src/` 下新建目录，在 `index.ts` 或对应 handler 中引入。
