# 绯月旧版界面还原（Tampermonkey）

<a name="project-top"></a>

<p align="center"><img src=".github/readme-banner.svg" width="100%" alt="Userscript / Tampermonkey — The familiar forum layout"></p>

<p align="center"><a href="#guide-1">安装</a> &nbsp; · &nbsp; <a href="#guide-2">覆盖范围</a> &nbsp; · &nbsp; <a href="#guide-4">已知限制</a></p>

在 `https://bbs.99gal.com/` 上停用新版皮肤，并按旧版模板重建页面结构，让改版后的论坛恢复旧版观感；同时保留新站现有的链接、表单字段、提交行为和站内 JS 动作，不伪造请求、不改变写操作语义。

<a name="guide-1"></a>

## 安装

1. 浏览器安装 [Tampermonkey](https://www.tampermonkey.net/)（或兼容的用户脚本管理器）。
2. 打开 Tampermonkey 面板 → 「添加新脚本」，清空模板。
3. 粘贴 [kf-old-restore.user.js](kf-old-restore.user.js) 的全部内容并保存。
4. 打开 `https://bbs.99gal.com/`。脚本只匹配 `https://bbs.99gal.com/*`，在 `document-end` 运行。安装前已打开的页面需要刷新。

<a name="guide-2"></a>

## 覆盖范围

- 首页右栏、板块列表、阅读页楼层、页头与快速回复
- 个人资料展示与修改、收藏夹
- 短消息：收件箱/发件箱列表、阅读、撰写、消息跟踪、屏蔽列表
- 银行主页与转账日志
- 发帖/回复编辑器（含资源区「资源信息」标题辅助）
- 帮助文档（faq）、登录页、页脚
- 成长页（`kf_growup.php` 或含 `.gro_divhui` 的页面）使用通用样式和页脚处理

## 实现方式

脚本先检查路径和页面节点。未识别的页面会直接返回，保留原有皮肤。命中后依次执行以下处理。

1. **停用新版皮肤**：移除 `ys/kfbeautify.css` 及页面内联的新版样式，清除 `.kfw_gotop` 等装饰节点。
2. **加载旧皮肤**：`ys/style211012_7.css`、`ys/21ui_003.css`；旧模板依赖的内联样式按页补回。
3. **按页面类型重建旧 DOM**：检测页面特征后，用旧版表格/容器结构重排内容。
4. **保留原节点**：尽量移动而不是复制原节点，保证链接 `href`、表单 `name`、`onclick`/`onchange`、隐藏域、编辑器 `#textarea`、`#ped_toolbar`、`#menu_face`、`#att_mode` 等继续有效。

<a name="guide-4"></a>

## 已知限制

- 部分旧素材已从服务器删除（如旧背景缩略图 404）；旧编辑器 `wind_c_editor.js` 依赖未定义的全局 `is_ie`，因此编辑器复用新版 `ped.js` 行为，仅替换为旧图标精灵和旧工具栏布局。
- 短消息部分字段（如历史板块最后回复者）在新版接口中已不存在，无法还原。
- 页面结构判断基于新版 DOM 特征；站点再次改版时可能需要更新选择器。
- 本脚本只做浏览器端界面适配，不修改站点数据；`JVM/headless` 渲染不能替代真实浏览器验证。

## 开发与验证

- 语法检查：`node --check kf-old-restore.user.js`
- 页面验证：把脚本内联到页面快照末尾，再用 headless Chrome 执行 `--dump-dom` 或 `--screenshot`，与旧页面快照对照。考虑到站点可能稍后插入装饰节点，脚本会在 1.2 秒后再次执行 `run()`。对比前后两次结果，检查工具栏、楼层和页脚是否重复。
- 如果只有某类页面保持新版，先在停用脚本的原页面中检查识别节点，例如阅读页的 `.readtext.k_flr`、板块页的 `table.k_thlist` 和发帖页的 `form[name="FORM"] .ped_wrapper`。入口只做一次识别，延迟重排会沿用首次识别结果。
- 涉及登录的验证请使用自己的账号，并不要让测试快照、Cookie 或凭据进入版本库。

## 版本

当前版本：`0.3.3`（见脚本头部 `@version`）。变更记录见 [CHANGELOG.md](CHANGELOG.md)。

## 许可证

本项目以 [Mozilla Public License 2.0](LICENSE)（SPDX：`MPL-2.0`）授权。

## 免责声明

本项目仅用于个人浏览器的界面适配，与绯月论坛官方无关。站点内容、账号与数据的权利归站点及相应权利人所有。

---

<p align="center"><a href="https://github.com/100pangci">100pangci</a> &nbsp; · &nbsp; <a href="#project-top">↑ KF-TM</a></p>
