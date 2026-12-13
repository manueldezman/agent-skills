# Agent skills

Skills for technical writing, documentation, and diagrams. A skill is a folder with a `SKILL.md` file. The agent reads the name and description in the frontmatter and loads the skill when a task matches.

## Skills

Writing and documentation.

| Skill | Use it for |
|---|---|
| `audience-analyzer` | Check a draft against its intended reader |
| `code-quality-reviewer` | Review code samples in articles and tutorials |
| `deslop-reviewer` | Flag AI writing patterns in technical prose |
| `diataxis-scaffolder` | Build a page skeleton in one Diátaxis mode |
| `drift-detector` | Compare docs against a current source of truth |
| `ia-auditor` | Audit a table of contents or sitemap |
| `simple-english` | Write plain English with the rules of ASD-STE100 |
| `style-guide-enforcer` | Apply style rules to a draft |

Diagrams and visuals.

| Skill | Use it for |
|---|---|
| `architecture-diagram` | Draw an Excalidraw style system diagram |
| `process-diagram` | Draw an Excalidraw style process flow |
| `preview` | Turn an article into a storyboard preview |
| `stick-scene` | Build animated stick figure canvas widgets |

`_diagram-tools` is not a skill. It holds the engine and the validator that the two diagram skills call.

## Install in Claude Code

Add this repository as a plugin marketplace and install the bundle.

```bash
claude plugin marketplace add manueldezman/agent-skills
claude plugin install agent-skills@agent-skills
```

Any cloud agent that supports Claude Code plugin marketplaces can add the same repository. The marketplace reads the whole repository through `./.claude-plugin/marketplace.json`.

## Install in opencode and other agents

opencode and other harnesses read skills from `~/.agents/skills`. Clone the repository and link each skill.

```bash
git clone https://github.com/manueldezman/agent-skills.git ~/.agents/agent-skills
ln -s ~/.agents/agent-skills/skills/* ~/.agents/skills/
```

On a fresh machine, run `mkdir -p ~/.agents/skills` before the link command. The repository also has `install.sh` for the same job.

```bash
./install.sh ~/.agents/skills
```

## Install one skill

Copy one folder into the skills directory that your agent reads. Common locations are `~/.agents/skills/` for opencode, `~/.claude/skills/` for Claude Code, and `.agents/skills/` in a project.

```bash
cp -r skills/deslop-reviewer ~/.agents/skills/
```

## Use skills in a cloud agent

A cloud agent with repository access can read the skills directly from `skills/`. Add a line to the project `AGENTS.md` that names the clone path.

```
Read the skills in the agent-skills checkout when the task matches a skill description.
```

## Diagram engine

The two diagram skills write a spec file and call `skills/_diagram-tools/diagram-engine.cjs`. The engine needs `roughjs` and `sharp`. Install them once in the clone.

```bash
cd ~/.agents/agent-skills/skills/_diagram-tools
npm install
```

Set the path to that folder wherever a skill example asks for `<path to _diagram-tools>`.

## License

MIT. One skill keeps its own license. `stick-scene` is MIT licensed by Kamran Ahmed, and its `LICENSE` file travels with the folder.
