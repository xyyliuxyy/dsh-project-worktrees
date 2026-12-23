# `dsh-project-worktrees` v0.5.3 需求与系统设计文稿

## 1. 版本目标与设计底线

`dsh-project-worktrees` v0.5.3 在完整继承 v0.4.0 底层工程模型与安全边界的前提下，围绕三个核心方向升级：
1. **宽屏主工作台闭环**：面向 DeepSeek Harness Web `main` 宽屏槽位重构信息架构，在一套清晰界面内闭环完成工程纳管、分支挂载、同步/冲突确认、需求文档阅读、离线交付物预览下载、只读核对报告与会话管理。
2. **共享 Worktree 可见性与生命周期治理**：新增「分支工作区占用」视图，反向呈现每个工程已检出分支的共享引用项目与脏状态；补齐无引用且干净 Worktree 的三重保护安全清理，以及不触碰底层代码仓库的项目删除能力。
3. **外部 DSH 插件与技能软协同**：将 `@tt-a1i/archify-dsh`、`dsh-mattpocock-skills-deck` 等同为 DeepSeek Harness 插件的生态能力纳入声明式「技能与插件协同」软路由体系——零 npm 硬依赖，运行时探测已安装插件与技能，优先默认调用，未安装时无缝降级至内置方案，并支持单项目「项目规则与技能」微调。

### 必须坚守的 5 条底层底线（零回归）
- **三层解耦与单分支全局复用**：工程登记一次（推荐 bare 仓库）；项目按需在 `worktreeRoot` 下为分支创建 worktree；多项目选用同一工程的同一分支时复用同一份物理目录，文件、未提交改动和同步状态共享。
- **项目是独立 DSH Workspace**：项目目录严禁位于任何 Git 仓库内部，通过 `repos/<工程名>`（单分支）或 `repos/<工程名>--<编码分支名>`（多分支）符号链接挂载代码，独立承载 `AGENTS.md`、`.dsh/skills` / `.agents/skills`、MemSearch 记忆、`requirements/REQ-xxx/` 与 `artifacts/`，不污染业务仓库。
- **逻辑隔离与托管 Git 写操作**：`lib/isolation.js` 限制文件与搜索工具仅访问项目目录与所选 worktree；Git 写操作统一收口至 `project_worktrees_*` 工具（同工程多分支强制指定 `repo` 与 `branch`）。
- **人工可控同步与只读核对**：绝不自动同步、绝不自动建分支、严禁 `force-push`；冲突经 `project_worktrees_continue` 解决后必须由用户在页面手动确认；只读核对会话被 `AUDIT_READ_TOOLS` 强拦截，不修改文件、不写 Git、不运行测试。
- **静态安全预览与离线自包含导出**：需求四文档默认生成 HTML（兼容旧版 Markdown 一键迁移）；HTML 预览与离线下载遵循严格 CSP 沙箱与静态白名单重建，源文件上限 256 KiB，相对路径本地图片内嵌总预算 4 MiB（单图 2 MiB）。

---

## 2. 领域模型与三层架构

