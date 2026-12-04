# ByteStash for Dopame OS

ByteStash 是一个代码片段管理器：Express 后端 + React/Monaco 前端，数据存 SQLite。
这个仓库把它整包搬进 Dopame OS 应用：后端由 Bun 跑，页面和 Monaco 编辑器都由应用自己提供，
数据写在应用数据目录里。

## 原项目

- 地址：https://github.com/jordan-dalby/ByteStash
- 版本：提交 `eb4ecdfc30f2e7d1424137fa7fe3a9eed663218b`（2026-11-10，仓库自报 v1.0.0）
- 许可证：GPL-3.0，见仓库根目录 `LICENSE`（原样保留）

## 改了什么

每条对应 `patches/` 里的补丁；没有补丁的是新加的文件。

1. **SQLite 驱动换掉**（`patches/0001-sqlite.js.patch`）：`better-sqlite3` 是 V8 原生扩展，Bun 加载不了。
   新增 `src/bun-sqlite.js`，用 `bun:sqlite` 实现同一套 `prepare/run/get/all/exec/pragma/close` 接口，
   `server/src/config/sqlite.js` 改成 import 它。
2. **数据目录指到应用数据目录**（同一个补丁）：原来写死在仓库里的 `data/snippets`，改成
   `$ACDE_APP_DATA/data/snippets`，安装目录只读也能跑。
3. **bcrypt 换 bcryptjs**（`patches/0002-userRepository.js.patch`）：`bcrypt` 也是 V8 原生扩展，
   `bcryptjs` 是纯 JS 的同类实现，`hash`/`compare` 的 Promise 接口一致。
4. **初始 SQL 内嵌**（新增 `server/src/config/schema/init-sql.js`，由 `scripts/embed-init-sql.mjs`
   从 `init.sql` 生成）：`acdev build` 把后端打成单个文件，打包后 `__dirname` 是打包文件的目录，
   再按模块相对路径 `readFileSync` 就找不到文件了，所以把建表 SQL 作为模块带进去。
5. **前端产物作为静态资源**（`acde.config.jsonc` 的 `public: "client/build"`）：页面由后端渲染
   （`entry: "/"`），它引用的 `/assets/*.js` 必须由运行时从应用包里提供，改成从外部主机（哪怕同源后端）
   加载的 ES 模块会被运行时拒绝（`module ... is not a local file`）。
6. **修中文下“新增分类”失效**（`patches/0005`、`0006`、`0007`）：上游把“新增: ”这个英文前缀的长度
   硬编码成 9，中文是 4 个字符，截出来是空串，分类加不上、加号也搜不了。
   改成按实际前缀长度截。
7. **新功能**（`patches/0003-AppHeader.patch`、`0004-BaseSnippetStorage.patch`，新增 `StatsModal.tsx`、`TemplatesModal.tsx`）：
   见下面的“新功能”。
8. **总管可调用**（`acde.config.jsonc` 的 `actions`，新增 `client/src/dopame/actions.ts`）：
   声明并实现 `create_snippet`、`search_snippets`、`share_snippet`。
9. **删掉与 Dopame 无关的东西**：Dockerfile、docker-compose、Helm chart、GitHub Actions、`package-lock.json`；
   `package.json` 换成 Dopame 工程的（只保留后端运行需要的前端依赖，去掉两个原生模块）。

## 服务

- 随包带的：无。
- 现场安装的：无。
- 存储：SQLite 文件 `$ACDE_APP_DATA/data/snippets/snippets.db`（WAL 模式），
  JWT 密钥同目录 `.jwt_secret`（首次启动生成，重开应用登录状态不丢）。
- 端口：后端 `listen(5000)`，运行时改成应用私有的 AF_UNIX 套接字，页面用同源 `/api/...` 访问。
- 没有启用 PostgreSQL、OIDC、远程 MCP 这几条可选路径（代码保留，配置留空）。

## 核心功能怎么验

1. **注册第一个账号并登录**
   打开应用 → 看到「创建账户」→ 用户名填 `dopame`、密码填 `Dopame!2026`（两遍）→ 点「创建账户」→
   进入片段列表，右上角显示用户名。点右上角用户名 → 退出登录 → 用同一账号密码登录，能回到列表。
2. **新建片段（标题、描述、多个代码文件、语法高亮）**
   点「新建片段」→ 标题填 `SQL 分页查询`，描述填 `给列表页加 LIMIT/OFFSET 的示例` →
   在「输入分类并按 Enter 或逗号」里输入 `sql` 再按逗号，出现 `sql` 标签 →
   文件名保持 `main`，语言选 `python`，在编辑器里输入 `def greet(name):` 回车后输入
   `    return 'hello ' + name` → 关键字 `def`、`return` 和字符串分别着色 → 点「添加片段」。
   再点一次「新建片段」，用「添加新片段」加第二个代码文件，两个文件都出现在同一个片段里。
