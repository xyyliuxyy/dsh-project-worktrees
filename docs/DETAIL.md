# Project worktrees (v0.7.0)

Project worktrees composes a DSH project from selected branches across multiple Git repositories while sharing one physical worktree per repository and branch, featuring a wide-screen workbench, branch worktree occupancy governance, automatic 4-document synchronization for requirement chats, and soft DSH plugin/skill routing.

## Document skills

Creation scaffolds drafts. Open **New requirement chat**, describe the scenario and constraints, and ask for requirements, design and test cases. The assistant can load `worktree-requirements`, `worktree-design` and `worktree-test-cases` as needed. Refresh the preview after the chat.

Start with requirements and design, reuse context on follow-up turns and consult test cases and acceptance records as needed. The assistant updates affected documents without a routine success report. Doc-code checks still review all four documents and report the outcome. Use **Linked requirement** in a linked chat to return to its requirement.

The read-only `project_worktrees_check_documents` tool checks links between acceptance criteria, design decisions and test cases in the current requirement. Legacy documents that cannot be parsed require manual review. This check does not run tests or imply acceptance. The separate doc-code check may update documents.

## Key Capabilities

- **Global Workbench**: Projects overview (search, filter, slide-over create/edit drawer with live `repos/<mountName>` previews), Repository library with **Branch worktree occupancy** and triple-guarded **Safe prune**, and **Plugins & skills**. For each task, search installed plugins and optionally select skills from one plugin, or select local skills directly. Rescanning flags unavailable saved choices without substituting similar names.
- **Project preferences**: Inherit the global choice, replace it with a custom selection (including project-local skills), or leave the task unspecified. Unspecified tasks impose no routing requirement or forced fallback. Audit restrictions still apply. Preview the session prompt after saving.
- **Streamlined Requirement Workspace**: Flat 6-tab layout directly exposing **Requirements**, **Design**, **Test cases**, **Acceptance**, **Doc-code check**, and **Linked chats**.
- **One-Click Linked Chat & 4-Doc Sync**: Clicking **New requirement chat** creates and opens the session immediately, injecting rules to proactively create/update all affected documents (`requirements`, `design`, `test-cases`, `acceptance`) using configured plugins/skills. **New temporary chat** stays completely decoupled and omits the 4-doc sync rules.
- **Doc-Code Check (Code Read-Only + Doc Sync)**: Compares the 4 documents against selected branch code to report aligned/diverged/unverified items. Tool guards strictly block editing repository code, running tests, or Git writes while allowing synchronized updates exclusively inside `requirements/<REQ-xxx>/`.
