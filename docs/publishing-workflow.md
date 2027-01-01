# 内容发布流程

**更新日期**：2026-08-17
**目标**：记录当前手动发布文章和摄影作品的稳定流程，降低漏字段、路径错误和发布回归风险。

## 内容模型

所有内容都存放在：

```text
src/content/posts/
```

内容 schema 定义在：

```text
src/content/config.ts
```

文章和摄影共用同一个 collection：

- 普通文章默认 `type: article`
- 摄影作品使用 `type: photography`
- `draft: true` 表示不发布
- `draft: false` 表示发布

## 发布普通文章

### 1. 创建草稿

推荐使用模板脚本：

```bash
npm run new:post -- "文章标题"
```

脚本会在 `src/content/posts/` 生成 `draft: true` 的草稿，避免误发布。

如果手动创建，建议文件名：

```text
YYYY-MM-DD-slug.md
```

### 2. 填写 frontmatter

模板脚本会预填基础 frontmatter。手动创建时可参考：

```yaml
---
title: 文章标题
subtitle: 可选副标题
author: Joey
date: 2026-04-19
tags:
  - Notes
lang: zh
draft: true
description: 用一句话概括这篇文章。
---
```

确认发布时再把 `draft` 改为 `false`。

### 3. 编写正文

正文使用 Markdown。建议：

- 标题层级从 `##` 开始，不在正文里重复页面 `h1`。
- 代码块写明语言，例如 ````ruby`。
- 行内代码只用于短变量、命令、字段名。
- 图片使用站内路径或稳定的外部 URL。

### 4. 发布前检查

运行：

```bash
npm run check:content-health
npm run build
```

如果只是改文案，也至少运行：

```bash
npm run check:content-health
```

### 5. 提交和部署

```bash
git add src/content/posts/<file>.md
git commit -m "content: add article title"
git push origin master
```

## 发布摄影作品

### 1. 准备自己的照片

相册默认从本站读取网页尺寸的照片。原片和高质量导出文件放在仓库外，并另做私人备份。想同时在 Unsplash 展示的作品可独立上传，在博客保留作品链接、作者主页和署名。不使用 Unsplash 时可直接用 `npm run new:photo` 建稿，跳到第 3 步。

### 2. 手动增量同步

首次同步前在 Unsplash Developer 页面创建应用并取得 Access Key。复制 `.env.example` 为 `.env`，填写 `UNSPLASH_ACCESS_KEY` 和 `UNSPLASH_USERNAME`（默认 onice）。`.env` 已由 Git 忽略，密钥只用于本机同步。

同步不会在 `npm run build`、Git push 或定时任务中自动运行。上传新照片后，由发布者显式执行：

```bash
# 只查看将新增哪些草稿，不写文件
npm run photos:unsplash:sync -- --dry-run

