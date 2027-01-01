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
