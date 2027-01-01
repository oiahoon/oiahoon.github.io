# 公开目录与私有快照

## 发布

照常发布 Markdown 和照片。文章仍使用原署名，关于页的 Person 标识关联作者。只在有实质修订时添加 `updated: 2027-01-01` 这样的日期，不能早于原文日期。未知的修订时间留空。

- `/timeline/` 按年份汇总笔记与摄影。关于页提供入口。主题选读在 `src/utils/archive.ts` 维护，文章结尾的接续链接在 PostLayout 中挑选。
- `/llms.txt` 提供选读链接，`/archive.json` 列出公开作品。文章的 `/posts/<slug>.md` 保留来源链接，不含 frontmatter 和 HTML 注释。MDX 不导出源码。Markdown 正文视为公开资料，请将私密内容放在仓库外。
- 网站地图为 `https://notes.miaowu.org/sitemap-index.xml`。部署后在已验证的站长后台检查收录。抓取许可不保证被引用。
- 发布前运行 `npm run check:content-health`、`npm run build` 和 `npm run check:archive`。新增页面时同步更新 docs/README.md 的页面数。

## 本机快照

使用 Node 24、Git 和 curl，在已提交的干净检出中安装锁定依赖后运行 `npm run backup:private`。仅独立执行该命令时才备份，部署过程不会下载摄影或上传备份。每次在用户主目录 JoeyNotesBackups 下新建带有 UTC 时间和提交号的文件夹，保留旧快照。

- site 是本地浏览版，使用归档的照片。快照构建时清空 PUBLIC_PHOTO_ORIGIN，直接包含所有本站摄影尺寸。迁移前保存的高分辨率 JPEG 和相机原件仍需独立保留。外站引用仍需联网。
- history.bundle 含当前提交及其可达的 Git 历史，可能有不再公开的内容。不要发布整个快照。需要异地容灾时，将快照加密复制到另一块私人存储。
- manifest.json 记录本地照片文件数、外链图片下载尺寸和未获取的图片。图片缺失会保留其余内容并返回非零退出码，离线页使用占位图。新增图片托管域名时同步检查脚本的来源白名单。未完成的快照以 .partial 结尾。
- 在快照目录执行 `shasum -a 256 -c SHA256SUMS` 检查完整性。运行 `python3 -m http.server 8173 --bind 127.0.0.1 --directory site`，打开 http://127.0.0.1:8173/ 。使用 `git clone history.bundle restored` 恢复源文件。

## 搜索与引用巡检

- 首页、栏目、文章、摄影和至少有两篇公开作品的标签进入站点地图。旧分页、只有一篇作品的标签及离线页保留网址并使用 `noindex, follow`。不要在 robots.txt 中拦截这些页面，否则搜索引擎看不到指令。
- 在 `src/utils/archive.ts` 维护主题和作品 ID。时间线、llms.txt、archive.json 和页面里的关联网址共用公开作品列表。只使用已公开的文字和经确认的拍摄信息。
- `npm run check:archive` 检查构建产物。`npm run check:search-live` 只读访问正式站，检查站点地图页面、图片、文章 Markdown、作者与目录入口和不索引的样本。请求标识为 JoeyNotesSiteCheck，请先读取流量统计。以后启用图片域名时，执行巡检也要传入同一个 PUBLIC_PHOTO_ORIGIN。
- 主分支发布稿件后，Notify IndexNow 会等待正式域名的 archive.json 对应本次提交，校验站点所有权后向 IndexNow 提交新增或更新的公开作品和相关栏目。草稿、已删稿件和仅改模板的提交不会触发网址通知。HTTP 200 表示收到，202 表示待验证。Google 搜索另查 Search Console，提交不能保证收录。
- INDEXNOW_KEY 使用相同的 48 位十六进制随机值，分别作为 Vercel 的生产敏感变量和 GitHub Actions 仓库密钥保存。仅在生产构建生成协议要求的根目录验证文件。轮换时同步更新两处并重新部署，勿把值写进源码、截图或日志。
- 站点只在正式域名启用 Vercel Web Analytics，不采集自定义事件。每周分开核对 Google 和 Bing 索引覆盖、搜索展现与点击、AI 引用、流量来源及机器人请求。核对日期、统计窗口和报告是否仍在处理。只有明确引用记录才计作 AI 引用。