```text
┌──────────────────────────────┐        ┌───────────────────────────────────┐
│  全局技能与插件协同 (v0.5)     │        │       工程资产库 (Repo Registry)   │
│  - 探测已装 DSH 插件/技能/工具  │        │  - 工程名 / Git仓库路径 / 远端      │
│  - 5 大能力槽位优先级与降级策略 │        │  - 绝对 worktree 根目录            │
└──────────────┬───────────────┘        └────────────────┬──────────────────┘
               │ 默认继承 / 项目级微调                    │ 1 : N（单分支唯一复用）
               │                                         ▼
               │                        ┌───────────────────────────────────┐
               │                        │    共享分支工作区 (Branch Worktree) │
               │                        │  - 物理目录 / 同步状态 / 冲突记录   │
               │                        │  - [v0.5] 分支工作区占用（反向引用）│
               │                        │  - [v0.5] 脏状态与孤儿安全清理校验  │
               │                        └────────────────┬──────────────────┘
               │                                         │ M : N（symlink 挂载）
               ▼                                         ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                      项目工作空间 (DSH Project Workspace)                   │
│  - 独立目录 (cwd) / AGENTS.md / .dsh/skills / .agents/skills / MemSearch   │
│  - 工程分支挂载 (repos/<mountName>) + 项目级技能偏好微调                    │
│  - 需求集合 (REQ-xxx: 4 份 HTML / 交付物 / 核对报告 / 关联会话)              │
│  - 临时会话集合 & 运行态诊断 (Running Agents / Jobs / Terminals)            │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## 3. 宽屏主工作台界面与交互架构

前端继续采用零构建单文件 `client.js`（`React.createElement` + 宿主 `--dsw-alias-*` 主题变量 + 中英双语），完全适配 DSH 明暗主题。

### 3.1 全局工作台（3 个顶层视图）
1. **项目总览**：
   - 搜索框（按项目名、路径、工程分支检索）+ 状态筛选（全部 / 待处理异常 / 正常）。
   - 宽屏卡片网格展示项目路径、关联的 `工程 @ 分支` 标签（共享分支标出「Shared」及共享项目提示）、冲突/待确认/运行中聚合徽章、需求数及快捷操作（全部同步、编辑工程关联、进入工作台）。
   - 「新建项目」「编辑工程关联」采用右侧宽抽屉，实时预览每条选择的 `repos/<mountName>` 挂载路径，保留分支搜索、拉取远端分支与重复校验。
2. **工程资产库**：
   - 保留批量添加工程表单与 DSH 主机目录弹窗（支持新建目录与绝对路径直跳）。
   - 左右分栏：左侧列出已登记工程与引用项目提示；右侧为 **「分支工作区占用」** 表格，展示该工程所有已检出分支 worktree 的物理路径、工作区干净/脏状态、同步状态、引用项目列表，以及面向无引用且干净目录的 **「安全清理」** 按钮（不满足安全条件时明确给出禁用原因）。
3. **技能与插件协同**：
   - 顶部汇总卡片（插件已就绪 / 内置兜底 / 已停用 / 已探测 DSH 插件数）与「重新探测环境」按钮。
   - 展示运行时及宿主目录中探测到的外部 DSH 插件清单（如 `@tt-a1i/archify-dsh`、`dsh-mattpocock-skills-deck` 及其版本与技能数）。
   - 5 个能力槽位配置卡片支持开关启停、编辑优先插件名、优先技能名及补充指令并持久化保存。

### 3.2 项目详情工作台（4 个高内聚分区）
- **顶部常驻栏**：返回面包屑、项目名、一键复制工作区路径、`全部同步`、`编辑工程关联`、`新建临时对话`、`删除项目`（明确弹窗提示绝不删除底层仓库与共享 worktree）。
- **异常置顶横幅**：任一分支处于冲突或等待人工确认状态时置顶警示，一键跳转至「工程分支与同步」。
- **Tab 1：需求管理**（左右分栏，扁平化 6 页签：需求文档 / 开发设计 / 测试用例 / 验收记录 / 文档代码核对 / 关联会话；移除交付物中心与研发中心外壳）：
  - 左栏：需求搜索、内联新建需求（支持可选勾选本次需求重点涉及的工程分支 `focusSelections`）、需求列表。
  - 右栏：顶部展示当前生效的架构图引擎徽章（如 `架构图引擎: @tt-a1i/archify-dsh` 或 `内置兜底`）及动作条（基于此需求新建会话、开始只读核对、旧版 Markdown 一键迁移 HTML、刷新），下方 4 个子页签清晰切分：
    - **研发中心**：横向切换四份文档（需求文档 `requirements.html`、开发设计 `design.html`、测试用例 `test-cases.html`、验收记录 `acceptance.html`），沿用 CSP 沙箱安全预览。
    - **交付物中心**：展示 `artifacts/` 顶层 HTML 与 `artifacts/deliverables/` 交付文件，对本地 HTML 展示 **256 KiB 离线导出体积进度条**与超限拦截提示；保留工程文件引用的增删预览下载。
    - **核对报告**：展示只读核对状态、结构化三态报告与跳转原只读会话入口。
    - **关联会话**：展示绑定本需求的历史会话列表并支持一键续做。
- **Tab 2：工程分支与同步**：表格化呈现所有挂载分支、`repos/<mountName>`、共享项目警示、同步状态、上次同步时间与单行同步/人工确认操作；冲突行内联展开冲突文件、最近错误与解决指引。
- **Tab 3：项目规则与技能**：
  - 项目根目录 `AGENTS.md` 在线查看、推荐模板初始化与保存（限 256 KiB，禁止符号链接越界）。
  - 自动列出项目目录 `.dsh/skills` 与 `.agents/skills` 中的项目专属技能。
  - 「本项目技能偏好微调」表格：对 5 个槽位逐项选择 `继承全局默认` / `优先外部插件` / `强制仅用内置兜底` / `在本项目中停用`。
  - 「系统提示词注入预览」：按需预览需求开发、临时对话、只读核对三种模式下实际注入给 Agent 的完整上下文与技能路由策略。
- **Tab 4：会话记录**：顶部展示运行态诊断条（运行中 Agent / 后台任务 / 活跃终端数，编辑工程关联被阻断时可一眼定位原因）；下方统一筛选并搜索全部会话（需求会话 / 临时会话 / 只读核对）。

---

## 4. 外部 DSH 插件与技能软路由设计（`lib/ecosystem.js`）

`@tt-a1i/archify-dsh` 与 `dsh-mattpocock-skills-deck` 均为独立的 DeepSeek Harness 插件，不写入本插件的 `dependencies` 或 `peerDependencies`。

### 4.1 运行时多路只读探测
1. **运行时注册表探测**：防御性检查 DSH `ctx` 上暴露的插件注册表（`ctx.root?.registry` / `ctx.registry` / `ctx.plugins`）、已注册工具（`ctx.tools?.list?.()`）及技能服务（`ctx.skills?.list?.()`）。
2. **宿主目录探测**：只读扫描 `$DSH_HOME/profiles/<profile>/`（含 `web` / `desktop` / `tui` 等 profile 下的 `package.json`、`node_modules/`、`cordis.patch.yml`）以及 `$DSH_HOME` 顶层 `plugins/`、`extensions/`、`node_modules/`、`bundles/` 的 `package.json` 及包内 `skills/*/SKILL.md`；同步解析 `cordis.yml` / `cordis.patch.yml` 中的插件声明以及全局技能目录（`$DSH_HOME/skills`、`~/.dsh/skills`、`~/.agents/skills`）。
3. **项目本地技能探测**：扫描 `<project.path>/.dsh/skills` 与 `<project.path>/.agents/skills`。

### 4.2 默认能力槽位与降级策略

| 槽位 ID | 研发环节 | 默认优先 DSH 插件 | 默认匹配技能 / 工具线索 | 命中时核心指令 | 未安装时内置兜底 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `architecture_diagram` | 架构图与跨工程可视化 | `@tt-a1i/archify-dsh` | skill/tool: `archify` | 优先调用 `@tt-a1i/archify-dsh`；推荐输出无脚本静态 SVG 至 `artifacts/assets/` 并由顶层交付 HTML 相对路径引用（利用 4 MiB 图片预算规避 256 KiB 源 HTML 截断） | 生成纯净无脚本内联 SVG 或相对静态 SVG，保证离线导出 <= 256 KiB |
| `requirement_clarify` | 需求澄清与领域建模 | `dsh-mattpocock-skills-deck` | `grilling`, `grill-me`, `domain-modeling`, `write-a-prd` | 优先激活已探测的澄清/建模技能并将结论沉淀至需求四文档 | 直接按需求文档章节结构梳理范围、规则与验收标准 |
| `architecture_design` | 跨工程方案与模块设计 | `dsh-mattpocock-skills-deck` | `codebase-design`, `design-an-interface` | 优先激活模块与接口设计技能，并在 `design.html` 标明精确 `repos/<mount-name>` 路径 | 基于挂载清单编写方案、接口与兼容性风险 |
| `code_implementation` | 代码实现、重构与回归测试 | `dsh-mattpocock-skills-deck` | `tdd`, `improve-codebase-architecture` | 优先激活 TDD 与重构技能，Git 写操作严格走 `project_worktrees_*` 工具 | 遵循 `AGENTS.md` 实现并补充回归测试 |
| `code_review_audit` | 代码自检与只读核对 | `dsh-mattpocock-skills-deck` | `code-review`, `review` | 常规会话用于代码评审；只读核对会话强制叠加只读约束（由 `isolation.js` 兜底拦截） | 输出「已对齐 / 存在偏差 / 证据不足」三态对照报告 |

> **防幻觉约束**：当某槽位首选插件未安装时，系统提示词**绝不提及**未安装的插件或工具名称，仅输出清晰可执行的内置兜底指令。

---

## 5. 持久化与 HTTP API 增量设计

- **零迁移持久化**：保持 `project_worktrees` v1 与 `project_worktree_requirements` v1 存储域结构兼容，新增独立 `project_worktree_ecosystem` v1 存储域保存全局槽位配置（`config`）与单项目微调（`overrides`）。
- **向后兼容的 `/api/project-worktrees` 新增 Actions**：
  - `repoWorktrees`：返回工程分支 worktree 占用、脏状态、同步态、引用项目及是否可安全清理。
  - `pruneWorktree`：三重校验（0 引用 + 工作区干净无挂起 Git 操作 + 路径位于 `worktreeRoot` 内）后执行无 `--force` 的 `git worktree remove` 并移除元数据。
  - `deleteProject`：校验无运行中任务后，删除 DSH Workspace 登记、插件项目记录及项目目录（不跟随符号链接，底层仓库与共享 worktree 零影响）。
  - `projectAgentsMd`：读写项目根目录 `AGENTS.md`（防符号链接逃逸，上限 256 KiB）。
  - `projectRuntimeStatus`：返回项目运行中 Agent、后台任务与活跃终端统计。
  - `listAllSessions`：返回项目内全类型会话（需求 / 临时 / 核对）统一列表。
  - `ecosystemStatus` / `updateSkillRouting` / `updateProjectSkillOverrides` / `promptPreview`：生态探测、全局与单项目路由配置及提示词实时预览。


---

## 6. v0.5.3 交互与提示词规则修订说明

1. **需求详情页扁平化**：移除「交付物中心」与「研发中心」中间层级，将「需求文档」「开发设计」「测试用例」「验收记录」「文档代码核对」「关联会话」直接提升为平级子页签。
2. **单按钮直达对话**：需求操作区仅保留「基于此需求新建对话」，点击后创建并立即自动跳转至新对话，取消原先二次点击的「打开新会话」按钮。
3. **需求对话强制同步四文档 + 临时对话彻底隔离**：
   - 在 `lib/requirements.js` 的 `contextForSession` 中内置四文档同步规则与配置插件/技能使用指引，仅对需求关联会话生效。
   - 项目级「新建临时对话」不绑定需求，`contextForSession` 返回空串，绝不携带四文档同步指令（因此该规则不写入项目根 `AGENTS.md`）。
4. **文档代码核对（代码只读 + 文档同步）**：
   - 统一标签与按钮文案为「文档代码核对」并配备通俗说明。
   - 升级 `lib/isolation.js` 逻辑守卫：核对会话仍严禁修改业务仓库代码、运行测试或执行 Git 写操作，但放行且限定 `write/edit/str_replace_editor/apply_patch` 仅可写入当前需求目录 `requirements/<REQ-xxx>/`，以便在发现偏差需要同步时使用已配置插件/技能直接更新受影响的文档。


---

## 7. v0.5.4 强约束画图与技能调用协议修订

针对“Agent 加载了 `codebase-design` / `domain-modeling`，但跳过 `archify` 且未在 `design.html` 绘制架构图与流程图”的实测问题，v0.5.4 补强四处底层机制：
1. **升级 `design.html` 脚手架**：新建需求默认包含 `## 系统架构图` 与 `## 核心业务与数据流程图` 标准章节。
2. **提升规则权重至 `systemPrompt.section`**：新增 `RequirementsService.rulesForSession`，将“四文档同步、强制先调用 `archify` 技能（已安装时）、`design.html` 必须包含架构图与流程图（禁止纯文字链路与裸 Mermaid）、每轮末尾输出「本轮文档与技能执行回执」”直接注入高优先级规则区；临时对话返回空串，完全隔离。
3. **建会话前预热生态探测**：`startSession` 在创建会话前若发现探测缓存为空，自动先执行 `ecosystem.discoverEnvironment()`，杜绝首次对话漏注入已装插件。
4. **放行安全静态图示样式**：在 `lib/preview-css.js` 与 `lib/static-preview.js` 中补充纯展示型 CSS/SVG 属性白名单（如 `box-shadow`、`grid-column/row`、`stroke-miterlimit`、`paint-order`、`letter-spacing` 等），保障静态架构图与流程图在安全沙箱 iframe 内完整还原。


---

## 8. v0.5.5 开发设计章节补齐与空白会话自动隐藏

1. **补齐 `design.html` 标准章节与提示词规范**：
   - 开发设计默认脚手架扩展为：**涉及工程与分支、系统架构图、核心业务与数据流程图、方案设计、接口设计、数据库设计、兼容性与风险**。
   - 在 `RequirementsService.buildSessionRules` 与 `lib/ecosystem.js`（`architecture_design` 槽位）中同步强化要求：更新 `design.html` 时必须维护「接口设计」（路径、入参/出参、错误码、鉴权与幂等）与「数据库设计」（表结构、字段类型、索引约束、ER 关系与迁移策略）；不涉及时需显式注明而非遗漏。
2. **自动隐藏未输入的空白会话**：
   - 在 `RequirementsService.sessionRows`（覆盖「关联会话」与「临时会话」）及 `listAllSessions`（覆盖项目级「会话记录」）中引入 `isPopulatedSession` 过滤机制：
     - 仅点击新建对话但未输入任何内容即关闭的空白会话（标题为空或通用占位符，且会话事件流中无 `turn/start` / `user/*` / `assistant/*` / `tool/*` 等交互事件），自动不予展示。
     - 已产生真实对话的会话（即使标题尚未生成）以及「文档代码核对」会话均正常展示。
