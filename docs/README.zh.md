# RinsePair 清洁活动记录

[志愿清洁版](https://rinsepair.flllllllly.chatgpt.site/#cleanup) · [清洗团队版](https://rinsepair.flllllllly.chatgpt.site/) · [中文使用统计](https://rinsepair.flllllllly.chatgpt.site/impact?lang=zh) · [English](../README.md)

活动前后各拍一张照片，尽量保持角度一致。工具在本机比较画面并建议配对。请逐组确认位置和先后顺序，手动调整有误的图片，缺图时留空。导出 PDF 或 JPG 前请检查人脸、车牌、门牌、倒影和联系方式。示例图片由 AI 生成。

## 在电脑上运行

使用 Node.js 22.13 或更高版本。构建和测试只使用内置模块，无需下载依赖或连接正式数据库。

| 命令 | 用途 |
|---|---|
| `npm test` | 构建并检查配对、人工核对、备份、离线隔离和统计 |
| `npm run check:release` | 比对第 6 版的 4 个文件摘要，确认可重建 |
| `npm start` | 启动本机预览，按终端显示的地址打开 |
| `npm run build` | 生成独立 HTML 和网站服务程序 |

离线中文版在 `dist/RinsePair-zh.html`，英文版在 `dist/RinsePair.html`。在线版的分享按钮和二维码只指向已公开的网址。请将私人工单、真实照片和活动记录保存在仓库之外。

统计默认关闭。自愿参加后，每一项按浏览器去重。跨设备可能重复，多人共用设备可能少算。示例和自选照片两组会重叠。实际使用人数应另请活动负责人确认。测试库只在内存中运行，关闭预览服务即清空。

项目开发和测试使用了 AI 辅助。仓库保留可复现的代码快照，原有网站的部署和访问权限独立管理。