# 创建缺失的摄影草稿
npm run photos:unsplash:sync
```

也可以限制单次创建数量：

```bash
npm run photos:unsplash:sync -- --limit=5
```

检查当前仓库的 EXIF 覆盖率不需要 Access Key：

```bash
npm run photos:exif:audit
```

历史作品需要读取每张照片的详情接口才能可靠取得 EXIF。配置 Access Key 后，建议按 40 张一批先预览再回填：

```bash
npm run photos:unsplash:sync -- --backfill-exif --dry-run --limit=40
npm run photos:unsplash:sync -- --backfill-exif --limit=40
```

回填只会补充现有 Markdown 的 `camera` 区块，不会覆盖已有机型、删除内容或触发下载追踪。

脚本通过 Unsplash 官方 API 分页读取账号照片，先按作品 ID 去重，兼容没有 ID 的旧图床路径，只为新增照片生成 `draft: true` 的 Markdown；不会覆盖或删除已有内容。图片 URL 保留 API 返回的 `ixid`，并添加响应式图片需要的格式、宽度和质量参数。正式写入新作品时，脚本还会调用 Unsplash 的下载追踪端点。

### 3. 从自己的导出文件生成网页图

```bash
npm run photos:prepare -- /path/to/your-export.jpg photo-slug
```

输入照片按正确朝向至少宽 1600 像素，建议 2400 或以上。每张图用独立的小写英文、数字、连字符或下划线标识。生成的 `public/photos/works/<slug>/<hash>/` 只含去除 EXIF 的网页图，保留比例并转换成 sRGB。生成过程不会连接 Unsplash。将命令输出的 src、width、height、color 填入草稿对应的 gallery 条目，替换草稿预览网址，保留 alt、caption 与 unsplash 字段。公开目录会整个部署，确认可公开后再生成，重新处理时清理不再引用的旧目录。勿提交私人原件。

列表和详情按需选用 448、768、1152 或 1600 像素宽的 AVIF。不支持 AVIF 时用 448 或 1600 像素的 WebP。打开灯箱时才请求 2400 像素的 AVIF，源文件不足时使用 1600 像素版本。可公开的相机信息仍由稿件提供。

同步后打开新生成的 `src/content/posts/*.md`，检查并完善：

- 标题、描述和地点。
- `gallery` 的 alt、caption、宽高。
- `unsplash` 的照片、作者与个人页信息。
- 可选的相机、镜头和曝光信息。

确认无误后再把 `draft: true` 改为 `draft: false`。

发布前运行 `npm run check:content-health`、`npm run build`、`npm run check:archive` 和 `npm run check:ui`。构建会拒绝直接发布 Unsplash 的 API 预览图，归档检查会核实公开目录中的文件及内容指纹。

#### 将来迁移到 R2

先把 `public/photos/works/` 原样复制到桶的 `photos/works/` 前缀，保留文件名、路径及 image/avif 和 image/webp 类型。指纹目录可设置 `Cache-Control: public, max-age=31536000, immutable`。通过自有 HTTPS 域名核对文件后，设置构建变量 `PUBLIC_PHOTO_ORIGIN=https://img.example.com` 并重新构建，值不带子路径。相册、灯箱、分享预览、结构化数据、归档和图片站点地图会一起切换。保留仓库副本和原站地址，清空变量重新构建即可回退。若将来要移除仓库副本，先为归档检查和私有备份增加从独立存储恢复文件的步骤。

### 4. 摄影 frontmatter 参考

```yaml
---
author: Joey
date: 2026-04-19
tags:
  - 摄影
type: photography
gallery:
  - src: "/photos/works/photo-slug/012345abcdef/1600.webp"
    width: 4000
    height: 3000
    color: "#494e51"
    alt: 夜色中的街道和一扇亮灯的窗
    caption: 下班路上
camera:
  model: "Camera Model"
  lens: "Lens Model"
  settings: "ISO 100, f/2.8, 1/250s"
location: "可选地点"
publishedDate: "April 19, 2026"
unsplash:
  id: "UnsplashPhotoId"
  photoUrl: "https://unsplash.com/photos/UnsplashPhotoId"
  profileUrl: "https://unsplash.com/@onice"
  photographer: "Joey Huang"
draft: true
description: 摄影作品。
---
```

说明：

- 没有标题时可以不写 `title`，页面不会强制显示“未命名作品”。
- `gallery` 第一张会作为封面和详情页首图。
- `tags` 至少保留 `摄影`，其他标签按需添加。
- EXIF 信息应尽量简洁，不需要重复写“相机”等描述词。
- 确认发布时再把 `draft` 改为 `false`。

### 5. 摄影发布前检查

必须检查：

- 摄影草稿中的 Unsplash 预览地址是否已替换为自己的网页图。
- Unsplash 来源和摄影师链接是否完整。
- `gallery[0]` 是否存在。
- 图片体积是否过大。
- 手机端详情页是否可用。
- 摄影列表页是否因为新图比例出现奇怪空白。

建议运行：

```bash
npm run check:content-health
npm run build
```

### 6. 提交和部署

```bash
git add src/content/posts
git commit -m "content: add photography work"
git push origin master
```

## 无标题摄影作品注意事项

摄影作品可以不写 `title`，但必须保证页面 fallback 正常：

- 浏览器标题不能出现 `undefined`。
- 列表和详情页不应强制显示“未命名作品”。
- 发布后要打开详情页检查标题栏和分享预览。

## 发布后检查

发布后建议检查：

- 首页是否正常。
- `/articles/` 是否正常。
- `/photography/` 是否正常。
- 新文章或新摄影详情页是否可打开。
- 手机端摄影页是否能打开导航和灯箱。
- 浏览器 console 是否有新增 404。
- 无标题摄影作品是否没有 `undefined` 标题。
- 摄影列表中日期是否没有重复出现。

## 回滚流程

如果发布后发现问题：

```bash
git log --oneline -5
git revert <commit>
git push origin master
```

不要直接删除远端历史，优先使用 `git revert`。

## 已有自动化

- `npm run new:post -- "文章标题"`：生成普通文章草稿模板。
- `npm run new:photo -- "可选标题"`：生成摄影作品草稿模板。
- `npm run check:content-health`：检查 title、description、tags、日期、重复 slug、摄影 gallery、摄影标签、本地图片路径等发布风险。
- `npm run photos:unsplash:sync`：从 Unsplash 官方 API 增量生成摄影草稿，仅在手动执行时同步。
- `npm run photos:sync`：从本地照片生成摄影内容的备用流程。

## 后续可优化

- 增加可选的浏览器回归脚本，覆盖文章页、摄影列表页和摄影详情页移动端。
