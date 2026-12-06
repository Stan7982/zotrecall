# 上游核实与实现选择

核实日期：2026-12-06。实际浅克隆并检查下列仓库，以下“最近提交”指克隆到的默认分支 HEAD，不代表每个版本都已运行验证。未把第三方插件目录的兼容标记当成测试证据。

| 项目 | 实查版本/提交 | 许可与维护证据 | 适配判断 |
| --- | --- | --- | --- |
| [Review Tab](https://github.com/LuoRory/zotero-review-tab) | 0.2.2 / bbd1fe0eb23b8d0ec1a927181c2416c53dccceb2，2026-10-21 | MIT；有测试、构建脚本，vendor 固定 ts-fsrs 5.4.2 | 真正读取 PDF 批注和笔记，但复习单位偏文献会话；bootstrap 的 getStateNote/saveState 把状态写入 Zotero 笔记，另有 newNote 写入入口。不能直接继承其数据边界。复用其未修改 FSRS 发行物与 tab hook 接入模式，保留许可。 |
| [ZotCard](https://github.com/018/zotcard) | 4.0.1 / 204c1ac961933473e054a2f03f2fa8e288975e1e，2026-10-12 | MIT；有 4.0.1 manifest，声明 6.999–10.*.* | 核心是模板笔记、卡片管理及随机阅读，不是本需求的一批注一卡 FSRS 调度；改写会携带大量无关的笔记写入操作，未复用代码。 |
| [官方 Make It Red](https://github.com/zotero/make-it-red) | src-2.0 / 70f709d1a330e9c572b2ebf81ba31d2eab8dd390，2025-01-08 | 官方文档链接的示例；仓库未见独立 LICENSE，按 Zotero 官方源码默认 AGPL-3.0 理解，不假定 MIT | 核实 manifest、bootstrap、onMainWindowLoad/Unload、startup/shutdown 模式；参考公开 API，未复制实质业务代码。 |
| [社区插件模板](https://github.com/windingwind/zotero-plugin-template) | 9e15e949f7422ea1e87b12564edf061c7de9c7cb，2026-11-17 | LICENSE 为 AGPL-3.0，活跃维护 | 不是官方模板。完整依赖链对这个纯 JS MVP 非必要，未复制代码，避免引入未使用工具链。 |
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | HEAD 96c1b604c0bbf9ee18fe4f64f2de2ddd4e92df1e，2026-12-05；packages/fsrs 6.0.1 | MIT；持续维护；当前主仓是 monorepo | MVP 固定使用 Review Tab 已分发的 5.4.2 UMD，不追新到 6.0.1；这是明确的版本选择，不声称最新。四档直接调用库 next，不自造 FSRS。 |

选择：轻量的独立插件，采用官方记录的 bootstrap 生命周期，保留 Review Tab 的 tab hook 模式署名和成熟 FSRS 库。没有把本项目描述为 Review Tab 完整分支，也没有混入其以笔记同步的持久化。运行时无 npm、构建不需要联网；开发只需 Node 与 PowerShell。

另检索了 Zotero annotation / flashcards / spaced repetition 开源项目；结果大量是 Obsidian 或 KOReader 插件，不能作为 Zotero 原生复习插件的证据。Better Notes 的公开定位是笔记管理与批注转笔记，不将其当作已具备本需求 FSRS 闪卡中心的项目。本次未找到更适合直接继承、且已验证符合只读批注和本地独立状态要求的候选，不作穷尽性结论。

## API 核对

参考 [Zotero 开发说明](https://www.zotero.org/support/dev/zotero_7_for_developers) 与本机 10.0.10 的 app/omni.ja 实际源码，检查了 tabs.js、filePicker.mjs、plugins.js、group.js。插件使用 Libraries.getAll、Items.getAll/getAsync、getAnnotations、Collections.getByLibrary、Notifier、Zotero_Tabs、Reader.open、IOUtils。

Zotero 10 的 Extension.sys.mjs 实际要求 applications.zotero.update_url，且 data: 更新地址会导致 providesUpdatesSecurely=false 从而禁用插件。发布包因此使用 HTTPS 保留域 example.invalid 占位：不存在真实更新服务，不会从其他插件的更新源拉取代码；需手动升级。Zotero 管理器可能尝试检查此地址并失败，可在本插件详情关闭自动更新。应用本身不发送文献或评论到外部服务。

manifest 的 7.0–10.* 是允许安装范围。实际兼容验证只以 TESTING.md 为准，不能从 manifest 推导其余版本已测。

## 许可边界

本项目原创代码 MIT；第三方完整许可及来源见根目录 NOTICE 和 addon/vendor。官方源码默认许可见 [Zotero Licensing](https://www.zotero.org/support/licensing)。没有将 AGPL 社区模板代码重新标为 MIT。
