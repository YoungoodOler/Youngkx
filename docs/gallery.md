# 影像馆维护流程

适用于在本地添加、修改、排序或下架影像作品的 agent。以下命令在项目根目录的 PowerShell 中运行。本机项目位于 `D:\youngkx`。示例文件名和 ID 只用于说明，执行时换成当次任务的值。

## 1. 确定本次要处理的文件

1. 先看 `git status --short`，记录已有改动和未跟踪文件。读取 [照片清单](../app/gallery/photos.json)、[视频清单](../app/gallery/media.ts) 和 [媒体目录](../public/gallery/)。以当前文件为准，不依赖上一次会话或临时构建目录。
2. 只处理用户指定的文件或目录。批量导入时先列出候选文件，按路径稳定排序，按内容排除重复。用户指定相册名时优先使用该名称，按多个子目录导入时可用子目录名。实况照片配套的 MOV 不自动当成视频发布。保留原件，不把素材目录、原始照片、MP4 或临时文件拷入公开目录。
3. 新作品使用全站唯一且稳定的 ID，例如 `sea-sunset-01`。只用小写英文字母、数字和连字符。检查两份清单、现有文件和同批作品，避开 `u-` 前缀、`feature` 和 `-thumb` 后缀。重复执行前先核对已有记录，避免重复导入或误覆盖。已有作品改标题、换分类或换文件时沿用原 ID。
4. 仅预览或本地整理时不写云端。需要上线时按第 5 节发布。用户已明确授权的范围内直接完成，不重复要求用户手动转码、编辑 JSON 或上传。

## 2. 添加照片

每张照片生成 `public/gallery/<id>.webp` 和 `public/gallery/<id>-thumb.webp`。先校正 EXIF 方向，再按原比例缩小，禁止裁切、拉伸和放大。两份都去除 EXIF 和 GPS。沿用现有导出规格，大图最长边 2160，缩略图放进 720 × 960 的边界内。宽高填最终大图的实际像素值。

下面的例子将单张照片导出到独立临时目录。批量处理时可在同一脚本中循环。用已有的 Pillow 和 pillow-heif 环境，缺少时可在临时目录建立虚拟环境，不要为此修改站点依赖。

```powershell
$src = 'D:\媒体\示例\落日.HEIC'
$id = 'sea-sunset-01'
$stage = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $stage | Out-Null
$python = 'python'
& $python -c "import PIL, pillow_heif" 2>$null
if ($LASTEXITCODE -ne 0) {
    $venv = Join-Path $stage 'venv'
    py -3 -m venv $venv
    if ($LASTEXITCODE -ne 0) { throw '无法创建临时 Python 环境' }
    $python = Join-Path $venv 'Scripts\python.exe'
    & $python -m pip install Pillow pillow-heif
    if ($LASTEXITCODE -ne 0) { throw '照片处理依赖安装失败' }
}
@'
from pathlib import Path
import sys
from PIL import Image, ImageOps
from pillow_heif import register_heif_opener
register_heif_opener()
source, key, directory = sys.argv[1:]
with Image.open(source) as im:
    image = ImageOps.exif_transpose(im)
    alpha = "A" in image.getbands() or "transparency" in image.info
    image = image.convert("RGBA" if alpha else "RGB")
    image.info.clear()
    for suffix, bounds, quality in [("", (2160, 2160), 89), ("-thumb", (720, 960), 82)]:
        output = Path(directory) / (key + suffix + ".webp")
        image.thumbnail(bounds, Image.Resampling.LANCZOS)
        image.save(output, quality=quality, exif=b"")
        print(output, image.size)
'@ | & $python - $src $id $stage
if ($LASTEXITCODE -ne 0) { throw '照片导出失败' }
```

确认解码成功、方向正确、两张图比例与原始画面一致后，将这两个文件复制到 `public/gallery/`。遇到同名文件先区分新增和替换。解码失败的照片不要写入清单，记录文件名和原因。

在 `app/gallery/photos.json` 的数组中加入对应对象。按实际画面和用户要求填写标题、相册、替代文本和尺寸。以下尺寸仅作示例。

```json
{
  "id": "sea-sunset-01",
  "title": "退潮以后",
  "subtitle": "海",
  "alt": "夕阳下露出水面的礁石",
  "width": 2160,
  "height": 1440
}
```

`subtitle` 完全相同的照片归为一组。新名称自动生成相册。默认把新图接在同相册末尾，新相册放在清单末尾，保留原顺序。用户指定首页推荐或封面时再调整位置。

## 3. 添加视频

1. 用 FFprobe 读取实际时长和音视频编码。优先使用浏览器可播放的 MP4，例如 H.264 和 AAC。若需转码，输出到工作副本，保留原文件。检查画面方向、音轨和片长。
2. 优先使用用户提供的封面，否则在片长范围内选取有代表性的清晰帧，避开黑屏和转场。视频封面也放在 `public/gallery/`，需要 `<id>.webp` 和 `<id>-thumb.webp` 两份。下面示例从第 2 秒截图，短片要调整时间。`-n` 防止误覆盖。
3. 将记录写进 `app/gallery/media.ts` 的 `films` 数组。用实际时长四舍五入到秒，格式为分钟和两位秒数。最终 MP4 的上传见第 5 节。

