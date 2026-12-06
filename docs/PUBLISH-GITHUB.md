# 把 ZotRecall 开源并提供安装下载

当前是本地可发布资料，尚未替你创建 GitHub 仓库或发布 Release。

## 1. 创建公开仓库

登录 GitHub，访问 https://github.com/new ，仓库名建议 `zotrecall`，选择 Public。描述可写：`Review Zotero PDF annotations with FSRS, keyboard shortcuts and local history.`。创建空仓库即可，不再额外生成 README、许可证或 .gitignore，本源码已包含这些文件。

## 2. 上传解压后的源码

推荐解压当前版本 source.zip，进入其中包含 README.md、addon、scripts、tests、.github 的那一层目录，再上传该目录内容。不要上传整个英语学习工作区，它包含上游源码副本和本机测试资料库。

使用 GitHub Desktop：将该目录创建为本地仓库，提交文件，然后关联/发布到自己的公开 GitHub 仓库。使用命令行时，可在这个干净目录执行以下步骤；将 YOUR_NAME 替换为自己的 GitHub 用户名（若仓库名不同也要替换）：

```powershell
git init
git add .
git commit -m "Release ZotRecall 0.4.1"
git branch -M main
git remote add origin https://github.com/YOUR_NAME/zotrecall.git
git push -u origin main
```

保留 LICENSE、NOTICE、addon/vendor 及其许可文件。首次公开后，将 README 的项目链接和 SECURITY.md 中的维护者联系方式补为真实信息，并启用仓库的私密漏洞报告渠道（如可用）。

## 3. 等待自动构建检查

在仓库 Actions 页查看 Build and test。现有工作流在 Windows 运行语法检查、单元测试、构建和源码打包，并生成下载工件。当前本地已经执行同一构建脚本，但不能把它当作 GitHub 托管运行已成功；首次推送后确认 Actions 实际变绿。

## 4. 发布安装文件

仓库 Releases → Draft a new release，创建标签 `v0.4.1`，标题写 `ZotRecall 0.4.1 (beta)`，勾选 This is a pre-release。上传：

- annotation-flashcards-0.4.1.xpi（供用户安装）
- annotation-flashcards-0.4.1-source.zip（完整源码）
- SHA256SUMS.txt（校验文件）

发布说明写明新功能、只在 Windows Zotero 10.0.10 验证的范围、未测项和安装方式。确认内容后点击 Publish release。GitHub 自动生成的 Source code.zip 不是可直接安装的 Zotero 插件；其他人应该下载 `.xpi`。

## 5. 给其他人使用

分享仓库的 Releases 页面链接。安装路径：Zotero 工具 → 插件 → 齿轮 → 从文件安装，选择 XPI；随后工具 → ZotRecall。升级直接覆盖安装，保留插件 ID 和本地数据目录，避免丢失原有身份。

先找少量试用者，收集 Zotero 版本、操作系统、复现步骤；不要要求他们公开文献数据库或包含私人批注的备份。可以在 README 添加两张无私人内容的界面截图，帮助用户判断是否适合自己。

## 自动更新放在发布之后

目前 manifest 中的 example.invalid 是占位地址，没有真实自动更新服务。第一版通过 Releases 手动下载即可。仓库地址确定后，再配置维护者控制的 HTTPS 更新清单、主页和下载地址并测试升级；不要仅替换地址而不验证清单。不要变更当前插件 ID。

官方步骤参考：

- https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository
- https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository
