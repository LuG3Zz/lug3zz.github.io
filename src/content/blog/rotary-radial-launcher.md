---
title: "Rotary — 把最常用的操作，转到手边"
date: 2027-01-02
description: "Rotary 是一个配置驱动的跨平台转盘启动器：一份 TOML 描述分类、项目、子菜单与主题，光标旁弹出双环菜单，悬停即可展开方向扇形，支持任意层级子菜单、实时搜索与常驻热更新。Rust + Tauri 2 编写，MIT 开源。"
tags: ["rotary", "rust", "tauri", "linux", "效率工具"]
slug: "rotary-radial-launcher"
image: "/images/rotary-cover.png"
draft: false
---

软件越装越多，想用的功能却越藏越深：桌面右键、开始菜单、启动器、终端历史……每次都要在层层路径里翻找。于是我把自己的常用操作做成了一个「转盘」——**Rotary**，一个配置驱动的跨平台径向启动器。

<video controls preload="metadata" playsinline style="display:block;width:100%;border-radius:8px;border:1px solid rgba(128,128,128,0.35);background:#0d0a17;">
  <source src="/videos/rotary-promo-1080p.mp4" type="video/mp4">
  你的浏览器不支持内嵌视频，可以 <a href="/videos/rotary-promo-1080p.mp4">直接下载观看</a>。
</video>

<p style="text-align:center;font-size:0.85em;opacity:0.7;margin-top:0.5em;">65 秒演示：唤起、展开、三级子菜单、搜索与配置</p>

## 它是什么

一句话：**把最常用的操作，转到手边**。

按下快捷键（或执行 `rotary open`），光标旁弹出一个分类环；滑过某个分类，对应的项目扇形自动在该方向外侧展开；如果项目是一个子菜单，它的子项会**同时**出现在最外圈。三级菜单以三个同心环同时呈现，而不是一层层替换。

- **完全由 TOML 驱动**：页面、项目、图标、描述、动作、主题全部来自配置，没有写死的菜单。
- **三种动作**：`run`（Shell 命令 / 脚本）、`app`（应用）、`url`（网址），叶子条目三选一。
- **子菜单任意嵌套**：`[[page.item.item]]`、`[[page.item.item.item]]`……想加多深就加多深，超过三级后在最外环继续下钻。
- **多种选择方式**：悬停、单击、数字键、方向键、滚轮、空格，以及直接打字实时搜索所有命令。
- **跨平台**：Linux（Wayland / X11）、Windows、macOS。Linux Wayland 用 `wlr-layer-shell` 精确定位，X11 / Windows / macOS 使用无边框透明窗口加平台 API 定位。
- **常驻热更新**：`--daemon` 常驻后台，每次打开重读配置；改完配置下次打开即生效，不用重启。
- **主题跟随**：`dark` / `light` / `auto`，也可以写 `theme_file`（`.toml` 或 `.css`）细调配色与圆角、阴影等变量。

技术栈很克制：Rust + Tauri 2，前端是纯静态 HTML / CSS / JS，**没有 npm、打包器或 dev server**。整个二进制就一个 `rotary` 可执行文件，MIT 开源。

## 配置，就是菜单

所有东西都在 `~/.config/rotary/config.toml`（Windows 是 `%APPDATA%\rotary\config.toml`，macOS 是 `~/Library/Application Support/rotary/config.toml`）里：

```toml
[general]
window_size = 640          # 转盘直径（逻辑像素）
timeout_ms = 3000          # 无操作自动关闭；0 关闭超时
position = "cursor"        # cursor | center
theme = "auto"             # dark | light | auto

[[page]]
id = "system"
label = "系统"
icon = "bolt"

  [[page.item]]
  id = "lock"
  label = "立即熄屏"
  icon = "moon"
  run = "loginctl lock-session"
  description = "锁定当前会话并关闭屏幕"

  [[page.item]]
  id = "diagnostics"
  label = "系统诊断"
  icon = "settings"
  description = "常用系统检查，一扇门直达"

    [[page.item.item]]
    id = "processes"
    label = "进程监控"
    icon = "terminal"
    run = "alacritty -e htop"
```

`icon` 可以用内置的线条图标名（`bolt`、`moon`、`music`、`folder`、`terminal`、`globe`、`github`、`search`、`settings` 等 30 多个），也可以直接写内联 `<svg>`。每个 `id` 在整棵菜单树里全局唯一，生成后还能用命令行直接触发：

```bash
rotary check            # 校验配置，错误逐条列出（含行号）
rotary list             # 列出所有页面和条目
rotary run processes    # 不显示 UI，直接执行某个叶子条目
rotary open --page web  # 直接打开指定分类
```

配置解析很严格：未知字段会被拒绝，动作与子菜单互斥，非法 URL、重复 id、越界数值都会在 `rotary check` 时一次报全，避免拼写错误被静默忽略。

## 交互：鼠标和键盘都顺手

| 操作 | 效果 |
|---|---|
| 悬停分类扇区 | 高亮分类，自动在该方向展开 / 切换项目扇形 |
| 悬停项目扇区 | 高亮项目；若是子菜单，同时显示最外圈子项 |
| 左键 / Enter | 叶子条目执行并关闭；子菜单进入下一层 |
| 数字键 1–9 | 直接选择对应条目 |
| 方向键 / 滚轮 / 空格 | 旋转高亮，逐项选择 |
| 直接打字 | 实时搜索所有叶子条目（最多显示 12 个匹配） |
| 右键 / Esc / Backspace | 逐级返回，最后关闭转盘 |