3. **编辑、删除，重开应用后数据还在**
   在卡片上点「编辑代码片段」→ 改标题 → 「保存」→ 标题变了。
   点「删除代码片段」→ 确认框点「移至回收站」→ 卡片从列表消失（回收站里能看到）。
   关掉窗口再打开应用（或重启应用）：列表里的片段还在，登录状态也还在。
4. **按分类筛选、按关键字搜索**
   在搜索框输入 `分页`，列表只剩标题/描述/正文里含这两个字的片段；清空搜索。
   点卡片上的分类标签 `sql`，列表只剩带这个分类的片段；点筛选条上的 `sql ×` 取消。
5. **分享链接只读查看**
   打开一个片段 → 「More options」→「分享代码片段」→「创建分享链接」→ 复制链接（形如 `/s/8f14e45f...`）→ 退出登录 →
   登录页顶部也有「打开分享链接」框（应用里和登录页各有一个），把这条链接粘进去（整条 URL 或 `/s/<编号>` 都行）→ 点「打开」→
   只读页面显示标题、语言、代码，只有下载/复制/导出，没有编辑和删除。
   未登录时直接打开 `/s/<编号>` 也是同样的只读页。

## 新功能

原项目没有、这个 Dopame 版本新加的：

1. **在应用里打开分享链接**（`AppHeader.tsx`）
   Dopame 的窗口没有地址栏，分享链接没地方粘。顶部加了「打开分享链接」输入框，登录页和应用里各有一个：
   粘贴完整地址、`/s/<编号>` 或裸编号都认，回车或点「打开」进只读页；不像链接时给红字提示。
   验证：登录或未登录都行，粘 `http://acde.local/s/<编号>` → 点「打开」→ 出现只读片段页。
2. **片段统计**（`StatsModal.tsx`，顶部「片段统计」）
   列出片段总数、按语言分布、按分类分布、最近更新时间。验证：点「片段统计」→ 看到总数和分布；
   新建一个片段后再点「刷新」，总数 +1。
3. **Ctrl+N 新建片段**（`BaseSnippetStorage.tsx`）
   桌面上没有菜单栏，加一个全局快捷键：不输入文字时按 Ctrl+N 直接打开「添加新片段」。
   （搜索框已有 `/` 聚焦，沿用原项目。）验证：在列表页按 Ctrl+N → 弹出「添加新片段」。
4. **模板新建**（`TemplatesModal.tsx`，顶部「模板新建」）
   内置 5 个常用代码模板（Python CLI 脚本模板、SQL 分页查询模板、Bash 安全脚本头、TypeScript Fetch 封装、Docker Compose 最小服务），点击「使用此模板创建」即可一键生成对应片段并立即刷新列表。
   验证：点顶部「模板新建」→ 任选模板点「使用此模板创建」→ 出现「已创建『…』」提示，关闭弹窗后新片段已在列表中。

## 总管

- **总管能操作**：界面用的是原生 `button`/`input`/`select`/`form`，带文字标签；
  重要按钮有 `aria-label`（如「编辑代码片段」「删除代码片段」「复制到剪贴板」）；
  加载、出错、成功都有文字状态。总管的可访问性树里能看到这些名字，按名字点就行。
- **总管能调用**（`acde.config.jsonc` 的 `actions` + `client/src/dopame/actions.ts`）：
  - `create_snippet`：新建片段（标题、代码、语言、文件名、描述、分类），返回片段编号。
  - `search_snippets`：按关键字搜片段，返回编号、标题、语言、分类。
  - `share_snippet`：给片段生成只读分享链接，返回 `/s/<编号>`。
  本地可以这样验：

  ```
  acdev action bytestash create_snippet '{"title":"来自总管","code":"print(1)","language":"python"}'
  acdev action bytestash search_snippets '{"query":"总管"}'
  acdev action bytestash share_snippet '{"snippet_id":"1"}'
  ```

## AI 工具

- 使用了 **DeepSeek Harness**（DeepSeek 模型驱动的编码 agent）做迁移：读 Dopame 文档、
  改适配代码、跑 `acdev check` / `acdev build` / `acdev dev` + `inspect`/`act`/`shot` 自测。
- 没有把未公开的开发文档贴给外部 AI 工具。

## 已知问题

- Monaco 编辑器在弹窗里高度约 100px（按内容自适应，最多 500px），一次显示两三行，代码长了要在编辑器里滚动；
  浏览器里原版也是这个逻辑，不是打包引入的问题。
- 「删除代码片段」是软删除，进回收站；真正的彻底删除在回收站里做。
- 顶栏的「片段统计」「模板新建」「打开分享链接」是新加的，只有中文文案（原项目 8 种语言里没有加 key）。
- 分享链接在应用内打开需要走顶部输入框（窗口没有地址栏），这是 Dopame 的限制，不是 bug。

## 怎么开发

```
bun install
cd client && bun install && bun run build && cd ..
acdev dev
```

`client/build` 是提交进仓库的构建产物，改了前端要重新 `bun run build` 再 `acdev build`。

