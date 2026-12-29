window.__ModuleLoader__.load({
  id: '@local/dsh-project-worktrees',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback, useId } = React
    const PANEL_ID = 'project-worktrees'
    const NS = 'project-worktrees'

    const en = {
      panel: 'Projects',
      linkedRequirement: 'Linked requirement',
      title: 'Project worktrees',
      intro: 'Compose multi-repository projects on shared branch worktrees with isolated project workspaces, guarded sync/push, and soft DSH plugin/skill routing.',
      navProjects: 'Projects',
      navRepos: 'Repositories',
      navEcosystem: 'Plugins & skills',
      backToProjects: 'Back to projects',
      refresh: 'Refresh',
      loading: 'Loading…',
      saving: 'Saving…',
      close: 'Close',
      cancel: 'Cancel',
      save: 'Save',
      retry: 'Retry',
      remove: 'Remove',
      expand: 'Expand',
      collapse: 'Collapse',
      copyPath: 'Copy path',
      copied: 'Copied',
      searchProjects: 'Search projects by name, path, or repo',
      noProjects: 'No projects yet. Register repositories first, then create a project.',
      noMatchingProjects: 'No matching projects.',
      filterAll: 'All',
      filterAttention: 'Needs attention',
      filterActive: 'Active',
      newProject: 'New project',
      editProject: 'Edit associations',
      deleteProject: 'Delete project',
      deleteProjectConfirm: 'Delete project "{name}"? Workspace: {path}. Requirements: {count}. The workspace directory and plugin metadata will be removed. Historical sessions, Git repositories, branches, and shared worktrees are retained.',
      deletionIncomplete: 'Deletion incomplete',
      deletionStage: 'Failed or pending stage: {stage}',
      deletionSessionsPreserved: 'Historical sessions are retained. Other project actions are unavailable until deletion completes.',
      deletionRetry: 'Retry deletion',
      deletionStageWorkspace: 'Workspace registration',
      deletionStageDirectory: 'Project directory',
      deletionStageMetadata: 'Project metadata',
      openWorkspace: 'Open workbench',
      projectWorkspace: 'Project workspace',
      workspaceNotReady: 'Workspace is not registered.',
      workspaceMissing: 'The project workspace is not registered in DSH.',
      sync: 'Sync',
      syncAll: 'Sync all',
      syncing: 'Syncing…',
      syncResults: 'Sync results',
      syncSuccess: 'Synced',
      syncSkipped: 'Skipped',
      syncFailed: 'Failed',
      confirm: 'Confirm resolution',
      statusUnsynced: 'Not synced',
      statusSynced: 'Synced',
      statusConflict: 'Conflict',
      statusPending: 'Awaiting confirmation',
      statusUnknown: 'Unknown',
      conflictBanner: '{count} branch(es) have unresolved conflicts or are waiting for your manual confirmation before push.',
      goToBranches: 'Inspect branches',
      tabRequirements: 'Requirements',
      tabBranches: 'Branches & sync',
      tabRulesSkills: 'Project rules & skills',
      tabSessions: 'Sessions',
      newSession: 'New temporary chat',
      openingTemporarySession: 'Creating temporary chat…',
      repositories: 'Repositories',
      repositoryManagement: 'Repository library',
      addRepository: 'Add repository',
      noRepositories: 'No repositories registered yet.',
      deleteRepo: 'Remove registration',
      deleteRepoConfirm: 'Remove this repository registration? Existing Git files and worktrees are not deleted.',
      repoUsage: 'Referenced by: {projects}',
      repoProtection: 'Repositories still referenced by projects cannot be removed. Removing registration never deletes local Git data.',
      projectNameSeparator: ', ',
      branchOccupancy: 'Branch worktree occupancy',
      branchOccupancyHint: 'Inspect every checked-out branch worktree, which projects share it, dirty state, and safely prune clean unreferenced worktrees.',
      refreshOccupancy: 'Refresh selected repository',
      occupancyUpdated: 'Last checked',
      noWorktreesFound: 'No checked-out branch worktrees yet. Worktrees are created on demand when a project selects a branch.',
      colBranch: 'Branch',
      colPath: 'Physical worktree path',
      colWorktreeState: 'Working tree',
      colSyncState: 'Sync state',
      colReferencedBy: 'Shared by projects',
      colActions: 'Actions',
      worktreeClean: 'Clean',
      worktreeDirty: 'Uncommitted changes',
      worktreeOrphan: 'Unreferenced',
      pruneWorktree: 'Safe prune',
      pruning: 'Pruning…',
      pruneConfirm: 'Remove unreferenced clean worktree for {repo} @ {branch}? The Git branch itself is preserved.',
      pruneBlockedReferenced: 'Still referenced by active projects',
      pruneBlockedDirty: 'Has uncommitted changes',
      pruneBlockedOutside: 'Outside configured worktree root',
      pruneBlockedOperation: 'Git operation or confirmation pending',
      sharedWith: 'Shared with: {projects}',
      exclusiveBranch: 'Exclusive to this project',
      mountName: 'Mount path',
      lastSynced: 'Last sync',
      syncedExplanation: 'Last sync succeeded; remote is checked again before push.',
      lastError: 'Last error',
      conflictFiles: 'Conflict files',
      conflictInstructions: 'Ask an Agent in a project session to resolve conflicts, then call project_worktrees_continue. Confirm here after reviewing its report.',
      pendingInstructions: 'The Agent finished resolving conflicts. Review its report in chat, then click Confirm resolution to allow pushing.',
      interruptedSyncInstructions: 'Only acknowledge after manually verifying complete recovery of Git state and data, with no Git operation or conflicts remaining. Preserve all stashes. Clearing this interruption does not sync the branch; pushing remains blocked until a successful sync.',
      interruptedSyncConfirm: 'Have you manually inspected and recovered the Git state and data, and preserved all stashes? This clears the interruption only: the branch remains unsynced and cannot be pushed until successfully synced.',
      acknowledgeInterruptedSync: 'Acknowledge manual recovery',
      interruptedSyncPhase: 'Interrupted phase',
      interruptedSyncStashOid: 'Stash OID',
      interruptedSyncStashMessage: 'Stash message',
      interruptedSyncUnknown: 'Unknown',
      sharedNote: 'Projects selecting the same branch share one physical worktree, uncommitted changes, and sync state.',
      logicalNote: 'Logical isolation: file tools are bounded to this project and its selected worktrees; shell reads remain outside this boundary.',
      requirements: 'Requirements',
      newRequirement: 'New requirement',
      requirementTitle: 'Requirement title',
      createRequirement: 'Create',
      focusBranchesLabel: 'Primary target branches (optional)',
      noRequirements: 'No requirements yet.',
      noMatchingRequirements: 'No matching requirements.',
      searchRequirements: 'Search requirements by ID or title',
      docRequirements: 'Requirements',
      docDesign: 'Design',
      docTestCases: 'Test cases',
      docAcceptance: 'Acceptance',
      subTabAudit: 'Doc-code check',
      subTabHistory: 'Linked chats',
      requirementDocuments: 'Requirement documents',
      requirementHistory: 'Linked chats',
      noRequirementSessions: 'No chats are linked to this requirement yet.',
      newRequirementSession: 'New requirement chat',
      authoringHint: 'New documents start as drafts. Describe your scenario in a linked chat to use writing skills and see coverage feedback. Refresh here to preview. Doc-code checks may update documents.',
      openingRequirementSession: 'Opening chat…',
      openSessionBtn: 'Open chat',
      untitledSession: 'Untitled session',
      lastUpdated: 'Updated',
      emptyDocument: 'No document content yet.',
      missingDocument: 'The document file is missing.',
      truncatedDocument: 'Preview limited to 256 KiB. Open the file to read the rest.',
      noRequirementDocuments: 'No documents are available.',
      migrateDocuments: 'Migrate to HTML',
      migratingDocuments: 'Migrating…',
      migrateHint: 'Create HTML copies and switch this requirement to HTML while preserving original Markdown files.',
      startRequirementAudit: 'Doc-code check',
      startingRequirementAudit: 'Checking docs & code…',
      auditConversationHint: 'Compares the 4 requirement documents against the selected branch code to identify aligned, diverged, and unverified items. Never edits repository code, runs tests, or changes Git state; synchronizes affected documents automatically when deviations need updates.',
      openAuditSession: 'Open check chat',
      auditReport: 'Doc-code check',
      auditPending: 'Doc-code check is queued.',
      auditRunning: 'Checking documents against code…',
      auditCompleted: 'Doc-code check completed.',
      auditFailed: 'Doc-code check did not complete.',
      auditNoPreview: 'No check report yet. Click "Doc-code check" above to run a consistency check.',
      viewAudit: 'View check',
      ecosystemTitle: 'Plugin & skill routing',
      ecosystemIntro: 'Choose installed plugins or skills for each task. Projects inherit these defaults unless overridden.',
      redetect: 'Re-detect environment',
      detecting: 'Detecting…',
      lastProbed: 'Last scanned',
      scannedRoot: 'Scanned DSH home',
      detectedPlugins: 'Detected DSH plugins',
      noDetectedPlugins: 'No external DSH plugins detected in host directories or runtime registry yet.',
      slotsReady: 'Ready',
      slotsFallback: 'Built-in fallback',
      slotsDisabled: 'Disabled',
      slotEnabled: 'Enable slot',
      pluginMode: 'Plugin mode',
      skillMode: 'Skill mode',
      preferredPluginLabel: 'Plugin',
      preferredSkillsLabel: 'Installed skills (up to 20)',
      pluginSkills: 'Plugin skills (optional, up to 20)',
      searchPlugins: 'Search installed plugins',
      searchSkills: 'Search skills',
      pluginFirst: 'Select a plugin first',
      pluginOnly: 'This plugin has no skills. Only the plugin will be used.',
      unavailable: 'Unavailable',
      noInstalledMatch: 'No installed items match.',
      selectSkill: 'Select at least one skill',
      effectiveRoute: 'Effective selection',
      taskScene: 'Task',
      projectPolicy: 'Project policy',
      customNoteLabel: 'Extra instruction (optional)',
      saveRouting: 'Save global routing',
      savedRouting: 'Global routing saved.',
      badgeFallback: 'Built-in fallback',
      badgeDisabled: 'Disabled',
      diagramEngineLabel: 'Diagram engine',
      projectRulesTitle: 'Project AGENTS.md',
      projectRulesHint: 'Stored directly in the project root directory (never inside business Git repositories).',
      initAgentsMd: 'Initialize template',
      saveAgentsMd: 'Save AGENTS.md',
      agentsMdSaved: 'AGENTS.md saved.',
      localSkillsTitle: 'Project-local skills (.dsh/skills & .agents/skills)',
      noLocalSkills: 'No project-local skills found yet.',
      projectOverridesTitle: 'Project skill preferences',
      projectOverridesHint: 'Customize individual tasks. No preference skips the global choice without preventing use of plugins or skills.',
      overrideInherit: 'Inherit global',
      overrideCustom: 'Custom',
      overrideNone: 'No preference',
      saveOverrides: 'Save project preferences',
      overridesSaved: 'Project preferences saved.',
      promptPreviewTitle: 'Injected system prompt preview',
      promptModeRequirement: 'Requirement session',
      promptModeTemporary: 'Temporary session',
      promptModeAudit: 'Doc-code check',
      loadPromptPreview: 'Preview injected prompt',
      sessionsTitle: 'Project sessions',
      runtimeStatusTitle: 'Runtime activity',
      runtimeIdle: 'Idle — safe to edit project associations',
      runtimeBusy: 'Active tasks detected — stop running Agents/jobs/terminals before editing associations',
      runningAgentsLabel: 'Running Agents',
      activeJobsLabel: 'Active jobs',
      activeTerminalsLabel: 'Active terminals',
      sessionFilterAll: 'All sessions',
      sessionFilterReq: 'Requirement',
      sessionFilterTemp: 'Temporary',
      sessionFilterAudit: 'Doc-code check',
      searchSessions: 'Search sessions by title or requirement',
      noSessionsFound: 'No sessions recorded yet.',
      jumpPath: 'Jump to host path (optional)',
      goToPath: 'Go',
      jumpPathHint: 'Enter an absolute path on the DSH host.',
      requiredRepoFields: 'Name, repository path, and worktree root are required.',
      chooseDirectory: 'Choose directory',
      hostPaths: 'Directories are on the DSH host machine, not your browser computer.',
      home: 'Home',
      parentDirectory: 'Parent',
      chooseCurrent: 'Select this directory',
      newDirectory: 'New directory',
      directoryName: 'Directory name',
      createDirectory: 'Create',
      noDirectories: 'No child directories.',
      truncated: 'Directory list truncated.',
      saveAll: 'Save unsaved rows',
      saved: 'Saved',
      pending: 'Not saved',
      name: 'Name',
      repositoryPath: 'Repository path',
      repositoryPathHint: 'Absolute path to a bare Git repo (recommended) or normal clone root.',
      worktreeRoot: 'Worktree root',
      worktreeRootHint: 'Absolute directory storing one worktree per branch.',
      remote: 'Remote',
      remoteHint: 'Optional, defaults to origin.',
      noRemote: 'No remote',
      projectName: 'Project name',
      projectNameHint: 'Also used as the DSH workspace title.',
      projectNameReadOnly: 'Editing updates branch associations without renaming the project.',
      selections: 'Repository & branch selections',
      repository: 'Repository',
      branch: 'Branch',
      selectRepository: 'Select repository',
      branchPlaceholder: 'Select branch',
      searchBranches: 'Search branches',
      noMatches: 'No matching branches. Selected branch preserved.',
      noBranches: 'No branches found.',
      branchLoading: 'Loading branches…',
      remoteOnly: 'remote only',
      refreshBranches: 'Fetch branches',
      duplicateSelection: 'Cannot select the same repository and branch twice.',
      noSelections: 'Select at least one repository and branch.',
      addSelection: 'Add repository branch',
      createProject: 'Create project',
      saveProject: 'Save associations',
      editSafety: 'Removing an association never deletes repositories, shared worktrees, or uncommitted code.',
      editStopAgents: 'Stop all running Agents, background jobs, and active terminals in this project before saving.',
      editFailureHelp: 'Stop running tasks, or cancel and reopen if the project changed in another window.',
      mountPreviewLabel: 'Mount path preview',
      mountPreviewLoading: 'Planning mount paths…',
      formError: 'Could not complete the action.',
    }

    const zh = {
      panel: '项目',
      linkedRequirement: '关联需求',
      title: '项目 worktree',
      intro: '以共享分支 worktree 组合多工程 DSH 项目：每个工程的每个分支只建一份物理目录，每个项目拥有独立工作区、需求文档、记忆与插件协同配置。',
      navProjects: '项目总览',
      navRepos: '工程资产库',
      navEcosystem: '技能与插件协同',
      backToProjects: '返回项目总览',
      refresh: '刷新',
      loading: '加载中…',
      saving: '保存中…',
      close: '关闭',
      cancel: '取消',
      save: '保存',
      retry: '重试',
      remove: '移除',
      expand: '展开',
      collapse: '收起',
      copyPath: '复制路径',
      copied: '已复制',
      searchProjects: '按项目名、路径或关联工程搜索',
      noProjects: '还没有项目。请先在「工程资产库」登记工程，再新建项目。',
      noMatchingProjects: '没有匹配的项目。',
      filterAll: '全部',
      filterAttention: '待处理异常',
      filterActive: '正常',
      newProject: '新建项目',
      editProject: '编辑工程关联',
      deleteProject: '删除项目',
      deleteProjectConfirm: '确认删除项目「{name}」？工作区：{path}。需求数量：{count}。将移除工作区目录与插件元数据；历史会话、Git 仓库、分支及共享 worktree 均保留。',
      deletionIncomplete: '删除未完成',
      deletionStage: '失败或待完成阶段：{stage}',
      deletionSessionsPreserved: '历史会话会保留。删除完成前不能执行其他项目操作。',
      deletionRetry: '重试删除',
      deletionStageWorkspace: '工作区注册',
      deletionStageDirectory: '项目目录',
      deletionStageMetadata: '项目元数据',
      openWorkspace: '进入工作台',
      projectWorkspace: '项目工作区',
      workspaceNotReady: '工作区尚未登记。',
      workspaceMissing: '项目工作区尚未登记到 DSH。',
      sync: '同步',
      syncAll: '全部同步',
      syncing: '同步中…',
      syncResults: '本次同步结果',
      syncSuccess: '已同步',
      syncSkipped: '已跳过',
      syncFailed: '失败',
      confirm: '确认解决',
      statusUnsynced: '未同步',
      statusSynced: '已同步',
      statusConflict: '存在冲突',
      statusPending: '等待人工确认',
      statusUnknown: '未知',
      conflictBanner: '当前项目有 {count} 个分支存在冲突或等待人工确认，确认前禁止推送。',
      goToBranches: '前往处理',
      tabRequirements: '需求管理',
      tabBranches: '工程分支与同步',
      tabRulesSkills: '项目规则与技能',
      tabSessions: '会话记录',
      newSession: '新建临时对话',
      openingTemporarySession: '正在创建临时对话…',
      repositories: '工程',
      repositoryManagement: '工程资产库',
      addRepository: '批量添加工程',
      noRepositories: '还没有登记工程。',
      deleteRepo: '移除登记',
      deleteRepoConfirm: '移除此工程登记？已有 Git 仓库文件和 worktree 目录不会被删除。',
      repoUsage: '引用项目：{projects}',
      repoProtection: '仍被项目引用的工程禁止移除登记；移除登记不会删除本地 Git 仓库或 worktree 文件。',
      projectNameSeparator: '、',
      branchOccupancy: '分支工作区占用',
      branchOccupancyHint: '查看各工程已创建的分支 worktree 物理目录、共享引用项目与工作区脏状态；对无引用且干净的遗留目录支持安全清理。',
      refreshOccupancy: '刷新当前工程占用',
      occupancyUpdated: '上次检查',
      noWorktreesFound: '该工程尚无已检出的分支 worktree（项目选用分支时会自动按需创建）。',
      colBranch: '分支',
      colPath: '物理 worktree 路径',
      colWorktreeState: '工作区状态',
      colSyncState: '同步状态',
      colReferencedBy: '引用项目',
      colActions: '操作',
      worktreeClean: '干净',
      worktreeDirty: '有未提交改动',
      worktreeOrphan: '无项目引用',
      pruneWorktree: '安全清理',
      pruning: '清理中…',
      pruneConfirm: '确认安全清理无引用的 worktree（{repo} @ {branch}）？仅移除该物理目录，Git 分支本身会保留。',
      pruneBlockedReferenced: '仍有项目引用，禁止清理',
      pruneBlockedDirty: '存在未提交改动，禁止清理',
      pruneBlockedOutside: '目录不在配置的 worktree 根目录内',
      pruneBlockedOperation: '存在进行中的 Git 操作或待确认冲突',
      sharedWith: '与以下项目共享：{projects}',
      exclusiveBranch: '仅本项目使用',
      mountName: '挂载路径',
      lastSynced: '上次同步',
      syncedExplanation: '上次同步成功；推送前会再次检查远端。',
      lastError: '最近错误',
      conflictFiles: '冲突文件',
      conflictInstructions: '请在项目会话中让 Agent 解决冲突并调用 project_worktrees_continue，审阅报告后再在此确认。',
      pendingInstructions: 'Agent 已完成冲突解决。请核对会话报告后点击「确认解决」，确认后才允许推送。',
      interruptedSyncInstructions: '仅在人工核验 Git 状态和数据已完整恢复、没有进行中的 Git 操作或冲突后才能确认；保留所有 stash。解除中断不等于同步完成，成功同步前仍不能推送。',
      interruptedSyncConfirm: '是否已人工检查并恢复 Git 状态和数据，并保留所有 stash？此操作仅解除中断，分支仍未同步，成功同步前不能推送。',
      acknowledgeInterruptedSync: '确认已人工恢复',
      interruptedSyncPhase: '中断阶段',
      interruptedSyncStashOid: 'Stash OID',
      interruptedSyncStashMessage: 'Stash 信息',
      interruptedSyncUnknown: '未知',
      sharedNote: '多个项目选用同一工程的同一分支时，物理 worktree、文件、未提交改动和同步状态完全共享。',
      logicalNote: '逻辑隔离：文件工具限制在本项目及所选 worktree 内；shell 读取不受此边界限制。',
      requirements: '需求列表',
      newRequirement: '新建需求',
      requirementTitle: '需求标题',
      createRequirement: '创建需求',
      focusBranchesLabel: '重点涉及的工程分支（可选）',
      noRequirements: '还没有需求，点击上方「新建需求」开始。',
      noMatchingRequirements: '没有匹配的需求。',
      searchRequirements: '按编号或标题搜索需求',
      docRequirements: '需求文档',
      docDesign: '开发设计',
      docTestCases: '测试用例',
      docAcceptance: '验收记录',
      subTabAudit: '文档代码核对',
      subTabHistory: '关联会话',
      requirementDocuments: '需求文档',
      requirementHistory: '关联会话',
      noRequirementSessions: '这条需求还没有关联会话。',
      newRequirementSession: '基于此需求新建对话',
      authoringHint: '新建需求先生成草稿。在关联对话中说明场景，助手会按需使用写作技能并反馈覆盖缺口。返回后点「刷新」查看文档。「文档代码核对」可能更新文档。',
      openingRequirementSession: '正在新建并跳转对话…',
      openSessionBtn: '打开会话',
      untitledSession: '未命名会话',
      lastUpdated: '最近更新',
      emptyDocument: '文档暂无内容。',
      missingDocument: '文档文件不存在。',
      truncatedDocument: '仅预览前 256 KiB，完整内容请查看源文件。',
      noRequirementDocuments: '暂无可查看的文档。',
      migrateDocuments: '迁移文档为 HTML',
      migratingDocuments: '正在迁移…',
      migrateHint: '创建 HTML 副本并将此需求切换为 HTML，原 Markdown 文件保持不变。',
      startRequirementAudit: '文档代码核对',
      startingRequirementAudit: '正在核对文档与代码…',
      auditConversationHint: '对照本需求的 4 份文档（需求文档、开发设计、测试用例、验收记录）与当前工程分支源码，自动梳理「已对齐 / 存在偏差 / 证据不足」项；严禁修改业务代码、运行测试或操作 Git，但若发现偏差且需要同步，会使用已配置插件/技能自动更新受影响的文档。',
      openAuditSession: '打开核对对话',
      auditReport: '文档代码核对',
      auditPending: '文档代码核对已排队。',
      auditRunning: '正在对照文档与代码…',
      auditCompleted: '文档代码核对已完成。',
      auditFailed: '文档代码核对未完成。',
      auditNoPreview: '暂无核对记录，点击上方「文档代码核对」即可自动检查文档与代码一致性。',
      viewAudit: '查看核对',
      ecosystemTitle: '技能与插件协同',
      ecosystemIntro: '按任务选择本地已安装的插件或技能。各项目默认继承此处的配置。',
      redetect: '重新探测环境',
      detecting: '探测中…',
      lastProbed: '上次探测时间',
      scannedRoot: '扫描目录',
      detectedPlugins: '已探测到的 DSH 插件',
      noDetectedPlugins: '未探测到已安装的外部插件，仍可使用技能模式。',
      slotsReady: '已就绪',
      slotsFallback: '内置兜底',
      slotsDisabled: '已停用',
      slotEnabled: '启用该协同槽位',
      pluginMode: '插件模式',
      skillMode: '技能模式',
      preferredPluginLabel: '插件',
      preferredSkillsLabel: '本地技能（最多 20 项）',
      pluginSkills: '插件内技能（选填，最多 20 项）',
      searchPlugins: '搜索已安装插件',
      searchSkills: '搜索技能',
      pluginFirst: '请先选择插件',
      pluginOnly: '该插件不含技能，仅使用插件。',
      unavailable: '不可用',
      noInstalledMatch: '未找到匹配的已安装项。',
      selectSkill: '请至少选择一个技能',
      effectiveRoute: '实际生效预览',
      taskScene: '任务场景',
      projectPolicy: '本项目策略',
      customNoteLabel: '补充指令（可选）',
      saveRouting: '保存全局协同配置',
      savedRouting: '全局协同配置已保存。',
      badgeFallback: '内置兜底',
      badgeDisabled: '已停用',
      diagramEngineLabel: '架构图引擎',
      projectRulesTitle: '项目级 AGENTS.md',
      projectRulesHint: '直接存储在项目工作区根目录，不会写入任何业务代码仓库。',
      initAgentsMd: '初始化推荐模板',
      saveAgentsMd: '保存 AGENTS.md',
      agentsMdSaved: 'AGENTS.md 已保存。',
      localSkillsTitle: '项目专属技能（.dsh/skills 与 .agents/skills）',
      noLocalSkills: '当前项目目录下尚未发现项目专属技能。',
      projectOverridesTitle: '本项目技能偏好微调',
      projectOverridesHint: '按任务调整当前项目。选择「无指定」时，不继承全局配置，也不禁止按需使用插件或技能。',
      overrideInherit: '继承全局配置',
      overrideCustom: '自定义',
      overrideNone: '无指定',
      saveOverrides: '保存项目偏好',
      overridesSaved: '本项目技能偏好已保存。',
      promptPreviewTitle: '系统提示词注入预览',
      promptModeRequirement: '需求开发会话',
      promptModeTemporary: '临时对话',
      promptModeAudit: '文档代码核对',
      loadPromptPreview: '查看实际注入内容',
      sessionsTitle: '项目会话记录',
      runtimeStatusTitle: '运行态诊断',
      runtimeIdle: '空闲 — 当前可安全编辑工程关联',
      runtimeBusy: '检测到活跃任务 — 编辑工程关联前请先停止运行中的 Agent / 后台任务 / 终端',
      runningAgentsLabel: '运行中 Agent',
      activeJobsLabel: '后台任务',
      activeTerminalsLabel: '活跃终端',
      sessionFilterAll: '全部会话',
      sessionFilterReq: '需求会话',
      sessionFilterTemp: '临时会话',
      sessionFilterAudit: '文档代码核对',
      searchSessions: '按会话标题或需求编号搜索',
      noSessionsFound: '当前筛选条件下暂无会话记录。',
      jumpPath: '跳转到主机路径（可选）',
      goToPath: '转到',
      jumpPathHint: '目录未出现在列表时，可直接输入 DSH 主机上的绝对路径。',
      requiredRepoFields: '请填写工程名称，并选择仓库路径和 Worktree 根目录。',
      chooseDirectory: '选择目录',
      hostPaths: '这里浏览的是运行 DSH 的主机目录，不是浏览器本机目录。',
      home: '主目录',
      parentDirectory: '上级目录',
      chooseCurrent: '选择当前目录',
      newDirectory: '新建目录',
      directoryName: '目录名称',
      createDirectory: '创建',
      noDirectories: '没有子目录。',
      truncated: '目录较多，列表已截断。',
      saveAll: '保存未成功行',
      saved: '已保存',
      pending: '未保存',
      name: '工程名称',
      repositoryPath: 'Git 仓库路径',
      repositoryPathHint: '推荐裸仓库（bare）或普通 clone 根目录的绝对路径。',
      worktreeRoot: 'Worktree 根目录',
      worktreeRootHint: '存放各分支 worktree 的绝对目录，每个分支一个子目录。',
      remote: '远端名称',
      remoteHint: '可选，默认 origin。',
      noRemote: '无远端',
      projectName: '项目名称',
      projectNameHint: '同时作为 DSH 工作区标题。',
      projectNameReadOnly: '编辑模式仅修改工程分支关联，不修改项目名称。',
      selections: '工程与分支选择',
      repository: '工程',
      branch: '分支',
      selectRepository: '选择工程',
      branchPlaceholder: '选择分支',
      searchBranches: '搜索分支名',
      noMatches: '没有匹配的分支，已选分支保持不变。',
      noBranches: '没有找到分支。',
      branchLoading: '加载分支中…',
      remoteOnly: '仅远端',
      refreshBranches: '获取远端分支',
      duplicateSelection: '不能重复选择同一工程的同一分支。',
      noSelections: '请至少选择一个工程和分支。',
      addSelection: '添加工程分支',
      createProject: '创建项目',
      saveProject: '保存工程关联',
      editSafety: '解除关联不会删除底层仓库、共享 worktree 或未提交代码，项目会话与记忆保持不变。',
      editStopAgents: '保存前请确保本项目中没有运行中的 Agent、后台任务或活跃终端。',
      editFailureHelp: '如有运行中任务请先停止；若在其他窗口发生变更，请取消后重新打开编辑。',
      mountPreviewLabel: '挂载路径预览',
      mountPreviewLoading: '正在规划挂载路径…',
      formError: '操作未完成。',
    }

    const css = `
.pw-page { box-sizing: border-box; height: 100%; overflow: auto; padding: calc(var(--dsh-frame-top-clearance, 0px) + 18px) clamp(14px, 2.5vw, 28px) 36px; color: var(--dsw-alias-label-primary); container: pw-page / inline-size; }
.pw-shell { max-width: 1440px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
.pw-topbar { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding-bottom: 12px; border-bottom: 1px solid var(--dsw-alias-border-l2); }
.pw-topbar-left { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.pw-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.pw-title { margin: 0; font-size: 20px; line-height: 1.3; font-weight: 650; outline: none; }
.pw-subtitle { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; max-width: 820px; }
.pw-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.pw-tabs { display: inline-flex; align-items: center; gap: 4px; padding: 3px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); }
.pw-tab { box-sizing: border-box; border: 1px solid transparent; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; font-weight: 560; padding: 6px 12px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.pw-tab:hover:enabled { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.pw-tab[aria-selected='true'] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); font-weight: 640; }
.pw-subtabs { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; border-bottom: 1px solid var(--dsw-alias-border-l2); padding-bottom: 8px; }
.pw-subtab { border: 1px solid transparent; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; padding: 5px 10px; cursor: pointer; }
.pw-subtab:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.pw-subtab[aria-selected='true'] { background: var(--dsw-alias-interactive-bg-hover); border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); font-weight: 630; }
.pw-section { border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; padding: 16px; background: var(--dsw-alias-bg-layer-1); display: flex; flex-direction: column; gap: 12px; }
.pw-section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.pw-section-title { margin: 0; font-size: 14px; font-weight: 630; outline: none; }
.pw-btn { box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 1.4; padding: 6px 11px; cursor: pointer; white-space: nowrap; display: inline-flex; align-items: center; gap: 5px; }
.pw-btn:hover:enabled { background: var(--dsw-alias-interactive-bg-hover); }
.pw-btn:disabled { opacity: .48; cursor: default; }
.pw-btn-sm { padding: 4px 8px; font-size: 11px; border-radius: 6px; }
.pw-btn-primary { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); border-color: transparent; }
.pw-btn-primary:hover:enabled { opacity: .92; background: var(--dsw-alias-button-primary-fill); }
.pw-btn-danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); }
.pw-btn:focus-visible, .pw-input:focus-visible, .pw-select:focus-visible, .pw-textarea:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.pw-grid-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 14px; }
.pw-card { border: 1px solid var(--dsw-alias-border-l2); border-radius: 11px; padding: 14px; background: var(--dsw-alias-bg-layer-2); display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.pw-card-interactive { transition: border-color .15s ease; }
.pw-card-interactive:hover { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-border-l2)); }
.pw-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.pw-card-title { margin: 0; font-size: 14px; font-weight: 630; }
.pw-kpi-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
.pw-kpi { border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; padding: 10px 12px; background: var(--dsw-alias-bg-layer-2); display: flex; flex-direction: column; gap: 3px; }
.pw-kpi-label { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.pw-kpi-value { font-size: 18px; font-weight: 680; }
.pw-badge { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; padding: 1px 8px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); font-size: 11px; line-height: 1.6; white-space: nowrap; }
.pw-badge-ok { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 42%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.pw-badge-error { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.pw-badge-pending { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.pw-badge-warn { color: #b45309; border-color: color-mix(in srgb, #f59e0b 45%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, #f59e0b 10%, var(--dsw-alias-bg-layer-1)); }
.pw-alert { box-sizing: border-box; border: 1px solid var(--dsw-alias-state-error-primary); border-radius: 10px; padding: 10px 12px; color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); font-size: 12px; line-height: 1.5; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.pw-banner-warn { box-sizing: border-box; border: 1px solid color-mix(in srgb, #f59e0b 55%, var(--dsw-alias-border-l2)); border-radius: 10px; padding: 10px 14px; background: color-mix(in srgb, #f59e0b 10%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); font-size: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.pw-banner-ok { box-sizing: border-box; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 10px; padding: 8px 12px; background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-success-primary); font-size: 12px; }
.pw-empty { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }
.pw-note { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.55; }
.pw-code { font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); color: var(--dsw-alias-label-secondary); font-size: 11px; overflow-wrap: anywhere; }
.pw-chips { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.pw-chip { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); font-size: 11px; }
.pw-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.pw-label { color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 550; }
.pw-hint { color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); font-size: 10px; line-height: 1.4; }
.pw-input, .pw-select, .pw-textarea { box-sizing: border-box; width: 100%; border: 1px solid var(--dsw-alias-border-l2); border-radius: 7px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 1.45; padding: 6px 9px; min-width: 0; }
.pw-textarea { font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); min-height: 220px; resize: vertical; }
.pw-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; }
.pw-split { display: grid; grid-template-columns: minmax(250px, 310px) minmax(0, 1fr); gap: 16px; align-items: start; }
.pw-split-repos { display: grid; grid-template-columns: minmax(290px, 370px) minmax(0, 1fr); gap: 16px; align-items: start; }
.pw-list { display: flex; flex-direction: column; gap: 8px; }
.pw-req-item { width: 100%; text-align: start; padding: 9px 11px; border-radius: 9px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); cursor: pointer; display: flex; flex-direction: column; gap: 4px; font: inherit; }
.pw-req-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.pw-req-item[aria-current='page'] { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, var(--dsw-alias-bg-layer-1)); }
.pw-table-wrap { overflow-x: auto; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; }
.pw-table { width: 100%; border-collapse: collapse; font-size: 12px; text-align: start; }
.pw-table th { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-weight: 600; font-size: 11px; padding: 8px 10px; border-bottom: 1px solid var(--dsw-alias-border-l2); white-space: nowrap; }
.pw-table td { padding: 9px 10px; border-bottom: 1px solid var(--dsw-alias-border-l2); vertical-align: middle; }
.pw-table tr:last-child td { border-bottom: 0; }
.pw-budget { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.pw-budget-bar { width: 72px; height: 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); overflow: hidden; }
.pw-budget-fill { height: 100%; background: var(--dsw-alias-brand-primary); }
.pw-budget-fill-over { background: var(--dsw-alias-state-error-primary); }
.pw-drawer-backdrop { position: fixed; inset: 0; z-index: 40; background: color-mix(in srgb, var(--dsw-alias-label-primary) 26%, transparent); display: flex; justify-content: flex-end; }
.pw-drawer { width: min(640px, 94vw); height: 100%; background: var(--dsw-alias-bg-layer-1); border-inline-start: 1px solid var(--dsw-alias-border-l2); padding: 20px; box-sizing: border-box; overflow: auto; display: flex; flex-direction: column; gap: 14px; }
.pw-dialog { border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); width: min(640px, calc(100vw - 48px)); max-height: 80vh; padding: 20px; }
.pw-dialog::backdrop { background: color-mix(in srgb, var(--dsw-alias-label-primary) 30%, transparent); }
.pw-directory-list { display: flex; flex-direction: column; gap: 4px; max-height: 35vh; overflow: auto; margin: 12px 0; }
.pw-directory-list .pw-btn, .pw-path-button { text-align: start; white-space: normal; overflow-wrap: anywhere; justify-content: flex-start; }
.pw-selection-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; align-items: end; gap: 8px; }
.pw-branch-picker { position: relative; }
.pw-branch-trigger { display: flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%; white-space: normal; text-align: start; overflow-wrap: anywhere; }
.pw-branch-popup { position: absolute; inset: calc(100% + 4px) 0 auto; z-index: 5; padding: 8px; gap: 6px; box-shadow: 0 6px 20px color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent); }
.pw-branch-options { display: flex; flex-direction: column; gap: 2px; max-height: min(260px, 34vh); overflow: auto; }
.pw-branch-option { white-space: normal; text-align: start; overflow-wrap: anywhere; justify-content: flex-start; }
.pw-branch-option[aria-pressed='true'] { background: var(--dsw-alias-interactive-bg-hover); font-weight: 650; }
.pw-route-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 1.2fr) minmax(0, 1fr); align-items: center; gap: 10px; padding: 10px 0; font-size: 12px; border-bottom: 1px solid var(--dsw-alias-border-l2); }
.pw-route-row > .pw-card { grid-column: 1 / -1; }
.pw-route-tabs { width: fit-content; flex-wrap: wrap; }
.pw-route-tabs [aria-pressed='true'] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-border-l2); }
.pw-route-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 10px; }
.pw-route-fields .pw-btn { white-space: normal; overflow-wrap: anywhere; }
.pw-markdown { min-width: 0; font-size: 13px; line-height: 1.65; }
.pw-markdown > :first-child { margin-top: 0; }
.pw-markdown > :last-child { margin-bottom: 0; }
.pw-markdown p, .pw-markdown blockquote { white-space: pre-wrap; }
.pw-markdown blockquote { margin-inline: 0; padding-inline-start: 12px; border-inline-start: 3px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); }
.pw-markdown pre, .pw-pre { padding: 10px 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); overflow: auto; font-size: 11px; line-height: 1.5; white-space: pre-wrap; margin: 0; font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); }
.pw-table-scroll { overflow: auto; }
.pw-markdown table { border-collapse: collapse; text-align: start; }
.pw-markdown th, .pw-markdown td { padding: 5px 10px; border: 1px solid var(--dsw-alias-border-l2); }
.pw-html-preview { display: block; box-sizing: border-box; width: 100%; height: clamp(320px, 62vh, 840px); border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: #fff; }
.pw-image-preview { display: block; max-width: 100%; max-height: 70vh; object-fit: contain; align-self: flex-start; }
.pw-error-text { color: var(--dsw-alias-state-error-primary); font-size: 11px; margin: 0; }
.pw-row-between { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
@container pw-page (max-width: 820px) {
  .pw-route-row { grid-template-columns: minmax(0, 1fr); }
  .pw-route-head { display: none; }
  .pw-split, .pw-split-repos { grid-template-columns: minmax(0, 1fr); }
  .pw-selection-row { grid-template-columns: minmax(0, 1fr); }
  .pw-grid-cards { grid-template-columns: minmax(0, 1fr); }
}
`

    async function callApi(action, payload = {}, signal) {
      const response = await fetch('api/project-worktrees', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
        signal,
      })
      let data
      try {
        data = await response.json()
      } catch {
        throw new Error(`HTTP ${response.status}`)
      }
      if (!response.ok || data?.ok !== true) {
        throw new Error(data?.error?.message || `HTTP ${response.status}`)
      }
      return data.value
    }

    function PanelIcon({ size }) {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: size,
        height: size,
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block' },
      },
      h('path', { d: 'M3 3v10M3 8h4M7 3v10M7 8h3', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('rect', { x: 10, y: 5.5, width: 4, height: 5, rx: 1, fill: 'currentColor', opacity: .85 }))
    }

    const message = error => error instanceof Error ? error.message : String(error)
    const searchText = value => String(value ?? '').trim().toLocaleLowerCase()
    const matchesSearch = (query, ...values) => !query || values.some(value => String(value ?? '').toLocaleLowerCase().includes(query))
    const branchKey = selection => JSON.stringify([selection.repoId, selection.branch])
    function formatUpdatedAt(value) {
      if (value == null || value === '') return null
      const date = new Date(value)
      return Number.isNaN(date.valueOf()) ? null : date.toLocaleString()
    }

    let rowSerial = 0
    const rowId = () => `pw-row-${++rowSerial}`
    const newRepoRow = () => ({ id: rowId(), name: '', path: '', worktreeRoot: '', remote: '', status: 'pending', error: '' })
    const newSelectionRow = () => ({ id: rowId(), repoId: '', branch: '', branches: [], loading: false, error: '' })

    let lastNavigation = { globalTab: 'projects', projectId: null, projectTab: 'requirements', requirementId: null, reqSubTab: 'doc:requirements' }

    function Badge({ status, t }) {
      const labels = {
        unsynced: 'statusUnsynced',
        synced: 'statusSynced',
        conflict: 'statusConflict',
        pending_confirmation: 'statusPending',
        unknown: 'statusUnknown',
      }
      const classes = {
        synced: 'pw-badge pw-badge-ok',
        conflict: 'pw-badge pw-badge-error',
        pending_confirmation: 'pw-badge pw-badge-pending',
      }
      return h('span', { className: classes[status] || 'pw-badge' }, t(labels[status] || 'statusUnknown'))
    }

    function Field({ id, label, hint, children }) {
      return h('div', { className: 'pw-field' },
        h('label', { className: 'pw-label', htmlFor: id }, label),
        children,
        hint ? h('span', { className: 'pw-hint' }, hint) : null)
    }

    function SearchInput({ label, value, onChange, className = '', inputRef }) {
      return h('input', {
        ref: inputRef, type: 'search', className: `pw-input ${className}`, 'aria-label': label,
        placeholder: label, value, onChange: event => onChange(event.currentTarget.value),
        onKeyDown: event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault() },
      })
    }

    function Disclosure({ expanded }) {
      return h('span', { 'aria-hidden': true }, expanded ? '▾' : '▸')
    }

    function AlertBox({ text, action }) {
      return text ? h('div', { className: 'pw-alert', role: 'alert' }, h('span', null, text), action || null) : null
    }

    function useApiRead(action, payload, revision, enabled = true) {
      const serialized = JSON.stringify(payload ?? {})
      const [state, setState] = useState({ key: '', loading: Boolean(enabled), value: null, error: '' })
      const reqKey = `${action}:${serialized}:${revision}`
      useEffect(() => {
        if (!enabled) return
        const controller = new AbortController()
        setState(prev => ({ ...prev, loading: true, error: '' }))
        void callApi(action, JSON.parse(serialized), controller.signal)
          .then(value => { if (!controller.signal.aborted) setState({ key: reqKey, loading: false, value, error: '' }) })
          .catch(err => { if (!controller.signal.aborted) setState({ key: reqKey, loading: false, value: null, error: message(err) }) })
        return () => controller.abort()
      }, [action, serialized, revision, enabled, reqKey])
      if (!enabled) return { loading: false, value: null, error: '' }
      if (state.key !== reqKey) return { loading: true, value: state.value, error: '' }
      return state
    }

    function DirectoryDialog({ t, initialPath, listDirectory, createDirectory, onChoose, onClose }) {
      const dialog = useRef(null)
      const [listing, setListing] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [creating, setCreating] = useState(false)
      const [directoryName, setDirectoryName] = useState('')
      const [showCreate, setShowCreate] = useState(false)
      const [jumpPath, setJumpPath] = useState('')
      const request = useRef(null)
      const live = useRef(true)

      const load = useCallback(async target => {
        setShowCreate(false)
        setDirectoryName('')
        request.current?.abort()
        const controller = new AbortController()
        request.current = controller
        setLoading(true)
        setError('')
        try {
          const value = await listDirectory(target || undefined, controller.signal)
          if (!controller.signal.aborted && live.current) setListing(value)
        } catch (caught) {
          if (!controller.signal.aborted && live.current) setError(message(caught))
        } finally {
          if (!controller.signal.aborted && live.current) setLoading(false)
        }
      }, [listDirectory])

      useEffect(() => {
        live.current = true
        const element = dialog.current
        element.showModal()
        element.focus()
        void load(initialPath)
        return () => { live.current = false; request.current?.abort(); element.close() }
      }, [])

      const create = async () => {
        if (loading || creating || !listing || !directoryName.trim()) return
        setCreating(true)
        setError('')
        try {
          const target = await createDirectory(listing.path, directoryName.trim())
          if (live.current) { setDirectoryName(''); setShowCreate(false); await load(target) }
        } catch (caught) {
          if (live.current) setError(message(caught))
        } finally {
          if (live.current) setCreating(false)
        }
      }

      const crumbs = listing?.crumbs ?? []
      const parent = crumbs.length > 1 ? crumbs[crumbs.length - 2].path : undefined
      return h('dialog', { ref: dialog, tabIndex: -1, className: 'pw-dialog', onCancel: event => { event.preventDefault(); onClose() } },
        h('h2', { className: 'pw-section-title' }, t('chooseDirectory')),
        h('p', { className: 'pw-note' }, t('hostPaths')),
        h('p', { className: 'pw-code' }, listing?.path || initialPath || ''),
        h('div', { className: 'pw-toolbar' },
          h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: creating, onClick: () => void load(listing?.home) }, t('home')),
          h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: !parent || loading || creating, onClick: () => void load(parent) }, t('parentDirectory')),
          h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: !listing || loading || creating, onClick: () => setShowCreate(v => !v) }, t('newDirectory')),
          h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: creating, onClick: () => void load(listing?.path || initialPath) }, t('refresh'))),
        showCreate ? h('div', { className: 'pw-toolbar', style: { marginTop: 8 } },
          h('input', { className: 'pw-input', style: { flex: 1 }, placeholder: t('directoryName'), autoFocus: true, value: directoryName, disabled: loading || creating, onChange: e => setDirectoryName(e.currentTarget.value), onKeyDown: e => { if (e.key === 'Enter') { e.preventDefault(); void create() } } }),
          h('button', { type: 'button', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: loading || creating || !directoryName.trim(), onClick: () => void create() }, creating ? t('saving') : t('createDirectory'))) : null,
        h(AlertBox, { text: error }),
        h('div', { className: 'pw-directory-list' },
          loading ? h('p', { className: 'pw-note' }, t('loading')) : null,
          !loading && listing ? listing.entries.map(entry => h('button', { key: entry.path, type: 'button', className: 'pw-btn pw-btn-sm', disabled: creating, onClick: () => void load(entry.path) }, entry.name)) : null,
          !loading && listing?.entries.length === 0 ? h('p', { className: 'pw-note' }, t('noDirectories')) : null),
        listing?.truncated ? h('p', { className: 'pw-note' }, t('truncated')) : null,
        h('details', { style: { marginBottom: 12 } },
          h('summary', { className: 'pw-label', style: { cursor: 'pointer' } }, t('jumpPath')),
          h('p', { className: 'pw-note' }, t('jumpPathHint')),
          h('div', { className: 'pw-toolbar', style: { marginTop: 6 } },
            h('input', { className: 'pw-input', style: { flex: 1 }, value: jumpPath, disabled: loading || creating, onChange: e => setJumpPath(e.currentTarget.value), onKeyDown: e => { if (e.key === 'Enter') { e.preventDefault(); if (jumpPath.trim()) void load(jumpPath.trim()) } } }),
            h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: loading || creating || !jumpPath.trim(), onClick: () => void load(jumpPath.trim()) }, t('goToPath')))),
        h('div', { className: 'pw-toolbar' },
          h('button', { type: 'button', className: 'pw-btn pw-btn-primary', disabled: !listing || loading || creating || Boolean(error), onClick: () => onChoose(listing.path) }, t('chooseCurrent')),
          h('button', { type: 'button', className: 'pw-btn', onClick: onClose }, t('cancel'))))
    }

    function BranchPicker({ t, row, disabled, onSelect }) {
      return h(SearchPicker, {
        t, id: `${row.id}-branch`, label: t('branch'), disabled, onSelect,
        placeholder: t(row.loading ? 'branchLoading' : 'branchPlaceholder'), searchLabel: t('searchBranches'),
        empty: t(row.loading ? 'branchLoading' : 'noBranches'), selected: [row.branch], options: row.branches,
        optionLabel: branch => branch.remote && !branch.local ? `${branch.name} (${t('remoteOnly')})` : branch.name,
      })
    }

    function SearchPicker({ t, id, label, disabled, onSelect, placeholder, searchLabel, empty, selected, options, optionLabel, multiple }) {
      const [open, setOpen] = useState(false)
      const [query, setQuery] = useState('')
      const root = useRef(null)
      const search = useRef(null)
      const popupId = useId()
      const active = open && !disabled
      const needle = searchText(query)
      const matches = options.filter(item => matchesSearch(needle, item.name))

      useEffect(() => {
        if (!active) return
        search.current?.focus()
        const dismiss = event => { if (!root.current?.contains(event.target)) setOpen(false) }
        document.addEventListener('pointerdown', dismiss)
        return () => document.removeEventListener('pointerdown', dismiss)
      }, [active])
      useEffect(() => { if (disabled) setOpen(false) }, [disabled])

      return h(Field, { id, label },
        h('div', { ref: root, className: 'pw-branch-picker', onKeyDown: e => { if (e.key === 'Escape') setOpen(false) } },
          h('button', {
            id, type: 'button', className: 'pw-btn pw-branch-trigger', disabled,
            'aria-expanded': active, 'aria-controls': popupId,
            onClick: () => { if (!active) setQuery(''); setOpen(!active) },
          },
          h('span', null, selected.join(', ') || placeholder || searchLabel),
          h(Disclosure, { expanded: active })),
          active ? h('div', { id: popupId, className: 'pw-card pw-branch-popup' },
            h(SearchInput, { label: searchLabel, value: query, inputRef: search, onChange: setQuery }),
            !matches.length ? h('p', { className: 'pw-empty' }, !empty ? t('noInstalledMatch') : needle ? t('noMatches') : empty) : null,
            h('div', { className: 'pw-branch-options' }, matches.map(item =>
              h('button', {
                type: 'button', key: item.name, className: 'pw-btn pw-btn-sm pw-branch-option',
                'aria-pressed': selected.includes(item.name), disabled: multiple && selected.length >= 20 && !selected.includes(item.name),
                onClick: () => { onSelect(item.name); if (!multiple) setOpen(false) },
              }, multiple && selected.includes(item.name) ? '✓ ' : '', optionLabel ? optionLabel(item) : item.name)))) : null))
    }

    function ProjectDrawer({ t, repos, initialProject, onClose, onSaved, onBusy, externalBusy }) {
      const [name, setName] = useState(initialProject?.name ?? '')
      const [selections, setSelections] = useState(() => initialProject
        ? initialProject.selections.map(sel => ({ ...newSelectionRow(), repoId: sel.repoId, branch: sel.branch }))
        : [newSelectionRow()])
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const requests = useRef(new Map())
      const alive = useRef(true)
      const [mountPlan, setMountPlan] = useState(null)

      useEffect(() => { alive.current = true; return () => { alive.current = false; requests.current.clear() } }, [])
      const update = (id, patch) => setSelections(prev => prev.map(row => row.id === id ? { ...row, ...patch } : row))
      const loadBranches = async (id, repoId, refresh = false) => {
        if (!repoId) return
        const token = {}
        requests.current.set(id, token)
        update(id, { loading: true, error: '' })
        try {
          const branches = await callApi('branches', { repoId, refresh })
          if (alive.current && requests.current.get(id) === token) update(id, { branches })
        } catch (caught) {
          if (alive.current && requests.current.get(id) === token) update(id, { error: message(caught) })
        } finally {
          if (alive.current && requests.current.get(id) === token) update(id, { loading: false })
        }
      }
      useEffect(() => {
        if (!initialProject) return
        for (const row of selections) void loadBranches(row.id, row.repoId)
      }, [])

      // Key only the input fields: branch-list loading updates must not restart planning.
      const planKey = JSON.stringify(selections.map(({ repoId, branch }) => ({ repoId, branch })))
      useEffect(() => {
        let current = true
        const rows = JSON.parse(planKey)
        const chosen = rows.filter(row => row.repoId || row.branch)
        if (!chosen.length || chosen.some(row => !row.repoId || !row.branch)) {
          setMountPlan(null)
          return () => { current = false }
        }
        setMountPlan(null)
        callApi('planProjectMounts', { projectId: initialProject?.id ?? null, selections: chosen })
          .then(value => { if (current) setMountPlan({ key: planKey, value }) })
          .catch(caught => { if (current) setMountPlan({ key: planKey, error: message(caught) }) })
        return () => { current = false }
      }, [planKey, initialProject?.id])
      const currentPlan = mountPlan?.key === planKey ? mountPlan : null
      const planningReady = selections.some(row => row.repoId || row.branch) && selections.every(row => (!row.repoId && !row.branch) || (row.repoId && row.branch))
      const mountPreviews = new Map((currentPlan?.value ?? []).map(item => [JSON.stringify([item.repoId, item.branch]), `repos/${item.mountName}`]))

      const submit = async event => {
        event.preventDefault()
        if (busy || externalBusy) return
        setError('')
        const chosen = selections.filter(row => row.repoId || row.branch)
        if (!chosen.length || chosen.some(row => !row.repoId || !row.branch)) { setError(t('noSelections')); return }
        const keys = chosen.map(row => JSON.stringify([row.repoId, row.branch]))
        if (new Set(keys).size !== keys.length) { setError(t('duplicateSelection')); return }
        if (!onBusy(true)) return
        setBusy(true)
        try {
          const payload = chosen.map(({ repoId, branch }) => ({ repoId, branch }))
          if (initialProject) {
            await callApi('updateProject', { projectId: initialProject.id, selections: payload, expectedUpdatedAt: initialProject.updatedAt })
          } else {
            await callApi('createProject', { name, selections: payload })
          }
          await onSaved()
        } catch (caught) {
          if (alive.current) setError(message(caught))
        } finally {
          if (alive.current) setBusy(false)
          onBusy(false)
        }
      }

      return h('div', { className: 'pw-drawer-backdrop', onClick: e => { if (e.target === e.currentTarget && !busy) onClose() } },
        h('form', { className: 'pw-drawer', onSubmit: submit, autoComplete: 'off' },
          h('div', { className: 'pw-section-head' },
            h('h2', { className: 'pw-section-title' }, t(initialProject ? 'editProject' : 'newProject')),
            h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: busy, onClick: onClose }, t('close'))),
          initialProject ? h('div', { className: 'pw-card' },
            h('p', { className: 'pw-note' }, t('editSafety')),
            h('p', { className: 'pw-note' }, t('editStopAgents'))) : null,
          h(Field, { id: 'pw-drawer-name', label: t('projectName'), hint: t(initialProject ? 'projectNameReadOnly' : 'projectNameHint') },
            h('input', { id: 'pw-drawer-name', className: 'pw-input', value: name, readOnly: Boolean(initialProject), disabled: busy || externalBusy, onChange: e => setName(e.currentTarget.value) })),
          h('div', { className: 'pw-row-between' },
            h('span', { className: 'pw-label' }, t('selections')),
            h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: busy || externalBusy || !repos.length, onClick: () => setSelections(prev => [...prev, newSelectionRow()]) }, `+ ${t('addSelection')}`)),
          h('div', { className: 'pw-list' }, selections.map(row => {
            const duplicate = row.repoId && row.branch && selections.some(other => other.id !== row.id && other.repoId === row.repoId && other.branch === row.branch)
            return h('div', { key: row.id, className: 'pw-card' },
              h('div', { className: 'pw-selection-row' },
                h(Field, { id: `${row.id}-repo`, label: t('repository') },
                  h('select', {
                    id: `${row.id}-repo`, className: 'pw-select', value: row.repoId, disabled: busy || externalBusy,
                    onChange: e => {
                      const repoId = e.currentTarget.value
                      requests.current.delete(row.id)
                      update(row.id, { repoId, branch: '', branches: [], error: '', loading: false })
                      if (repoId) void loadBranches(row.id, repoId)
                    },
                  },
                  h('option', { value: '' }, t('selectRepository')),
                  ...repos.map(repo => h('option', { key: repo.id, value: repo.id }, repo.name)))),
                h(BranchPicker, { key: row.repoId, t, row, disabled: busy || externalBusy || !row.repoId, onSelect: branch => update(row.id, { branch }) }),
                h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: busy || externalBusy || selections.length <= 1, onClick: () => { requests.current.delete(row.id); setSelections(prev => prev.filter(item => item.id !== row.id)) } }, t('remove'))),
              h('div', { className: 'pw-row-between' },
                mountPreviews.has(JSON.stringify([row.repoId, row.branch])) ? h('span', { className: 'pw-code' }, `${t('mountPreviewLabel')}: ${mountPreviews.get(JSON.stringify([row.repoId, row.branch]))}`) : h('span', null),
                row.repoId ? h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: busy || externalBusy || row.loading, onClick: () => void loadBranches(row.id, row.repoId, true) }, row.loading ? t('branchLoading') : t('refreshBranches')) : null),
              duplicate ? h('p', { className: 'pw-error-text' }, t('duplicateSelection')) : null,
              row.error ? h('p', { className: 'pw-error-text' }, row.error) : null)
          })),
          currentPlan?.error ? h(AlertBox, { text: currentPlan.error }) : null,
          !currentPlan && planningReady ? h('p', { className: 'pw-note' }, t('mountPreviewLoading')) : null,
          h(AlertBox, { text: error }),
          error && initialProject ? h('p', { className: 'pw-note' }, t('editFailureHelp')) : null,
          h('div', { className: 'pw-toolbar', style: { marginTop: 'auto', paddingTop: 12 } },
            h('button', { type: 'submit', className: 'pw-btn pw-btn-primary', disabled: busy || externalBusy || (planningReady && !currentPlan?.value) }, busy ? t('saving') : t(initialProject ? 'saveProject' : 'createProject')),
            h('button', { type: 'button', className: 'pw-btn', disabled: busy, onClick: onClose }, t('cancel')))))
    }

    function MarkdownBlocks({ blocks }) {
      const str = v => typeof v === 'string' ? v : ''
      return h('article', { className: 'pw-markdown' }, blocks.map((block, index) => {
        const text = str(block?.text)
        switch (block?.type) {
          case 'heading': return h(`h${Math.min(6, Math.max(3, (Number(block.level) || 1) + 2))}`, { key: index }, text)
          case 'paragraph': return h('p', { key: index }, text)
          case 'blockquote': return h('blockquote', { key: index }, text)
          case 'code': return h('pre', { key: index, tabIndex: 0 }, h('code', null, text))
          case 'rule': return h('hr', { key: index })
          case 'list': return h(block.ordered ? 'ol' : 'ul', { key: index }, (Array.isArray(block.items) ? block.items : []).map((item, i) => h('li', { key: i }, str(item))))
          case 'table': {
            const headers = Array.isArray(block.headers) ? block.headers : []
            const rows = Array.isArray(block.rows) ? block.rows : []
            return h('div', { key: index, className: 'pw-table-scroll' },
              h('table', null,
                h('thead', null, h('tr', null, headers.map((cell, i) => h('th', { key: i }, str(cell))))),
                h('tbody', null, rows.filter(Array.isArray).map((row, i) => h('tr', { key: i }, row.map((cell, j) => h('td', { key: j }, str(cell))))))))
          }
          default: return null
        }
      }))
    }

    const previewCsp = "default-src 'none'; script-src 'none'; connect-src 'none'; frame-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; object-src 'none'"
    const previewHead = '<!doctype html><html><head>'

    function SafeDocument({ t, document }) {
      let body
      if (document.missing) body = h('p', { className: 'pw-empty' }, t('missingDocument'))
      else if (document.format === 'html' && document.content) {
        body = document.content.startsWith(previewHead) ? h('iframe', {
          className: 'pw-html-preview', title: document.title ?? document.name,
          sandbox: '', referrerPolicy: 'no-referrer',
          srcDoc: `${previewHead}<meta http-equiv="Content-Security-Policy" content="${previewCsp}">${document.content.slice(previewHead.length)}`,
        }) : h(AlertBox, { text: t('formError') })
      } else if (document.format === 'image' && /^data:image\/(?:png|jpeg|gif|webp|avif|svg\+xml);base64,[a-z\d+/=]+$/i.test(document.dataUrl)) {
        body = h('img', { className: 'pw-image-preview', src: document.dataUrl, alt: document.name })
      } else if (document.blocks?.length) body = h(MarkdownBlocks, { blocks: document.blocks })
      else if (document.content?.trim()) body = h('pre', { className: 'pw-pre' }, document.content)
      else body = h('p', { className: 'pw-empty' }, t('emptyDocument'))
      return h(React.Fragment, null,
        document.path ? h('p', { className: 'pw-code', style: { margin: 0 } }, document.path) : null,
        document.truncated ? h('p', { className: 'pw-note' }, t('truncatedDocument')) : null,
        body)
    }

    function RepoForm({ t, rows, setRows, onCancel, onSaved, listDirectory, createDirectory, onBusy, externalBusy }) {
      const [busy, setBusy] = useState(false)
      const [picker, setPicker] = useState(null)
      const update = (id, patch) => setRows(prev => prev.map(row => row.id === id ? { ...row, ...patch } : row))
      const submit = async event => {
        event.preventDefault()
        if (busy || !onBusy(true)) return
        setBusy(true)
        try {
          for (const row of rows) {
            if (row.status === 'saved') continue
            update(row.id, { status: 'saving', error: '' })
            try {
              if (!row.name.trim() || !row.path || !row.worktreeRoot) throw new Error(t('requiredRepoFields'))
              await callApi('addRepo', { name: row.name, path: row.path, worktreeRoot: row.worktreeRoot, remote: row.remote })
              update(row.id, { status: 'saved', error: '' })
            } catch (caught) {
              update(row.id, { status: 'failed', error: message(caught) })
            }
          }
          await onSaved()
        } finally {
          setBusy(false)
          onBusy(false)
        }
      }
      return h('form', { className: 'pw-section', onSubmit: submit, autoComplete: 'off' },
        h('div', { className: 'pw-section-head' },
          h('h3', { className: 'pw-section-title' }, t('addRepository')),
          h('span', { className: 'pw-note' }, t('hostPaths'))),
        ...rows.map(row => {
          const disabled = busy || externalBusy || row.status === 'saved'
          return h('div', { className: 'pw-card', key: row.id },
            h('div', { className: 'pw-grid-2' },
              h(Field, { id: `${row.id}-name`, label: t('name') },
                h('input', { id: `${row.id}-name`, className: 'pw-input', value: row.name, disabled, onChange: e => update(row.id, { name: e.currentTarget.value }) })),
              h(Field, { id: `${row.id}-remote`, label: t('remote'), hint: t('remoteHint') },
                h('input', { id: `${row.id}-remote`, className: 'pw-input', value: row.remote, disabled, placeholder: 'origin', onChange: e => update(row.id, { remote: e.currentTarget.value }) })),
              h(Field, { id: `${row.id}-path`, label: t('repositoryPath'), hint: t('repositoryPathHint') },
                h('button', { id: `${row.id}-path`, type: 'button', className: 'pw-btn pw-path-button', disabled, onClick: () => setPicker({ id: row.id, field: 'path', initialPath: row.path }) }, row.path || t('chooseDirectory'))),
              h(Field, { id: `${row.id}-wt`, label: t('worktreeRoot'), hint: t('worktreeRootHint') },
                h('button', { id: `${row.id}-wt`, type: 'button', className: 'pw-btn pw-path-button', disabled, onClick: () => setPicker({ id: row.id, field: 'worktreeRoot', initialPath: row.worktreeRoot }) }, row.worktreeRoot || t('chooseDirectory')))),
            h('div', { className: 'pw-row-between' },
              h('span', { className: row.status === 'failed' ? 'pw-error-text' : 'pw-note' }, t(row.status === 'saved' ? 'saved' : row.status === 'saving' ? 'saving' : row.status === 'failed' ? 'syncFailed' : 'pending')),
              h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: busy || externalBusy, onClick: () => setRows(prev => prev.filter(item => item.id !== row.id)) }, t('remove'))),
            row.error ? h('p', { className: 'pw-error-text' }, row.error) : null)
        }),
        h('div', { className: 'pw-toolbar' },
          h('button', { className: 'pw-btn pw-btn-primary', type: 'submit', disabled: busy || externalBusy || !rows.some(r => r.status !== 'saved') }, busy ? t('saving') : t('saveAll')),
          h('button', { className: 'pw-btn', type: 'button', disabled: busy || externalBusy, onClick: () => setRows(prev => [...prev, newRepoRow()]) }, `+ ${t('addRepository')}`),
          h('button', { className: 'pw-btn', type: 'button', disabled: busy, onClick: onCancel }, t('close'))),
        picker ? h(DirectoryDialog, { t, ...picker, listDirectory, createDirectory, onClose: () => setPicker(null), onChoose: value => { update(picker.id, { [picker.field]: value }); setPicker(null) } }) : null)
    }

    const occupancyCache = new Map()

    function RepositoriesView({ t, repos, projects, blocked, onRemoveRepo, onRefreshAll, listDirectory, createDirectory, onFormBusy, externalBusy }) {
      const [showForm, setShowForm] = useState(false)
      const [repoRows, setRepoRows] = useState([])
      const [selectedRepoId, setSelectedRepoId] = useState(() => repos[0]?.id ?? null)
      const [occRev, setOccRev] = useState(0)
      const [pruningKey, setPruningKey] = useState('')
      const [actionError, setActionError] = useState('')
      const current = repos.find(repo => repo.id === selectedRepoId) ?? repos[0]
      const repoId = current?.id
      const occupancy = useApiRead('repoWorktrees', { repoId, summary: true }, occRev, Boolean(repoId))
      const fresh = occupancy.loading ? null : occupancy.value?.find(item => item.repoId === repoId)
      const [scan, setScan] = useState(null)
      const progress = scan?.source === fresh ? scan : null

      useEffect(() => {
        for (const id of occupancyCache.keys()) {
          if (!repos.some(repo => repo.id === id)) occupancyCache.delete(id)
        }
      }, [repos])

      useEffect(() => {
        if (!fresh || fresh.error) return
        const controller = new AbortController()
        const { signal } = controller
        let group = fresh
        const load = async () => {
          for (let start = 0; start < fresh.worktrees.length; start += 4) {
            const batch = fresh.worktrees.slice(start, start + 4)
            let rows = []
            try {
              const result = await callApi('repoWorktrees', { repoId, branches: batch.map(row => row.branch) }, signal)
              rows = result.find(item => item.repoId === repoId)?.worktrees ?? []
            } catch (err) {
              if (signal.aborted) return
              setActionError(message(err))
            }
            if (signal.aborted) return
            const worktrees = group.worktrees.map(row => {
              if (!batch.includes(row)) return row
              const checked = rows.find(item => item.branch === row.branch && item.path === row.path)
              return checked?.dirty != null ? checked : { ...row, unavailable: true }
            })
            group = { ...group, worktrees }
            setScan({ source: fresh, group })
          }
          occupancyCache.set(repoId, { group, time: Date.now() })
        }
        void load()
        return () => controller.abort()
      }, [fresh, repoId])

      useEffect(() => {
        if (!selectedRepoId && repos.length) setSelectedRepoId(repos[0].id)
        else if (selectedRepoId && !repos.some(r => r.id === selectedRepoId)) setSelectedRepoId(repos[0]?.id ?? null)
      }, [repos, selectedRepoId])

      const cached = occupancyCache.get(repoId)
      const activeGroup = progress?.group ?? fresh ?? (cached?.group.path === current?.path ? cached?.group : null)

      const prune = async item => {
        const key = `${item.repoId}:${item.branch}`
        if (!window.confirm(t('pruneConfirm', { repo: item.repoName, branch: item.branch }))) return
        setActionError('')
        setPruningKey(key)
        try {
          await callApi('pruneWorktree', { repoId: item.repoId, branch: item.branch })
          occupancyCache.delete(item.repoId)
          setOccRev(v => v + 1)
          await onRefreshAll()
        } catch (err) {
          setActionError(message(err))
        } finally {
          setPruningKey('')
        }
      }

      const blockReasonText = reason => ({
        referenced_by_projects: t('pruneBlockedReferenced'),
        dirty_worktree: t('pruneBlockedDirty'),
        outside_worktree_root: t('pruneBlockedOutside'),
        operation_in_progress: t('pruneBlockedOperation'),
      }[reason] || '')

      return h('div', { className: 'pw-list' },
        h('div', { className: 'pw-section-head' },
          h('div', null,
            h('h2', { className: 'pw-section-title' }, t('repositoryManagement')),
            h('p', { className: 'pw-note' }, t('repoProtection'))),
          h('div', { className: 'pw-toolbar' },
            h('button', { type: 'button', className: 'pw-btn', disabled: blocked || occupancy.loading, onClick: () => setOccRev(v => v + 1) }, t('refreshOccupancy')),
            h('button', { type: 'button', className: 'pw-btn pw-btn-primary', disabled: blocked, onClick: () => { setRepoRows(prev => prev.length ? prev : [newRepoRow()]); setShowForm(true) } }, `+ ${t('addRepository')}`))),
        h(AlertBox, { text: actionError || occupancy.error }),
        showForm ? h(RepoForm, { t, rows: repoRows, setRows: setRepoRows, onCancel: () => setShowForm(false), onSaved: async () => { await onRefreshAll(); setOccRev(v => v + 1) }, listDirectory, createDirectory, onBusy: onFormBusy, externalBusy }) : null,
        repos.length === 0
          ? h('section', { className: 'pw-section' }, h('p', { className: 'pw-empty' }, t('noRepositories')))
          : h('div', { className: 'pw-split-repos' },
            h('section', { className: 'pw-section' },
              h('h3', { className: 'pw-section-title' }, `${t('repositories')} (${repos.length})`),
              h('div', { className: 'pw-list' }, repos.map(repo => {
                const referring = projects.filter(p => p.selections.some(s => s.repoId === repo.id)).map(p => p.name)
                const group = repo.id === repoId ? activeGroup : occupancyCache.get(repo.id)?.group
                const wtCount = group?.worktrees?.length ?? 0
                const orphanCount = group?.worktrees?.filter(w => w.orphan).length ?? 0
                const selected = repo.id === repoId
                return h('div', {
                  key: repo.id,
                  className: 'pw-card pw-card-interactive',
                  style: selected ? { borderColor: 'var(--dsw-alias-brand-primary)' } : undefined,
                  onClick: () => setSelectedRepoId(repo.id),
                },
                h('div', { className: 'pw-card-head' },
                  h('strong', { className: 'pw-card-title' }, repo.name),
                  h('div', { className: 'pw-toolbar' },
                    h('span', { className: 'pw-badge' }, repo.remote || t('noRemote')),
                    h('button', {
                      type: 'button', className: 'pw-btn pw-btn-sm',
                      disabled: blocked || referring.length > 0,
                      title: referring.length ? t('repoUsage', { projects: referring.join(t('projectNameSeparator')) }) : undefined,
                      onClick: e => { e.stopPropagation(); onRemoveRepo(repo) },
                    }, t('deleteRepo')))),
                h('p', { className: 'pw-code', style: { margin: 0 } }, repo.path),
                h('p', { className: 'pw-note' }, `${t('worktreeRoot')}: ${repo.worktreeRoot}`),
                h('div', { className: 'pw-chips' },
                  h('span', { className: 'pw-badge' }, `Worktrees: ${group && !group.error ? wtCount : '—'}`),
                  orphanCount > 0 ? h('span', { className: 'pw-badge pw-badge-warn' }, `${t('worktreeOrphan')}: ${orphanCount}`) : null,
                  referring.length > 0 ? h('span', { className: 'pw-note' }, t('repoUsage', { projects: referring.join(t('projectNameSeparator')) })) : null))
              }))),
            h('section', { className: 'pw-section' },
              h('div', { className: 'pw-section-head' },
                h('div', null,
                  h('h3', { className: 'pw-section-title' }, `${t('branchOccupancy')} · ${current.name}`),
                  !fresh && activeGroup ? h('p', { className: 'pw-note' }, `${t('occupancyUpdated')}: ${new Date(cached.time).toLocaleString()}`) : null,
                  h('p', { className: 'pw-note' }, t('branchOccupancyHint'))),
                occupancy.loading ? h('span', { className: 'pw-note' }, t('loading')) : null),
              activeGroup?.error ? h(AlertBox, { text: activeGroup.error }) : null,
              !activeGroup || activeGroup.error ? null : !activeGroup.worktrees.length
                ? h('p', { className: 'pw-empty' }, t('noWorktreesFound'))
                : h('div', { className: 'pw-table-wrap' },
                  h('table', { className: 'pw-table' },
                    h('thead', null, h('tr', null,
                      h('th', null, t('colBranch')),
                      h('th', null, t('colWorktreeState')),
                      h('th', null, t('colSyncState')),
                      h('th', null, t('colReferencedBy')),
                      h('th', null, t('colActions')))),
                    h('tbody', null, activeGroup.worktrees.map(wt => {
                      const pKey = `${wt.repoId}:${wt.branch}`
                      return h('tr', { key: pKey },
                        h('td', null,
                          h('div', { style: { fontWeight: 620 } }, wt.branch),
                          h('div', { className: 'pw-code' }, wt.path)),
                          h('td', null, wt.dirty == null
                            ? (wt.unavailable || !fresh ? '—' : t('loading'))
                            : h('span', { className: wt.dirty ? 'pw-badge pw-badge-warn' : 'pw-badge pw-badge-ok' }, t(wt.dirty ? 'worktreeDirty' : 'worktreeClean'))),
                        h('td', null, h(Badge, { t, status: wt.status })),
                        h('td', null, wt.referringProjects.length
                          ? h('div', { className: 'pw-chips' }, wt.referringProjects.map(p => h('span', { key: p.id, className: 'pw-chip' }, p.name)))
                          : h('span', { className: 'pw-badge pw-badge-warn' }, t('worktreeOrphan'))),
                        h('td', null,
                          h('button', {
                            type: 'button', className: 'pw-btn pw-btn-sm pw-btn-danger',
                            disabled: blocked || !fresh || !wt.canPrune || pruningKey === pKey,
                            title: wt.canPrune ? undefined : blockReasonText(wt.pruneBlockedReason),
                            onClick: () => void prune(wt),
                          }, pruningKey === pKey ? t('pruning') : t('pruneWorktree'))))
                    })))))))
    }

    function routeDraft(slot, global = false) {
      const preferredPlugin = (global ? slot.globalPreferredPlugin : slot.preferredPlugin) ?? ''
      return {
        enabled: slot.enabled, mode: global ? 'inherit' : slot.overrideMode ?? 'inherit', pluginMode: Boolean(preferredPlugin), preferredPlugin,
        preferredSkills: (global ? slot.globalPreferredSkills : slot.preferredSkills) ?? [],
        customNote: (global ? slot.globalCustomNote : slot.customNote) ?? '',
      }
    }

    const routeFields = ({ preferredPlugin, preferredSkills, customNote }) => ({ preferredPlugin, preferredSkills, customNote })
    const missingChoice = d => d.pluginMode ? !d.preferredPlugin : !d.preferredSkills.length

    function routeOptions(data, draft, project) {
      const plugin = data.plugins.find(p => p.name === draft.preferredPlugin)
      const names = draft.pluginMode ? plugin?.skills ?? [] : [
        ...data.skills.map(s => s.name), ...data.plugins.flatMap(p => p.skills ?? []),
        ...(project ? data.projectSkills.map(s => s.name) : []),
      ]
      const skills = [...new Set(names)]
      const missing = draft.preferredSkills.filter(s => !skills.includes(s))
      if (draft.preferredPlugin && !plugin) missing.unshift(draft.preferredPlugin)
      return { plugin, skills, missing }
    }

    function RoutePreview({ t, data, draft, project, invalid }) {
      if (project && draft.mode === 'none') return h('span', { className: 'pw-note' }, t('overrideNone'))
      const { plugin, missing } = routeOptions(data, draft, project && draft.mode === 'custom')
      const disabled = draft.enabled === false && !(project && draft.mode === 'custom')
      const matched = draft.preferredSkills.filter(s => !missing.includes(s))
      const summary = draft.preferredSkills.length && !matched.length ? ''
        : [plugin?.name, matched.join(', ')].filter(Boolean).join(' → ')
      return h('div', { className: 'pw-field' },
        invalid ? h('span', { className: 'pw-error-text' }, t(draft.pluginMode ? 'pluginFirst' : 'selectSkill'))
          : h('span', { className: 'pw-code' }, disabled ? t('badgeDisabled') : summary || t('badgeFallback')),
        missing.length ? h('span', { className: 'pw-banner-warn pw-code' }, `${t('unavailable')}: ${missing.join(', ')}`) : null,
        !disabled && draft.customNote ? h('span', { className: 'pw-note pw-code' }, draft.customNote) : null)
    }

    function RouteTabs({ t, options, value, onChange, disabled }) {
      return h('div', { className: 'pw-tabs pw-route-tabs' }, options.map(([key, label]) => h('button', {
        type: 'button', key, className: 'pw-tab', 'aria-pressed': value === key, disabled,
        onClick: () => { if (key !== value) onChange(key) },
      }, t(label))))
    }

    function RouteEditor({ t, data, draft, project, update, disabled }) {
      const id = useId()
      const { pluginMode, preferredPlugin, preferredSkills } = draft
      const { plugin, skills } = routeOptions(data, draft, project)
      const choosePlugin = name => { if (name !== preferredPlugin) update({ preferredPlugin: name, preferredSkills: [] }) }
      const toggleSkill = name => update({ preferredSkills: preferredSkills.includes(name) ? preferredSkills.filter(s => s !== name) : [...preferredSkills, name] })
      return h('div', { className: 'pw-list' },
        h(RouteTabs, { t, disabled, options: [[true, 'pluginMode'], [false, 'skillMode']], value: pluginMode,
          onChange: mode => update({ pluginMode: mode, preferredPlugin: '', preferredSkills: [] }) }),
        h('div', { className: 'pw-route-fields' },
          pluginMode ? h(SearchPicker, {
            t, id: `${id}-plugin`, label: t('preferredPluginLabel'), disabled, searchLabel: t('searchPlugins'),
            options: data.plugins, selected: [preferredPlugin], onSelect: choosePlugin,
          }) : null,
          plugin && !skills.length && !preferredSkills.length ? h('p', { className: 'pw-note' }, t('pluginOnly')) : h(SearchPicker, {
            t, key: preferredPlugin, id: `${id}-skills`, label: t(pluginMode ? 'pluginSkills' : 'preferredSkillsLabel'),
            disabled: disabled || (pluginMode && !plugin), placeholder: pluginMode && !plugin ? t('pluginFirst') : undefined,
            multiple: true, searchLabel: t('searchSkills'), selected: preferredSkills, options: skills.map(name => ({ name })), onSelect: toggleSkill,
          })),
        preferredSkills.length || (preferredPlugin && !plugin) ? h('div', { className: 'pw-chips' },
          preferredPlugin && !plugin ? h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled, onClick: () => choosePlugin('') }, `${t('remove')} ${preferredPlugin} ×`) : null,
          preferredSkills.map(name => h('button', { type: 'button', key: name, disabled, className: 'pw-btn pw-btn-sm pw-branch-option',
            'aria-label': `${t('remove')} ${name}`, onClick: () => toggleSkill(name) }, `${name} ×`))) : null,
        h('details', null, h('summary', { className: 'pw-label' }, t('customNoteLabel')),
          h('input', { className: 'pw-input', 'aria-label': t('customNoteLabel'), maxLength: 1000, disabled,
            value: draft.customNote, onChange: e => update({ customNote: e.currentTarget.value }) })))
    }

    function EcosystemView({ t, blocked, onUpdated }) {
      const [rev, setRev] = useState(0)
      const [forceRefresh, setForceRefresh] = useState(false)
      const status = useApiRead('ecosystemStatus', { refresh: forceRefresh }, rev, true)
      const [drafts, setDrafts] = useState({})
      const [saving, setSaving] = useState(false)
      const [saveMsg, setSaveMsg] = useState('')
      const [saveErr, setSaveErr] = useState('')

      const [selectedId, setSelectedId] = useState('')
      const data = status.value
      const selected = data?.slots.find(s => s.id === selectedId) ?? data?.slots[0]
      const draftFor = slot => drafts[slot.id] ?? routeDraft(slot)
      const draft = selected && draftFor(selected)
      const invalid = slot => Boolean(drafts[slot.id]?.enabled && missingChoice(drafts[slot.id]))
      const busy = blocked || saving || status.loading

      const redetect = () => { setForceRefresh(true); setRev(v => v + 1); setSaveMsg('') }

      const save = async () => {
        if (!status.value?.slots || saving) return
        setSaving(true)
        setSaveErr('')
        setSaveMsg('')
        try {
          const slots = data.slots.filter(slot => drafts[slot.id]).map(slot => {
            const d = draftFor(slot)
            return { id: slot.id, enabled: d.enabled, ...routeFields(d) }
          })
          await callApi('updateSkillRouting', { slots })
          setDrafts({})
          setSaveMsg(t('savedRouting'))
          setForceRefresh(false)
          setRev(v => v + 1)
          onUpdated?.()
        } catch (err) {
          setSaveErr(message(err))
        } finally {
          setSaving(false)
        }
      }

      const update = patch => {
        setDrafts(prev => ({ ...prev, [selected.id]: { ...draft, ...patch } }))
        setSaveMsg('')
      }
      const isZh = t('panel') === '项目'
      return h('div', { className: 'pw-list' },
        h('div', { className: 'pw-section-head' },
          h('div', null,
            h('h2', { className: 'pw-section-title' }, t('ecosystemTitle')),
            h('p', { className: 'pw-note' }, t('ecosystemIntro'))),
          h('div', { className: 'pw-toolbar' },
            h('button', { type: 'button', className: 'pw-btn', disabled: busy, onClick: redetect }, status.loading ? t('detecting') : t('redetect')),
            h('button', { type: 'button', className: 'pw-btn pw-btn-primary', disabled: busy || !data || data.slots.some(invalid), onClick: () => void save() }, saving ? t('saving') : t('saveRouting')))),
        h(AlertBox, { text: status.error || saveErr }),
        saveMsg ? h('div', { className: 'pw-banner-ok' }, saveMsg) : null,
        data ? h('div', { className: 'pw-kpi-strip' },
          h('div', { className: 'pw-kpi' }, h('span', { className: 'pw-kpi-label' }, t('slotsReady')), h('span', { className: 'pw-kpi-value' }, data.summary.ecosystemReadyCount)),
          h('div', { className: 'pw-kpi' }, h('span', { className: 'pw-kpi-label' }, t('slotsFallback')), h('span', { className: 'pw-kpi-value' }, data.summary.fallbackCount)),
          h('div', { className: 'pw-kpi' }, h('span', { className: 'pw-kpi-label' }, t('slotsDisabled')), h('span', { className: 'pw-kpi-value' }, data.summary.disabledCount)),
          h('div', { className: 'pw-kpi' }, h('span', { className: 'pw-kpi-label' }, t('detectedPlugins')), h('span', { className: 'pw-kpi-value' }, data.plugins.length))) : null,
        selected ? h('section', { className: 'pw-section pw-split' },
          h('div', { className: 'pw-list' }, data.slots.map(slot => {
            const d = draftFor(slot)
            return h('button', { type: 'button', key: slot.id, className: 'pw-req-item',
              'aria-current': selected.id === slot.id ? 'page' : undefined, onClick: () => setSelectedId(slot.id) },
              h('strong', { className: 'pw-card-title' }, isZh ? slot.title : slot.titleEn),
              h('span', { className: 'pw-note' }, t(!d.enabled ? 'badgeDisabled' : d.pluginMode ? 'pluginMode' : 'skillMode')),
              invalid(slot) || routeOptions(data, d).missing.length ? h('span', { className: 'pw-badge pw-badge-warn' },
                t(invalid(slot) ? (d.pluginMode ? 'pluginFirst' : 'selectSkill') : 'unavailable')) : null)
          })),
          h('div', { className: 'pw-card', key: selected.id },
            h('div', { className: 'pw-row-between' },
              h('h3', { className: 'pw-card-title' }, isZh ? selected.title : selected.titleEn),
              h('label', { className: 'pw-label' }, h('input', { type: 'checkbox', checked: draft.enabled, disabled: busy,
                onChange: e => update({ enabled: e.currentTarget.checked }) }), t('slotEnabled'))),
            h('p', { className: 'pw-note' }, isZh ? selected.description : selected.descriptionEn),
            h(RouteEditor, { t, data, draft, update, disabled: busy }),
            h('strong', { className: 'pw-label' }, t('effectiveRoute')),
            h(RoutePreview, { t, data, draft, invalid: invalid(selected) }))) : h('p', { className: 'pw-empty' }, t('loading')),
        data ? h('section', { className: 'pw-section' },
          h('div', { className: 'pw-section-head' },
            h('h3', { className: 'pw-section-title' }, t('detectedPlugins')),
            h('span', { className: 'pw-note' }, `${t('scannedRoot')}: ${data.dshHome || '—'} · ${t('lastProbed')}: ${formatUpdatedAt(data.probedAt) || '—'}`)),
          data.plugins.length
            ? h('div', { className: 'pw-chips' }, data.plugins.map(plugin => h('span', { key: plugin.name, className: 'pw-chip', title: plugin.path || plugin.source || '' },
              h('strong', null, plugin.name),
              plugin.version ? h('span', { className: 'pw-note' }, `v${plugin.version}`) : null,
              plugin.source ? h('span', { className: 'pw-badge' }, plugin.source) : null,
              plugin.skills?.length ? h('span', { className: 'pw-badge pw-badge-ok' }, `${plugin.skills.length} skills`) : null)))
            : h('p', { className: 'pw-empty' }, t('noDetectedPlugins')),
          data.scannedDirs?.length ? h('p', { className: 'pw-hint' }, `${t('scannedRoot')}: ${data.scannedDirs.join(' · ')}`) : null) : null)
    }

    function AuditReportPanel({ t, projectId, requirementId, sessionId, blocked, openSession, onRefreshDocs }) {
      const [rev, setRev] = useState(0)
      const report = useApiRead('requirementAuditReport', { projectId, requirementId, sessionId }, rev, Boolean(sessionId))
      const statusKey = { pending: 'auditPending', running: 'auditRunning', completed: 'auditCompleted', failed: 'auditFailed' }[report.value?.status]
      return h('div', { className: 'pw-card' },
        h('div', { className: 'pw-row-between' },
          h('strong', { className: 'pw-card-title' }, t('auditReport')),
          h('div', { className: 'pw-toolbar' },
            h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked || report.loading, onClick: () => { setRev(v => v + 1); onRefreshDocs?.() } }, t('refresh')),
            h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked, onClick: () => openSession(sessionId) }, t('openAuditSession')))),
        h(AlertBox, { text: report.error }),
        report.loading ? h('p', { className: 'pw-empty' }, t('loading')) : null,
        statusKey ? h('p', { className: 'pw-note' }, t(statusKey)) : null,
        report.value?.reason ? h('p', { className: 'pw-note' }, report.value.reason) : null,
        report.value?.blocks?.length ? h(MarkdownBlocks, { blocks: report.value.blocks }) : report.value && ['completed', 'failed'].includes(report.value.status) ? h('p', { className: 'pw-empty' }, t('auditNoPreview')) : null)
    }

    function ProjectRulesSkillsTab({ t, project, blocked, ecoRev, onEcoUpdated }) {
      const [agentsRev, setAgentsRev] = useState(0)
      const [agentsText, setAgentsText] = useState('')
      const [agentsDirty, setAgentsDirty] = useState(false)
      const [savingAgents, setSavingAgents] = useState(false)
      const [agentsMsg, setAgentsMsg] = useState('')
      const [agentsErr, setAgentsErr] = useState('')
      const agentsData = useApiRead('projectAgentsMd', { projectId: project.id, mode: 'read' }, agentsRev, true)

      const [scanRev, setScanRev] = useState(0)
      const eco = useApiRead('ecosystemStatus', { projectId: project.id, refresh: scanRev > 0 }, `${ecoRev}:${scanRev}`)
      const [overrideDrafts, setOverrideDrafts] = useState({})
      const [savingOverrides, setSavingOverrides] = useState(false)
      const [overrideMsg, setOverrideMsg] = useState('')
      const [overrideErr, setOverrideErr] = useState('')

      const [previewMode, setPreviewMode] = useState('requirement')
      const [previewOpen, setPreviewOpen] = useState(false)
      const [previewRev, setPreviewRev] = useState(0)
      const promptPreview = useApiRead('promptPreview', { projectId: project.id, mode: previewMode }, previewRev, previewOpen)

      useEffect(() => {
        if (agentsData.value && !agentsDirty) {
          setAgentsText(agentsData.value.content ?? '')
        }
      }, [agentsData.value, agentsDirty])

      const overrideFor = slot => overrideDrafts[slot.id] ?? routeDraft(slot)
      const invalidOverride = slot => overrideFor(slot).mode === 'custom' && missingChoice(overrideFor(slot))
      const routingBusy = blocked || savingOverrides || eco.loading

      const initTemplate = () => {
        const repoLines = project.selections.map(s => `- \`repos/${s.mountName}\` (${s.repoName} @ ${s.branch})`).join('\n')
        setAgentsText(`# ${project.name} - Project Rules\n\n## Mounted Repositories\n${repoLines}\n\n## Conventions\n- Keep requirement docs and deliverables inside this project directory.\n- Use \`project_worktrees_*\` tools for Git writes (commit, sync, continue, push).\n`)
        setAgentsDirty(true)
        setAgentsMsg('')
      }

      const saveAgents = async () => {
        setSavingAgents(true)
        setAgentsErr('')
        setAgentsMsg('')
        try {
          await callApi('projectAgentsMd', { projectId: project.id, mode: 'write', content: agentsText })
          setAgentsDirty(false)
          setAgentsMsg(t('agentsMdSaved'))
          setAgentsRev(v => v + 1)
        } catch (err) {
          setAgentsErr(message(err))
        } finally {
          setSavingAgents(false)
        }
      }

      const saveOverrides = async () => {
        if (!eco.value?.slots) return
        setSavingOverrides(true)
        setOverrideErr('')
        setOverrideMsg('')
        try {
          const slots = eco.value.slots.map(slot => {
            const d = overrideFor(slot)
            return { slotId: slot.id, mode: d.mode, ...(d.mode === 'custom' ? routeFields(d) : {}) }
          })
          await callApi('updateProjectSkillOverrides', { projectId: project.id, slots })
          setOverrideDrafts({})
          setScanRev(0)
          setOverrideMsg(t('overridesSaved'))
          onEcoUpdated?.()
          if (previewOpen) setPreviewRev(v => v + 1)
        } catch (err) {
          setOverrideErr(message(err))
        } finally {
          setSavingOverrides(false)
        }
      }

      const isZh = t('panel') === '项目'
      return h('div', { className: 'pw-list' },
        h('section', { className: 'pw-section' },
          h('div', { className: 'pw-section-head' },
            h('div', null,
              h('h3', { className: 'pw-section-title' }, t('projectRulesTitle')),
              h('p', { className: 'pw-note' }, t('projectRulesHint'))),
            h('div', { className: 'pw-toolbar' },
              !agentsText.trim() ? h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked || savingAgents, onClick: initTemplate }, t('initAgentsMd')) : null,
              h('button', { type: 'button', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: blocked || savingAgents, onClick: () => void saveAgents() }, savingAgents ? t('saving') : t('saveAgentsMd')))),
          h(AlertBox, { text: agentsData.error || agentsErr }),
          agentsMsg ? h('div', { className: 'pw-banner-ok' }, agentsMsg) : null,
          h('textarea', { className: 'pw-textarea', value: agentsText, disabled: blocked || savingAgents, onChange: e => { setAgentsText(e.currentTarget.value); setAgentsDirty(true); setAgentsMsg('') } })),
        h('section', { className: 'pw-section' },
          h('h3', { className: 'pw-section-title' }, t('localSkillsTitle')),
          eco.value?.projectSkills?.length
            ? h('div', { className: 'pw-chips' }, eco.value.projectSkills.map(item => h('span', { key: `${item.source}:${item.name}`, className: 'pw-chip' }, h('strong', null, item.name), h('span', { className: 'pw-note' }, item.source))))
            : h('p', { className: 'pw-empty' }, t('noLocalSkills'))),
        h('section', { className: 'pw-section' },
          h('div', { className: 'pw-section-head' },
            h('div', null,
              h('h3', { className: 'pw-section-title' }, t('projectOverridesTitle')),
              h('p', { className: 'pw-note' }, t('projectOverridesHint'))),
            h('div', { className: 'pw-toolbar' },
              h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: routingBusy,
                onClick: () => { setScanRev(v => v + 1); setOverrideMsg('') } }, eco.loading ? t('detecting') : t('redetect')),
              h('button', { type: 'button', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: routingBusy || !eco.value || eco.value.slots.some(invalidOverride), onClick: () => void saveOverrides() }, savingOverrides ? t('saving') : t('saveOverrides')))),
          h(AlertBox, { text: eco.error || overrideErr }),
          overrideMsg ? h('div', { className: 'pw-banner-ok' }, overrideMsg) : null,
          eco.value ? h('div', null,
            h('div', { className: 'pw-route-row pw-route-head pw-label' },
              h('span', null, t('taskScene')), h('span', null, t('projectPolicy')), h('span', null, t('effectiveRoute'))),
            eco.value.slots.map(slot => {
              const draft = overrideFor(slot)
              const update = patch => {
                setOverrideDrafts(prev => ({ ...prev, [slot.id]: { ...draft, ...patch } }))
                setOverrideMsg('')
              }
              const effective = draft.mode === 'inherit' ? routeDraft(slot, true) : draft
              return h('div', { className: 'pw-route-row', key: slot.id },
                h('strong', null, isZh ? slot.title : slot.titleEn),
                h(RouteTabs, { t, disabled: routingBusy, options: [['inherit', 'overrideInherit'], ['custom', 'overrideCustom'], ['none', 'overrideNone']],
                  value: draft.mode, onChange: mode => update({ mode }) }),
                h(RoutePreview, { t, data: eco.value, draft: effective, project: true, invalid: invalidOverride(slot) }),
                draft.mode === 'custom' ? h('div', { className: 'pw-card' },
                  h(RouteEditor, { t, data: eco.value, draft, project: true, update, disabled: routingBusy })) : null)
            })) : h('p', { className: 'pw-empty' }, t('loading'))),
        h('section', { className: 'pw-section' },
          h('div', { className: 'pw-section-head' },
            h('h3', { className: 'pw-section-title' }, t('promptPreviewTitle')),
            h('div', { className: 'pw-toolbar' },
              h('select', { className: 'pw-select', style: { width: 'auto' }, value: previewMode, onChange: e => { setPreviewMode(e.currentTarget.value); setPreviewOpen(true); setPreviewRev(v => v + 1) } },
                h('option', { value: 'requirement' }, t('promptModeRequirement')),
                h('option', { value: 'temporary' }, t('promptModeTemporary')),
                h('option', { value: 'audit' }, t('promptModeAudit'))),
              h('button', { type: 'button', className: 'pw-btn pw-btn-sm', onClick: () => { setPreviewOpen(v => !v); setPreviewRev(v => v + 1) } }, previewOpen ? t('collapse') : t('loadPromptPreview')))),
          previewOpen ? (promptPreview.loading ? h('p', { className: 'pw-empty' }, t('loading')) : promptPreview.error ? h(AlertBox, { text: promptPreview.error }) : h('pre', { className: 'pw-pre' }, promptPreview.value?.combined || '')) : null))
    }

    function ProjectSessionsTab({ t, project, blocked, refreshRevision, openSession, onTemporarySession }) {
      const [filter, setFilter] = useState('all')
      const [query, setQuery] = useState('')
      const [rev, setRev] = useState(0)
      const allSessions = useApiRead('listAllSessions', { projectId: project.id }, `${refreshRevision}:${rev}`, Boolean(project.workspaceId))
      const runtime = useApiRead('projectRuntimeStatus', { projectId: project.id }, `${refreshRevision}:${rev}`, true)

      const items = (allSessions.value ?? []).filter(item => {
        if (filter !== 'all' && item.mode !== filter) return false
        return matchesSearch(searchText(query), item.title || t('untitledSession'), item.requirementId, item.requirementTitle)
      })
      const activeSet = new Set((runtime.value?.sessions ?? []).filter(s => s.status === 'running' || s.runningJobs > 0 || s.runningTerminals > 0).map(s => s.sessionId))

      return h('div', { className: 'pw-list' },
        runtime.value ? h('div', { className: runtime.value.busy ? 'pw-banner-warn' : 'pw-banner-ok' },
          h('span', null, `${t('runtimeStatusTitle')}: ${t(runtime.value.busy ? 'runtimeBusy' : 'runtimeIdle')}`),
          h('div', { className: 'pw-chips' },
            h('span', { className: 'pw-badge' }, `${t('runningAgentsLabel')}: ${runtime.value.runningAgents}`),
            h('span', { className: 'pw-badge' }, `${t('activeJobsLabel')}: ${runtime.value.activeJobs}`),
            h('span', { className: 'pw-badge' }, `${t('activeTerminalsLabel')}: ${runtime.value.activeTerminals}`))) : null,
        h('section', { className: 'pw-section' },
          h('div', { className: 'pw-section-head' },
            h('div', { className: 'pw-tabs', role: 'tablist' },
              ...[['all', 'sessionFilterAll'], ['requirement', 'sessionFilterReq'], ['temporary', 'sessionFilterTemp'], ['audit', 'sessionFilterAudit']].map(([id, label]) =>
                h('button', { key: id, type: 'button', role: 'tab', className: 'pw-tab', 'aria-selected': filter === id, onClick: () => setFilter(id) }, t(label)))),
            h('div', { className: 'pw-toolbar' },
              h(SearchInput, { label: t('searchSessions'), value: query, onChange: setQuery, className: '' }),
              h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked, onClick: () => setRev(v => v + 1) }, t('refresh')),
              h('button', { type: 'button', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: blocked || !project.workspaceId, onClick: () => void onTemporarySession(project) }, t('newSession')))),
          h(AlertBox, { text: allSessions.error }),
          allSessions.loading ? h('p', { className: 'pw-empty' }, t('loading')) : null,
          !allSessions.loading && !items.length ? h('p', { className: 'pw-empty' }, t('noSessionsFound')) : null,
          items.length ? h('div', { className: 'pw-list' }, items.map(item =>
            h('div', { key: item.id, className: 'pw-card pw-row-between' },
              h('div', { className: 'pw-chips' },
                h('span', { className: item.mode === 'audit' ? 'pw-badge pw-badge-pending' : item.mode === 'temporary' ? 'pw-badge' : 'pw-badge pw-badge-ok' },
                  t(item.mode === 'audit' ? 'sessionFilterAudit' : item.mode === 'temporary' ? 'sessionFilterTemp' : 'sessionFilterReq')),
                item.requirementId ? h('span', { className: 'pw-code' }, item.requirementId) : null,
                h('strong', { style: { fontSize: 13 } }, item.title || t('untitledSession')),
                activeSet.has(item.id) ? h('span', { className: 'pw-badge pw-badge-warn' }, 'Running') : null),
              h('div', { className: 'pw-toolbar' },
                h('span', { className: 'pw-note' }, formatUpdatedAt(item.updatedAt) || ''),
                h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked, onClick: () => openSession(item.id) }, t('openSessionBtn')))))) : null))
    }

    function ProjectDetailWorkbench({ t, project, nav, setNav, busy, blocked, setWriting, openSession, onTemporarySession, onSync, onConfirm, onAcknowledge, onEdit, onDelete, syncResults, refreshRevision, ecoRev, onEcoUpdated }) {
      const [reqQuery, setReqQuery] = useState('')
      const [createOpen, setCreateOpen] = useState(false)
      const [newReqTitle, setNewReqTitle] = useState('')
      const [focusKeys, setFocusKeys] = useState(() => new Set())
      const [listRev, setListRev] = useState(0)
      const [detailRev, setDetailRev] = useState(0)
      const [writing, setLocalWriting] = useState('')
      const [actionError, setActionError] = useState('')
      const [createdSessions, setCreatedSessions] = useState({})
      const [copied, setCopied] = useState(false)

      const list = useApiRead('listRequirements', { projectId: project.id }, `${refreshRevision}:${listRev}`, !project.deletion)
      const requirements = Array.isArray(list.value) ? list.value : []
      const activeReqId = nav.requirementId && requirements.some(r => r.id === nav.requirementId) ? nav.requirementId : (requirements[0]?.id ?? null)
      const detail = useApiRead('requirementDetail', { projectId: project.id, requirementId: activeReqId }, `${refreshRevision}:${detailRev}`, Boolean(activeReqId) && !project.deletion)
      const eco = useApiRead('ecosystemStatus', { projectId: project.id, refresh: false }, ecoRev, !project.deletion)

      const diagramSlot = eco.value?.slots?.find(s => s.id === 'architecture_diagram')
      const attentionCount = project.selections.filter(s => s.status === 'conflict' || s.pendingConfirmation).length

      const runAction = async (label, fn, onSuccess) => {
        if (writing || !setWriting(true)) return
        setLocalWriting(label)
        setActionError('')
        try {
          const val = await fn()
          onSuccess?.(val)
        } catch (err) {
          setActionError(message(err))
        } finally {
          setLocalWriting('')
          setWriting(false)
        }
      }

      const createReq = event => {
        event.preventDefault()
        if (!newReqTitle.trim()) return
        const focusSelections = project.selections.filter(s => focusKeys.has(branchKey(s))).map(s => ({ repoId: s.repoId, branch: s.branch }))
        void runAction('createReq', () => callApi('createRequirement', { projectId: project.id, title: newReqTitle.trim(), focusSelections }), req => {
          setNewReqTitle('')
          setFocusKeys(new Set())
          setCreateOpen(false)
          setListRev(v => v + 1)
          setNav({ requirementId: req.id, reqSubTab: 'doc:requirements' })
        })
      }

      const startReqSession = kind => {
        if (!project.workspaceId) {
          setActionError(t('workspaceMissing'))
          return
        }
        if (!activeReqId) return
        const action = kind === 'audit' ? 'startRequirementAudit' : 'startRequirementSession'
        void runAction(kind, () => callApi(action, { projectId: project.id, requirementId: activeReqId }), val => {
          if (typeof val?.sessionId !== 'string' || !val.sessionId) throw new Error(t('formError'))
          setDetailRev(v => v + 1)
          if (kind === 'audit') {
            setCreatedSessions(prev => ({ ...prev, [activeReqId]: { ...prev[activeReqId], audit: val.sessionId } }))
            setNav({ reqSubTab: 'audit' })
          } else {
            openSession(val.sessionId)
          }
        })
      }

      const matchingReqs = requirements.filter(item => matchesSearch(searchText(reqQuery), item.id, item.title))
      const docs = detail.value?.documents ?? []
      const validSubTabs = ['doc:requirements', 'doc:design', 'doc:test-cases', 'doc:acceptance', 'audit', 'history']
      const activeSubTab = validSubTabs.includes(nav.reqSubTab) ? nav.reqSubTab : 'doc:requirements'
      const activeDocKey = activeSubTab.startsWith('doc:') ? activeSubTab.slice(4) : null
      const activeDoc = activeDocKey ? (docs.find(d => d.key === activeDocKey) ?? null) : null
      const reqSessions = detail.value?.sessions ?? []
      const auditId = createdSessions[activeReqId]?.audit ?? reqSessions.find(s => s.mode === 'audit')?.id ?? null

      if (project.deletion) {
        const stageLabels = { workspace: 'deletionStageWorkspace', directory: 'deletionStageDirectory', metadata: 'deletionStageMetadata' }
        return h('section', { className: 'pw-section', role: 'alert' },
          h('h3', { className: 'pw-section-title' }, t('deletionIncomplete')),
          h('p', { className: 'pw-code' }, project.path),
          h('p', { className: 'pw-note' }, `${t('requirements')}: ${project.requirementCount ?? 0}`),
          h('p', { className: 'pw-note' }, t('deletionSessionsPreserved')),
          h('p', { className: 'pw-note' }, t('deletionStage', { stage: t(stageLabels[project.deletion.stage] || project.deletion.stage) })),
          project.deletion.error ? h('p', { className: 'pw-error-text' }, project.deletion.error) : null,
          h('button', { type: 'button', className: 'pw-btn pw-btn-danger', disabled: blocked, onClick: () => onDelete(project) }, t('deletionRetry')))
      }

      return h('div', { className: 'pw-list' },
        h('div', { className: 'pw-card', style: { background: 'var(--dsw-alias-bg-layer-1)' } },
          h('div', { className: 'pw-row-between' },
            h('div', { className: 'pw-chips' },
              h('span', { className: 'pw-label' }, `${t('projectWorkspace')}:`),
              h('span', { className: 'pw-code' }, project.path),
              h('button', { type: 'button', className: 'pw-btn pw-btn-sm', onClick: () => { navigator.clipboard?.writeText(project.path); setCopied(true); setTimeout(() => setCopied(false), 1400) } }, copied ? t('copied') : t('copyPath'))),
            h('div', { className: 'pw-toolbar' },
              h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked || !project.selections.length, onClick: () => onSync(project, undefined) }, t(busy === `syncall:${project.id}` ? 'syncing' : 'syncAll')),
              h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked, onClick: () => onEdit(project) }, t('editProject')),
              h('button', { type: 'button', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: blocked || !project.workspaceId, onClick: () => void onTemporarySession(project) }, t(busy === `temporarySession:${project.id}` ? 'openingTemporarySession' : 'newSession')),
              h('button', { type: 'button', className: 'pw-btn pw-btn-sm pw-btn-danger', disabled: blocked, onClick: () => onDelete(project) }, t('deleteProject')))),
          h('div', { className: 'pw-tabs', role: 'tablist' },
            ...[['requirements', 'tabRequirements', requirements.length], ['branches', 'tabBranches', project.selections.length], ['rules', 'tabRulesSkills', null], ['sessions', 'tabSessions', null]].map(([tabId, label, count]) =>
              h('button', { key: tabId, type: 'button', role: 'tab', className: 'pw-tab', 'aria-selected': nav.projectTab === tabId, onClick: () => setNav({ projectTab: tabId }) },
                t(label), count != null ? h('span', { className: 'pw-badge' }, count) : null)))),
        attentionCount > 0 ? h('div', { className: 'pw-banner-warn' },
          h('span', null, t('conflictBanner', { count: attentionCount })),
          h('button', { type: 'button', className: 'pw-btn pw-btn-sm pw-btn-primary', onClick: () => setNav({ projectTab: 'branches' }) }, t('goToBranches'))) : null,
        h(AlertBox, { text: actionError }),
        syncResults?.projectId === project.id ? h('section', { className: 'pw-section' },
          h('h3', { className: 'pw-section-title' }, t('syncResults')),
          ...syncResults.results.map(r => h('p', { key: `${r.repoId || r.repo}:${r.branch}`, className: r.ok ? 'pw-note' : 'pw-error-text' }, `${r.repo} / ${r.branch}: ${t(r.ok ? 'syncSuccess' : r.skipped ? 'syncSkipped' : 'syncFailed')}${r.error ? ` — ${r.error}` : ''}`))) : null,

        nav.projectTab === 'requirements' ? h('div', { className: 'pw-split' },
          h('aside', { className: 'pw-section' },
            h('div', { className: 'pw-section-head' },
              h('h3', { className: 'pw-section-title' }, t('requirements')),
              h('button', { type: 'button', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: blocked, onClick: () => setCreateOpen(v => !v) }, `+ ${t('newRequirement')}`)),
            createOpen ? h('form', { className: 'pw-card', onSubmit: createReq },
              h(Field, { id: 'pw-new-req-title', label: t('requirementTitle') },
                h('input', { id: 'pw-new-req-title', className: 'pw-input', required: true, maxLength: 120, value: newReqTitle, disabled: blocked, onChange: e => setNewReqTitle(e.currentTarget.value) })),
              project.selections.length > 1 ? h('div', { className: 'pw-field' },
                h('span', { className: 'pw-label' }, t('focusBranchesLabel')),
                h('div', { className: 'pw-chips' }, project.selections.map(sel => {
                  const k = branchKey(sel)
                  const checked = focusKeys.has(k)
                  return h('label', { key: k, className: 'pw-chip', style: { cursor: 'pointer' } },
                    h('input', { type: 'checkbox', checked, onChange: () => setFocusKeys(prev => { const n = new Set(prev); if (n.has(k)) n.delete(k); else n.add(k); return n }) }),
                    `${sel.repoName}/${sel.branch}`)
                }))) : null,
              h('div', { className: 'pw-toolbar' },
                h('button', { type: 'submit', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: blocked || !newReqTitle.trim() }, t(writing === 'createReq' ? 'saving' : 'createRequirement')),
                h('button', { type: 'button', className: 'pw-btn pw-btn-sm', onClick: () => setCreateOpen(false) }, t('cancel')))) : null,
            h(SearchInput, { label: t('searchRequirements'), value: reqQuery, onChange: setReqQuery }),
            h(AlertBox, { text: list.error }),
            list.loading ? h('p', { className: 'pw-empty' }, t('loading')) : null,
            !list.loading && !matchingReqs.length ? h('p', { className: 'pw-empty' }, t(requirements.length ? 'noMatchingRequirements' : 'noRequirements')) : null,
            h('div', { className: 'pw-list' }, matchingReqs.map(item =>
              h('button', {
                key: item.id, type: 'button', className: 'pw-req-item',
                'aria-current': activeReqId === item.id ? 'page' : undefined,
                onClick: () => setNav({ requirementId: item.id }),
              },
              h('div', { className: 'pw-row-between' },
                h('span', { className: 'pw-code', style: { fontWeight: 650 } }, item.id),
                h('span', { className: 'pw-badge' }, (item.documentFormat || 'markdown').toUpperCase())),
              h('span', { style: { fontSize: 13, fontWeight: 560 } }, item.title),
              h('span', { className: 'pw-hint' }, formatUpdatedAt(item.updatedAt) || ''))))),
          h('section', { className: 'pw-section' },
            !activeReqId ? h('p', { className: 'pw-empty' }, t('noRequirements')) : h(React.Fragment, null,
              h('div', { className: 'pw-section-head' },
                h('div', null,
                  h('h3', { className: 'pw-section-title' }, detail.value ? `${detail.value.id} · ${detail.value.title}` : activeReqId),
                  diagramSlot ? h('div', { className: 'pw-chips', style: { marginTop: 4 } },
                    h('span', { className: diagramSlot.activeMode === 'ecosystem' ? 'pw-badge pw-badge-ok' : 'pw-badge' },
                      `${t('diagramEngineLabel')}: ${diagramSlot.activeMode === 'ecosystem'
                        ? diagramSlot.preferredPlugin || diagramSlot.matchedSkills.join(', ')
                        : t(diagramSlot.activeMode === 'none' ? 'overrideNone' : diagramSlot.activeMode === 'disabled' ? 'badgeDisabled' : 'badgeFallback')}`)) : null),
                h('div', { className: 'pw-toolbar' },
                  h('button', { type: 'button', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: blocked || !project.workspaceId || !detail.value, title: project.workspaceId ? undefined : t('workspaceMissing'), onClick: () => startReqSession('linked') }, t(writing === 'linked' ? 'openingRequirementSession' : 'newRequirementSession')),
                  h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked || !project.workspaceId || !detail.value, title: project.workspaceId ? undefined : t('workspaceMissing'), onClick: () => startReqSession('audit') }, t(writing === 'audit' ? 'startingRequirementAudit' : 'startRequirementAudit')),
                  detail.value?.documentFormat === 'markdown' ? h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked, onClick: () => { if (window.confirm(t('migrateHint'))) void runAction('migrate', () => callApi('migrateRequirement', { projectId: project.id, requirementId: activeReqId }), () => setDetailRev(v => v + 1)) } }, t(writing === 'migrate' ? 'migratingDocuments' : 'migrateDocuments')) : null,
                  h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked || detail.loading, onClick: () => setDetailRev(v => v + 1) }, t('refresh')))),
              h('div', { className: 'pw-subtabs', role: 'tablist' },
                ...[
                  ['doc:requirements', 'docRequirements'],
                  ['doc:design', 'docDesign'],
                  ['doc:test-cases', 'docTestCases'],
                  ['doc:acceptance', 'docAcceptance'],
                  ['audit', 'subTabAudit'],
                  ['history', 'subTabHistory'],
                ].map(([sub, label]) =>
                  h('button', { key: sub, type: 'button', role: 'tab', className: 'pw-subtab', 'aria-selected': activeSubTab === sub, onClick: () => setNav({ reqSubTab: sub }) }, t(label)))),
              h(AlertBox, { text: detail.error || actionError }),
              detail.loading && !detail.value ? h('p', { className: 'pw-empty' }, t('loading')) : null,
              detail.value && activeDocKey ? h('div', { className: 'pw-list' },
                h('p', { className: 'pw-note' }, t('authoringHint')),
                activeDoc ? h(SafeDocument, { t, document: activeDoc }) : h('p', { className: 'pw-empty' }, t('noRequirementDocuments'))) : null,
              detail.value && activeSubTab === 'audit' ? h('div', { className: 'pw-list' },
                h('p', { className: 'pw-note' }, t('auditConversationHint')),
                auditId ? h(AuditReportPanel, { key: auditId, t, projectId: project.id, requirementId: activeReqId, sessionId: auditId, blocked, openSession, onRefreshDocs: () => setDetailRev(v => v + 1) }) : h('p', { className: 'pw-empty' }, t('auditNoPreview'))) : null,
              detail.value && activeSubTab === 'history' ? h('div', { className: 'pw-list' },
                reqSessions.length ? reqSessions.map(s => h('div', { key: s.id, className: 'pw-card pw-row-between' },
                  h('div', { className: 'pw-chips' },
                    s.mode === 'audit' ? h('span', { className: 'pw-badge pw-badge-pending' }, t('auditReport')) : null,
                    h('strong', { style: { fontSize: 13 } }, s.title || t('untitledSession'))),
                  h('div', { className: 'pw-toolbar' },
                    h('span', { className: 'pw-note' }, formatUpdatedAt(s.updatedAt) || ''),
                    h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked, onClick: () => openSession(s.id) }, t('openSessionBtn'))))) : h('p', { className: 'pw-empty' }, t('noRequirementSessions'))) : null))) : null,

        nav.projectTab === 'branches' ? h('section', { className: 'pw-section' },
          h('div', { className: 'pw-section-head' },
            h('div', null,
              h('h3', { className: 'pw-section-title' }, t('tabBranches')),
              h('p', { className: 'pw-note' }, t('sharedNote'))),
            h('div', { className: 'pw-toolbar' },
              h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked, onClick: () => onEdit(project) }, t('editProject')),
              h('button', { type: 'button', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: blocked || !project.selections.length, onClick: () => onSync(project, undefined) }, t(busy === `syncall:${project.id}` ? 'syncing' : 'syncAll')))),
          h('div', { className: 'pw-table-wrap' },
            h('table', { className: 'pw-table' },
              h('thead', null, h('tr', null,
                h('th', null, `${t('repository')} / ${t('branch')}`),
                h('th', null, t('mountName')),
                h('th', null, t('colReferencedBy')),
                h('th', null, t('colSyncState')),
                h('th', null, t('lastSynced')),
                h('th', null, t('colActions')))),
              h('tbody', null, project.selections.map(sel => {
                const syncKey = `sync:${project.id}:${sel.repoId}:${sel.branch}`
                const confirmKey = `confirm:${sel.repoId}:${sel.branch}`
                const interrupted = Boolean(sel.operation?.phase)
                return h(React.Fragment, { key: branchKey(sel) },
                  h('tr', null,
                    h('td', null, h('strong', null, `${sel.repoName} / ${sel.branch}`)),
                    h('td', null, h('span', { className: 'pw-code' }, `repos/${sel.mountName}`)),
                    h('td', null, sel.sharedWithProjects?.length
                      ? h('span', { className: 'pw-badge pw-badge-warn' }, t('sharedWith', { projects: sel.sharedWithProjects.join(t('projectNameSeparator')) }))
                      : h('span', { className: 'pw-note' }, t('exclusiveBranch'))),
                    h('td', null, h(Badge, { t, status: sel.status })),
                    h('td', null, h('span', { className: 'pw-note' }, formatUpdatedAt(sel.lastSyncAt) || '—')),
                    h('td', null, h('div', { className: 'pw-toolbar' },
                      h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked || Boolean(sel.operation) || sel.status === 'conflict' || sel.pendingConfirmation, onClick: () => onSync(project, sel.repoName, sel.branch) }, t(busy === syncKey ? 'syncing' : 'sync')),
                      interrupted ? h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked || !sel.operation.startedAt, onClick: () => onAcknowledge(sel) }, t('acknowledgeInterruptedSync')) : null,
                      sel.pendingConfirmation ? h('button', { type: 'button', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: blocked, onClick: () => onConfirm(sel) }, t(busy === confirmKey ? 'syncing' : 'confirm')) : null))),
                  (interrupted || sel.status === 'conflict' || sel.pendingConfirmation || sel.lastError || sel.operation?.files?.length) ? h('tr', null,
                    h('td', { colSpan: 6, style: { background: 'var(--dsw-alias-bg-layer-2)' } },
                      interrupted ? h('div', { className: 'pw-banner-warn' },
                        h('p', null, t('interruptedSyncInstructions')),
                        h('p', { className: 'pw-code' }, `${t('interruptedSyncPhase')}: ${sel.operation.phase}`),
                        h('p', { className: 'pw-code' }, `${t('interruptedSyncStashOid')}: ${sel.operation.stashOid || t('interruptedSyncUnknown')}`),
                        h('p', { className: 'pw-code' }, `${t('interruptedSyncStashMessage')}: ${sel.operation.stashMessage || t('interruptedSyncUnknown')}`)) : null,
                      sel.operation?.files?.length ? h('div', { className: 'pw-note' }, `${t('conflictFiles')}: ${sel.operation.files.join(', ')}`) : null,
                      sel.lastError ? h('p', { className: 'pw-error-text' }, `${t('lastError')}: ${sel.lastError}`) : null,
                      sel.status === 'conflict' ? h('p', { className: 'pw-note' }, t('conflictInstructions')) : null,
                      sel.pendingConfirmation ? h('p', { className: 'pw-note' }, t('pendingInstructions')) : null)) : null)
              })))),
          h('p', { className: 'pw-note' }, t('logicalNote'))) : null,

        nav.projectTab === 'rules' ? h(ProjectRulesSkillsTab, { t, project, blocked, ecoRev, onEcoUpdated }) : null,
        nav.projectTab === 'sessions' ? h(ProjectSessionsTab, { t, project, blocked, refreshRevision, openSession, onTemporarySession }) : null)
    }

    function ProjectsPage({ t, openSession, listDirectory, createDirectory }) {
      const [nav, setNavState] = useState(() => lastNavigation)
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [refreshError, setRefreshError] = useState('')
      const [busy, setBusy] = useState('')
      const [formBusy, setFormBusy] = useState(false)
      const [projectQuery, setProjectQuery] = useState('')
      const [projectFilter, setProjectFilter] = useState('all')
      const [drawerState, setDrawerState] = useState(null)
      const [syncResults, setSyncResults] = useState(null)
      const [refreshRev, setRefreshRev] = useState(0)
      const [ecoRev, setEcoRev] = useState(0)
      const runningRef = useRef(false)
      const formBusyRef = useRef(false)
      const stateSeq = useRef(0)
      const alive = useRef(true)

      const setNav = useCallback(patch => {
        setNavState(prev => {
          const next = { ...prev, ...patch }
          lastNavigation = next
          return next
        })
      }, [])

      const onFormBusy = value => {
        if (value && (runningRef.current || formBusyRef.current)) return false
        formBusyRef.current = value
        if (alive.current) setFormBusy(value)
        return true
      }

      const refresh = useCallback(async () => {
        const seq = ++stateSeq.current
        try {
          const value = await callApi('state')
          if (!alive.current || seq !== stateSeq.current) return
          setData(value)
          setRefreshError('')
        } catch (caught) {
          if (!alive.current || seq !== stateSeq.current) return
          setRefreshError(message(caught))
        } finally {
          if (alive.current && seq === stateSeq.current) setLoading(false)
        }
      }, [])

      useEffect(() => {
        alive.current = true
        void refresh()
        const onVisible = () => { if (document.visibilityState === 'visible') void refresh() }
        window.addEventListener('focus', onVisible)
        document.addEventListener('visibilitychange', onVisible)
        return () => { alive.current = false; window.removeEventListener('focus', onVisible); document.removeEventListener('visibilitychange', onVisible) }
      }, [refresh])

      const run = async (key, action, { refreshAfter = true, refreshOnError = false } = {}) => {
        if (runningRef.current || formBusyRef.current) return
        runningRef.current = true
        setError('')
        setBusy(key)
        try {
          await action()
          if (refreshAfter) await refresh()
        } catch (caught) {
          if (alive.current) setError(message(caught))
          if (refreshOnError) await refresh()
        } finally {
          runningRef.current = false
          if (alive.current) setBusy('')
        }
      }

      const onTemporarySession = project => {
        if (!project.workspaceId) return
        return run(`temporarySession:${project.id}`, async () => {
          const value = await callApi('startTemporarySession', { projectId: project.id })
          if (typeof value?.sessionId !== 'string' || !value.sessionId) throw new Error(t('formError'))
          if (alive.current) openSession(value.sessionId)
        }, { refreshAfter: false })
      }

      const onSync = (project, repoName, branch) => {
        const sel = project.selections.find(s => s.repoName === repoName && s.branch === branch)
        const key = repoName ? `sync:${project.id}:${sel?.repoId}:${branch}` : `syncall:${project.id}`
        setSyncResults(null)
        return run(key, async () => {
          const result = await callApi('syncProject', { projectId: project.id, repo: repoName, branch })
          if (alive.current) setSyncResults({ projectId: project.id, results: result.results ?? [] })
        })
      }

      const onConfirm = sel => run(`confirm:${sel.repoId}:${sel.branch}`, () => callApi('confirmWorktree', { repoId: sel.repoId, branch: sel.branch }))
      const onAcknowledge = sel => {
        if (!window.confirm(t('interruptedSyncConfirm'))) return
        void run(`recover:${sel.repoId}:${sel.branch}`, () => callApi('acknowledgeInterruptedSync', {
          repoId: sel.repoId, branch: sel.branch, dataRestored: true, preserveStashes: true, expectedStartedAt: sel.operation.startedAt,
        }), { refreshOnError: true })
      }
      const onRemoveRepo = repo => { if (window.confirm(t('deleteRepoConfirm'))) void run(`remove:${repo.id}`, () => callApi('removeRepo', { repoId: repo.id })) }
      const onDeleteProject = project => {
        if (!window.confirm(t('deleteProjectConfirm', { name: project.name, path: project.path, count: project.requirementCount ?? 0 }))) return
        void run(`delete:${project.id}`, async () => {
          await callApi('deleteProject', { projectId: project.id })
          if (alive.current && nav.projectId === project.id) setNav({ projectId: null })
        }, { refreshOnError: true })
      }

      if (loading) {
        return h('section', { className: 'pw-page', 'aria-busy': true }, h('p', { className: 'pw-empty' }, t('loading')))
      }

      const repos = data?.repos ?? []
      const projects = data?.projects ?? []
      const activeProject = nav.projectId ? projects.find(p => p.id === nav.projectId) ?? null : null
      const blocked = Boolean(busy) || formBusy

      const filteredProjects = projects.filter(p => {
        const hasIssue = Boolean(p.deletion) || (p.conflictCount ?? 0) > 0 || (p.pendingConfirmCount ?? 0) > 0
        if (projectFilter === 'attention' && !hasIssue) return false
        if (projectFilter === 'active' && hasIssue) return false
        return matchesSearch(searchText(projectQuery), p.name, p.path, ...p.selections.map(s => `${s.repoName} ${s.branch}`))
      })

      return h('section', { className: 'pw-page' },
        h('div', { className: 'pw-shell' },
          h('header', { className: 'pw-topbar', 'data-window-drag': true },
            h('div', { className: 'pw-topbar-left' },
              h('div', { className: 'pw-title-row' },
                activeProject ? h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked, onClick: () => setNav({ projectId: null }) }, `← ${t('backToProjects')}`) : null,
                h('h1', { className: 'pw-title' }, activeProject ? activeProject.name : t('title'))),
              !activeProject ? h('p', { className: 'pw-subtitle' }, t('intro')) : null),
            h('div', { className: 'pw-toolbar' },
              !activeProject ? h('div', { className: 'pw-tabs', role: 'tablist' },
                ...[['projects', 'navProjects', projects.length], ['repos', 'navRepos', repos.length], ['ecosystem', 'navEcosystem', null]].map(([tabId, label, count]) =>
                  h('button', { key: tabId, type: 'button', role: 'tab', className: 'pw-tab', 'aria-selected': nav.globalTab === tabId, onClick: () => setNav({ globalTab: tabId }) },
                    t(label), count != null ? h('span', { className: 'pw-badge' }, count) : null))) : null,
              h('button', { type: 'button', className: 'pw-btn', disabled: blocked, onClick: () => void run('refresh', async () => { setRefreshRev(v => v + 1); setEcoRev(v => v + 1) }) }, busy === 'refresh' ? t('loading') : t('refresh')))),
          h(AlertBox, { text: error || refreshError }),

          activeProject
            ? h(ProjectDetailWorkbench, {
              key: activeProject.id, t, project: activeProject, nav, setNav, busy, blocked,
              setWriting: onFormBusy, openSession, onTemporarySession, onSync, onConfirm, onAcknowledge,
              onEdit: p => setDrawerState({ mode: 'edit', project: p }),
              onDelete: onDeleteProject, syncResults, refreshRevision: refreshRev, ecoRev,
              onEcoUpdated: () => setEcoRev(v => v + 1),
            })
            : nav.globalTab === 'repos'
              ? h(RepositoriesView, { t, repos, projects, blocked, onRemoveRepo, onRefreshAll: refresh, listDirectory, createDirectory, onFormBusy, externalBusy: Boolean(busy) })
              : nav.globalTab === 'ecosystem'
                ? h(EcosystemView, { t, blocked, onUpdated: () => setEcoRev(v => v + 1) })
                : h('div', { className: 'pw-list' },
                  h('div', { className: 'pw-section-head' },
                    h('div', { className: 'pw-toolbar' },
                      h(SearchInput, { label: t('searchProjects'), value: projectQuery, onChange: setProjectQuery, className: '' }),
                      h('div', { className: 'pw-tabs' },
                        ...[['all', 'filterAll'], ['attention', 'filterAttention'], ['active', 'filterActive']].map(([f, label]) =>
                          h('button', { key: f, type: 'button', className: 'pw-tab', 'aria-selected': projectFilter === f, onClick: () => setProjectFilter(f) }, t(label))))),
                    h('button', { type: 'button', className: 'pw-btn pw-btn-primary', disabled: blocked || !repos.length, onClick: () => setDrawerState({ mode: 'create' }) }, `+ ${t('newProject')}`)),
                  !filteredProjects.length
                    ? h('section', { className: 'pw-section' }, h('p', { className: 'pw-empty' }, t(projects.length ? 'noMatchingProjects' : 'noProjects')))
                    : h('div', { className: 'pw-grid-cards' }, filteredProjects.map(p => {
                      const conflicts = p.conflictCount ?? p.selections.filter(s => s.status === 'conflict').length
                      const pending = p.pendingConfirmCount ?? p.selections.filter(s => s.pendingConfirmation).length
                      return h('article', { key: p.id, className: 'pw-card pw-card-interactive' },
                        h('div', { className: 'pw-card-head' },
                          h('div', { style: { minWidth: 0 } },
                            h('h3', { className: 'pw-card-title', style: { cursor: 'pointer' }, onClick: () => setNav({ projectId: p.id, projectTab: 'requirements', requirementId: null }) }, p.name),
                            h('p', { className: 'pw-code', style: { margin: '2px 0 0' } }, p.path)),
                           h('div', { className: 'pw-chips' },
                             p.deletion ? h('span', { className: 'pw-badge pw-badge-error' }, t('deletionIncomplete')) : null,
                             conflicts > 0 ? h('span', { className: 'pw-badge pw-badge-error' }, `${t('statusConflict')} ${conflicts}`) : null,
                            pending > 0 ? h('span', { className: 'pw-badge pw-badge-pending' }, `${t('statusPending')} ${pending}`) : null,
                            (p.runningSessionCount ?? 0) > 0 ? h('span', { className: 'pw-badge pw-badge-warn' }, `Running ${p.runningSessionCount}`) : null)),
                        h('div', { className: 'pw-chips' }, p.selections.map(s =>
                          h('span', { key: branchKey(s), className: 'pw-chip' },
                            h('strong', null, s.repoName),
                            h('span', { className: 'pw-note' }, `@ ${s.branch}`),
                            s.sharedWithProjects?.length ? h('span', { className: 'pw-badge pw-badge-warn', title: t('sharedWith', { projects: s.sharedWithProjects.join(t('projectNameSeparator')) }) }, 'Shared') : null))),
                        h('div', { className: 'pw-row-between', style: { marginTop: 'auto', paddingTop: 6, borderTop: '1px solid var(--dsw-alias-border-l2)' } },
                          h('span', { className: 'pw-note' }, `${t('requirements')}: ${p.requirementCount ?? 0}`),
                          h('div', { className: 'pw-toolbar' },
                             h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked || Boolean(p.deletion), onClick: () => onSync(p, undefined) }, t('syncAll')),
                             h('button', { type: 'button', className: 'pw-btn pw-btn-sm', disabled: blocked || Boolean(p.deletion), onClick: () => setDrawerState({ mode: 'edit', project: p }) }, t('editProject')),
                            h('button', { type: 'button', className: 'pw-btn pw-btn-primary pw-btn-sm', disabled: blocked, onClick: () => setNav({ projectId: p.id, projectTab: 'requirements', requirementId: null }) }, t('openWorkspace')))))
                    })))),
        drawerState ? h(ProjectDrawer, {
          t, repos, initialProject: drawerState.mode === 'edit' ? drawerState.project : null,
          onClose: () => setDrawerState(null),
          onSaved: async () => { setDrawerState(null); await refresh() },
          onBusy: onFormBusy, externalBusy: Boolean(busy),
        }) : null)
    }

    function SessionRequirement({ sessionId, t, openRequirement }) {
      const { loading, value } = useApiRead('sessionRequirement', { sessionId }, 0, Boolean(sessionId))
      if (loading || !value) return null
      const label = `${t('linkedRequirement')} · ${value.requirementId} ${value.title}`
      return h('button', {
        type: 'button', title: label, className: 'pw-btn pw-btn-sm',
        style: { maxWidth: 'min(22vw, 240px)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' },
        onClick: () => openRequirement(value),
      }, label)
    }

    function apply(ctx) {
      const t = ctx.locale.bind(NS)
      ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'project-worktrees: dictionaries')
      ctx.effect(() => {
        const style = document.createElement('style')
        style.dataset.plugin = 'project-worktrees'
        style.textContent = css
        document.head.appendChild(style)
        return () => { style.remove() }
      }, 'project-worktrees: styles')
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
        inject: () => ({
          openSession: sessionId => ctx.uiWorkspace.openSession(sessionId),
          listDirectory: (path, signal) => ctx.uiWorkspace.listDirectory(path, signal),
          createDirectory: (path, name) => ctx.uiWorkspace.createDirectory(path, name),
        }),
      }, ProjectsPage))
      ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
        name: 'conversation.input.left', id: PANEL_ID, locale: NS, order: 100,
        inject: () => ({
          openRequirement: ({ projectId, requirementId }) => {
            lastNavigation = { globalTab: 'projects', projectId, projectTab: 'requirements', requirementId, reqSubTab: 'doc:requirements' }
            ctx.layout.selectPanel(PANEL_ID)
          },
        }),
      }, SessionRequirement))
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 100,
        label: () => t('panel'),
        locale: NS,
      }, PanelIcon))
    }

    return {
      name: 'project-worktrees',
      inject: ['slots', 'locale', 'uiWorkspace', 'layout'],
      apply,
    }
  },
})
