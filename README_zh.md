# 表情包生成器

一个完全交互式的 React 表情包生成器，支持无限文本框、拖放定位和实时编辑。

[![Demo](./media/demo.gif)](./media/demo-video.mp4)

## ▶️ 在线演示

<a href="https://gotham-citizen.github.io/Meme-Generator/">
  <img src="./media/live-demo.png" alt="表情包生成器截图" width="600">
</a>

点击上方图片或 [这里](https://gotham-citizen.github.io/Meme-Generator/) 来试试！

## ✨ 功能特点

- 🖼️ **随机表情包模板** - 从 Imgflip API 获取完整的表情包列表，循环使用随机模板（不会连续两次使用相同图片）
- 📝 **灵活的文本编辑** - 编辑默认的顶部和底部文本，还可以添加任意数量的自定义文本框
- ➕ **添加/删除文本框** - 点击"+ 添加文本框"插入新的可编辑文本框，或点击"×"按钮删除
- 🖱️ **拖放定位** - 通过拖动将顶部文本、底部文本或任何自定义文本框重新定位到表情包图片的任意位置（同时支持桌面端和触摸屏）
- 📏 **可编辑的字体大小** - 使用 +/− 按钮增加/减少字体大小，或直接点击字体大小显示值输入自定义数值（限制在 0.5rem 到 5rem 之间）
- 🎯 **智能占位符行为** - 如果文本字段仍保留默认占位符文本，获得焦点时会自动清除；如果失焦时留空则恢复默认值
- 🔄 **图片切换** - 获取新的表情包图片，同时保留所有文本、位置和字体大小
- 📥 **导出为 PNG** - 将创建的表情包下载为 PNG 图片文件
- 👁️ **预览导出** - 在下载前在新的浏览器窗口中预览导出的表情包
- 💅 **正宗表情包风格** - Impact 字体、大写文本、白色填充配合黑色轮廓/阴影，呈现经典表情包外观
- 🌐 **三种语言** - 支持英文、中文和西班牙文界面，根据浏览器语言自动选择
- ⚠️ **加载和错误状态** - 获取模板时显示友好的加载消息，API 请求失败时显示错误消息

## 🛠️ 技术栈

- **React** — UI 库（hooks：`useState`、`useEffect`、`useRef`、`useCallback`）
- **TypeScript** — 组件、Imgflip API 响应和 i18n 键均为严格类型
- **Imgflip API** (`api.imgflip.com/get_memes`) — 表情包模板来源
- **CSS Grid & Flexbox** — 响应式表单和控件布局
- **Karla**（Google Font）— 正文/UI 字体
- **Impact** — 表情包文本字体

## 📦 快速开始

### 安装

```bash
git clone <repo-url>
cd meme-generator
npm install
```

### 开发

启动带有热模块替换的开发服务器：

```bash
npm run dev
```

### 构建

创建生产环境构建：

```bash
npm run build
```

在本地预览生产环境构建：

```bash
npm run preview
```

### 代码检查

```bash
npm run lint
```

### 类型检查

```bash
npm run typecheck
```

`npm run build` 会先执行类型检查，因此任何 TypeScript 错误都会导致生产构建失败。

## 📁 项目结构

```
meme-generator/
├── components/
│   ├── Header.tsx        # 应用头部，包含 troll face logo
│   └── Main.tsx          # 表单、文本输入、基于指针的拖放、导出功能
├── src/
│   ├── App.tsx           # 根组件
│   ├── main.tsx          # React 入口文件
│   ├── types.ts          # 共享类型（表情包状态、自定义文本框、API 响应）
│   ├── i18next.d.ts      # 让翻译键通过类型检查
│   └── utils/
│       ├── i18n.ts       # i18next 配置与语言检测
│       └── locales/      # en / zh / es 翻译
├── styles/
│   └── index.css         # 全局样式（表单、控件、可拖动文本、表情包容器）
├── media/
│   ├── troll-face.png    # 头部 logo 图片
│   ├── live-demo.png     # 在线演示链接截图
│   ├── demo.gif          # 展示应用功能的 GIF 动图
│   └── demo-video.mp4    # 展示应用使用的演示视频
├── index.html            # HTML 入口文件
├── vite.config.ts        # Vite 配置
├── tsconfig.json         # 应用的 TypeScript 配置
├── tsconfig.node.json    # Vite 配置的 TypeScript 配置
├── eslint.config.js      # ESLint 配置（typescript-eslint）
├── package.json          # 依赖和脚本
└── package-lock.json     # 锁定的依赖
```

## 🎯 工作原理

1. 组件挂载时，应用从 Imgflip API 获取热门表情包模板列表。
2. 显示默认的表情包图片和占位符顶部/底部文本。
3. 编辑**顶部文本**和**底部文本**字段，或点击**"+ 添加文本框"**添加额外的自定义文本字段（它们填充表单的两列网格，每行两个；屏幕宽度不超过 500px 时改为单列全宽排列）。
4. **拖动表情包预览上的任何文本**来重新定位——位置以百分比存储，因此即使图片大小变化也能保持正确位置。
5. 使用 **+/−** 按钮统一缩放所有文本，或直接点击字体大小数值输入精确数字。
6. 点击**"获取新表情包图片 🖼"**切换到不同的随机模板，同时保留所有文本、位置和字体大小。
7. 点击任何自定义文本框上的 **"×"** 来删除它。
8. 点击 **⬇️ 下载 PNG** 将表情包保存为图片文件，或点击 **👁️ 预览导出** 先在新的浏览器窗口中查看。

## 📝 备注

- 字体大小显示和自定义文本输入使用占位符/默认值逻辑：失焦时将字段留空会恢复之前的默认值而不是保持空白。
- 拖动功能使用指针事件（`pointerdown`/`pointermove`/`pointerup`）实现，而非原生 HTML5 拖放 API，因此在不同浏览器和桌面端与触摸屏上都能一致运行。
- 界面语言在加载时跟随 `navigator.language`（默认回退到英文），没有应用内语言切换器。