```powershell
$video = 'D:\媒体\示例\夏天.mp4'
$id = 'summer-2026'
ffprobe -v error -show_entries stream=codec_type,codec_name,width,height:format=duration -of json "$video"
ffmpeg -n -ss 00:00:02 -i "$video" -frames:v 1 -map_metadata -1 -c:v libwebp -quality 89 "public/gallery/$id.webp"
ffmpeg -n -i "public/gallery/$id.webp" -vf "scale=w='min(800,iw)':h='min(800,ih)':force_original_aspect_ratio=decrease" -frames:v 1 -c:v libwebp -quality 82 "public/gallery/$id-thumb.webp"
```

```ts
{ id: 'summer-2026', title: '夏天', subtitle: '剪辑', duration: '01:32' },
```

## 4. 修改、排序与下架

| 用户要求     | 应执行的操作                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| 改标题或分类 | 修改对应记录的 `title` 或 `subtitle`。照片跨相册时将记录移入目标组，并核对两个相册的顺序。                                     |
| 换照片       | 同 ID 替换大图和缩略图，更新实际尺寸和 `alt`。保留原件。                                                                       |
| 更换相册封面 | 把选中的照片移到相册第一位，保持相册之间的顺序。叠放使用组内前几张。                                                           |
| 更换视频封面 | 同 ID 替换两张 WebP。`sail` 的推荐位另用 `feature.webp`，首页使用缩略图。                                                      |
| 换视频文件   | 先保留可回退的旧副本，再替换同名 R2 对象，核对片长和封面。仅替换 MP4 且站点文件未变时无需部署整站。                            |
| 调整首页     | [首页组件](../components/HomeGallery.tsx) 展示前三支视频和前五个相册的首图。第一支视频也是默认推荐。相册按首次出现排序。       |
| 下架         | 移除清单记录。下架后原文件直链可能仍可访问。用户要求删除公开文件时，再移除对应的站点资源或 R2 对象，保留用户电脑里的原始素材。 |

下架前检查引用。`app/gallery/page.tsx` 和 `app/gallery/photos/page.tsx` 的分享预览分别引用 `feature.webp` 和 `bay.webp`。如果移除这些资源，先更新引用。移除最后一支影片前检查 [视频页](../app/gallery/Gallery.tsx) 对空列表的处理，避免访问不存在的推荐项。

[useGallery](../app/gallery/useGallery.ts) 会先合入 `GET /api/gallery` 返回的历史云端作品。如果页面与本地清单不同，核对该响应和 [读取逻辑](../cloudflare/gallery.ts)。`u-` 开头的记录来自云端，不能通过重复添加本地记录来覆盖。上传页已关闭，不要尝试从网页 API 发布。

## 5. 验证与发布

### 本地检查

- 验证 ID 唯一、JSON 有效、文件可解码。对照大图实际尺寸、缩略图比例和方向，注意整数像素舍入。保留用户已有的相册动效。
- 只跑受影响的检查。完整 Worker 预览先执行 `npm.cmd run build`，成功后执行 `npm.cmd run preview:test`，访问 `http://127.0.0.1:8787/`。检查首页、`/gallery/`、`/gallery/photos/` 及受影响的分享链接。需要时执行 `npm.cmd run test:e2e -- gallery.spec.ts`。部分测试写死了作品数量、标题和顺序，内容变动时核对相应断言，保留交互和比例检查。
- 本地 Wrangler 使用独立存储。要在预览中播放新视频，可用下面上传命令的 `--local` 版本，在同一项目和本地存储目录中运行。不要为了预览使用 `--remote`。

### 用户要求上线时

先比较本地工作区、部署基线和本次变更。`npm.cmd run deploy` 会发布当前构建的整个站点。若工作区有无关改动，使用隔离的发布副本，带齐当前线上功能及本次所需的未跟踪文件，避免漏掉影像馆或上线其他改版。不要重置用户工作区。只修改图片或文字时跳过 R2 上传。

新视频上传前核对 [Wrangler 配置](../wrangler.jsonc)、登录账号、桶和目标键。新 ID 先确认线上没有同名对象。同键写入会即时替换线上视频。下面命令沿用第 3 节的 `$video` 和 `$id`。

```powershell
npx.cmd wrangler r2 object put "youngkx-files/gallery/$id.mp4" --file "$video" --content-type video/mp4 --remote
```

上传完成后验证 `https://www.youngkx.cn/media/gallery/<id>.mp4` 的小范围读取。带 `Range: bytes=0-15` 请求时应返回 `206` 和正确的 `Content-Range`。上传失败时不要发布指向缺失 MP4 的清单。

在最终发布副本中执行 `npm.cmd run build`。只在构建成功且确认内容无误后执行 `npm.cmd run deploy`。若已按用户要求通过仓库自动部署，不要重复手工部署。部署与推送 Git 是两件事，按用户授权范围执行。

上线后按变更检查 `https://www.youngkx.cn/gallery/photos/#<id>` 或 `https://www.youngkx.cn/gallery/#<id>`。确认相册归类、封面、原比例大图或视频播放与拖动进度。反馈实际新增、修改、跳过的数量和原因，给出链接，说明本地预览、云端上传、部署和 Git 同步中哪些已完成。
