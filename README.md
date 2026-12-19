# Youngkx

这是我的个人博客。我在这里写 OI、C/C++ 等学习笔记。

[博客首页](https://www.youngkx.cn/) · [全部文章](https://www.youngkx.cn/articles/) · [影像馆](https://www.youngkx.cn/gallery/) · [友链](https://www.youngkx.cn/links/) · [文件仓库](https://www.youngkx.cn/repo/)

## 本地开发

使用 Node.js 22 和 npm 11.16.0。在仓库根目录运行 `npm ci` 安装依赖，再运行 `npm run dev` 打开 [本地站点](http://localhost:3000/)。

需要调试评论、友链管理或文件仓库时，先运行 `npm run build`，再运行 `npm run preview:test` 启动 [本地 Worker](http://127.0.0.1:8787/)。本地预览使用独立存储。

## 代码目录

| 目录                                    | 内容                                                                                                                    |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| [app](app/)                             | Next.js 路由、布局、页面样式和影像馆                                                                                    |
| [components](components/)               | 首页 `home`、文章 `articles`、友链 `links`、文件仓库 `repo`、站点导航与会话 `site`、通用控件 `ui`、人物插画 `mini-kian` |
| [content](content/)                     | [Markdown 文章](content/posts/)、历史文章、友链快照和首页气泡文案                                                       |
| [lib](lib/)                             | 文章解析、站点数据和共享逻辑                                                                                            |
| [public](public/)                       | 图片、字体等静态资源                                                                                                    |
| [cloudflare](cloudflare/)               | Worker 入口、接口和数据库迁移                                                                                           |
| [scripts](scripts/)                     | 素材生成、友链同步、性能检查和缓存清理                                                                                  |
| [tests](tests/) · [config](config/)     | 单元测试、浏览器回归、测试数据及 ESLint 和测试配置                                                                      |
| [.github/workflows](.github/workflows/) | 质量检查与友链发布工作流                                                                                                |

## 验证与维护

- `npm run check` 和 `npm run lint` 检查类型和代码规范。
- `npm run test` 运行单元测试。先构建站点，再用 `npm run test:e2e` 检查桌面和手机端。
- [更新日志](docs/CHANGELOG.md) · [操作维护指南](docs/操作维护指南.md) · [影像馆](docs/gallery.md) · [文章互动](docs/article-interactions.md) · [文件仓库界面](docs/file-repository-ui.md) · [文件仓库接口](docs/file-repository-api.md)

## 文章许可

除另有说明外，博客原创文字采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans) 许可。分享时请署名 Youngkx，并附上原文链接。