分类切换有 70ms 的迟滞和扇区间隙死区，指针划过缝隙不会误切；指针停在转盘内或搜索打开时不会触发超时关闭；只有在本窗口内按下的点击才会执行动作，不会因为「打开前已经按住的鼠标」误选。系统开启「减少动态效果」时，展开动画也会自动关闭。

中心圆盘实时显示当前高亮条目的图标、标题、描述和层级；搜索时则显示查询词、匹配路径和结果数。

## 主题与外观

```toml
[general]
theme = "auto"
# theme_file = "~/.config/rotary/theme.toml"

[theme]
background = "#100c1bc0"
text = "#ebe1ffff"
accent = "#434078ff"
```

`auto` 在 Linux 上会优先读取 DMS / Mango 的当前模式，其次查询 `gsettings` 的颜色方案，最后回退到 WebKit 的 `prefers-color-scheme`。`theme_file` 既支持 `.toml`（`background` / `text` / `accent` 以及 `[css]` 表里的变量），也可以直接放一段 `.css` 覆盖任意样式。

扇区和中心圆盘使用半透明填充，在 Mango 这类开启图层模糊的合成器上会呈现磨砂玻璃效果；界面外围保持透明，没有方形窗口边框，也没有整圆底板阴影。

## 常驻与唤起

推荐的方式是让 Rotary 常驻后台，再把快捷键绑到 `rotary open`：

```bash
rotary --daemon            # 预创建隐藏窗口，常驻等待
```

之后每次 `rotary open` 都会转发给已有实例，瞬时显示（本机实测往返约 70–90ms），不会叠出第二个窗口。每次打开都会重新读取配置，`window_size` 之类的改动立即热更新；配置解析失败时保留上一次的缓存并写入日志。

Linux 下可以写一个 systemd user service 实现登录自启：

```ini
# ~/.config/systemd/user/rotary.service
[Unit]
Description=Rotary radial launcher daemon
PartOf=graphical-session.target
After=graphical-session.target

[Service]
Type=simple
ExecStart=%h/.local/bin/rotary --daemon
Restart=on-failure

[Install]
WantedBy=graphical-session.target
```

```bash
systemctl --user daemon-reload
systemctl --user enable --now rotary.service
```

Wayland 下全局快捷键协议支持不稳定，所以更推荐在合成器里把键位绑定到 `exec rotary open`。如果确实需要内置全局快捷键，可以用 `cargo build --release --features global-shortcut` 启用可选 feature。

## 安装与构建

Arch / CachyOS 系需要这些系统包（GTK3、WebKitGTK 4.1、layer-shell 等）：

```bash
sudo pacman -S --needed base-devel gtk3 webkit2gtk-4.1 gtk-layer-shell \
  librsvg openssl libsoup3
```

然后从源码构建（需要 Rust ≥ 1.92）：

```bash
git clone https://github.com/LuG3Zz/rotary.git
cd rotary
cargo build --release
install -Dm755 target/release/rotary ~/.local/bin/rotary
```

Windows 需要 MSVC 工具链与 WebView2 Runtime（Windows 11 自带），macOS 需要 Xcode Command Line Tools 与 WKWebView。仓库里没有打包脚本，产物就是 `target/release/rotary`（Windows 为 `rotary.exe`）。

调试时这几个参数很好用：

```bash
rotary open --hold --no-anim   # 保持显示、关闭动画，方便截图
rotary open --test             # dry-run，只写日志不执行动作
rotary open --no-daemon        # 强制新开独立实例
ROTARY_DEBUG=1 rotary open     # 输出详细调试日志
```

日志位于系统缓存目录的 `rotary/rotary.log`（Linux 为 `~/.cache/rotary/rotary.log`）。

## 平台支持与现状

| 平台 | 定位方式 | 状态 |
|---|---|---|
| Linux Wayland | `wlr-layer-shell` | 本机（CachyOS + Wayland）实测通过 |
| Linux X11 | GDK 光标 + 窗口定位 | 按平台 API 实现，保持可编译 |
| Windows | `GetCursorPos` + 无边框透明窗口 | 按平台 API 实现，保持可编译 |
| macOS | `CGEventGetLocation` + 无边框透明窗口 | 按平台 API 实现，保持可编译 |

项目目前在本机 Linux Wayland 环境下完成了完整验证；X11、Windows、macOS 的代码路径已经实现并保持可编译结构，但还没有在这些平台的真实会话里跑过，欢迎试用并反馈问题。另外，Wayland 无法直接读取全局指针，`position = "cursor"` 需要配合 `general.cursor_command`（例如 `mmsg get cursorpos` 或其他输出坐标的工具），否则会回退到显示器中心。

## 链接

- 仓库：[github.com/LuG3Zz/rotary](https://github.com/LuG3Zz/rotary)
- 详细文档：[README.md](https://github.com/LuG3Zz/rotary/blob/main/README.md)
- 演示配置：[`examples/config.toml`](https://github.com/LuG3Zz/rotary/blob/main/examples/config.toml)
- 许可证：MIT

把最常用的操作，转到手边。
