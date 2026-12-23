# Agent skills

Fourteen skills for technical writing, documentation, diagrams, and UI design. A skill is a folder with a `SKILL.md` file. The agent reads the name and the description in the frontmatter and loads the skill when a task matches.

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

Design.

| Skill | Use it for |
|---|---|
| `dialogos-design` | Design or edit Dialogos screens and frames under the user's binding rules |

Diagrams and visuals.

| Skill | Use it for |
|---|---|
| `architecture-diagram` | Draw an Excalidraw style system diagram |
| `process-diagram` | Draw an Excalidraw style process flow |
| `preview` | Turn an article into a storyboard preview |
| `stick-scene` | Build animated stick figure canvas widgets |

Interface and interaction.

| Skill | Use it for |
|---|---|
| `apple-design` | Build fluid, gesture-driven interfaces with Apple design principles |

`_diagram-tools` is not a skill. It holds the engine and the validator that the two diagram skills call.

## Use in a cloud agent

Clone the repository inside the workspace. The root `AGENTS.md` tells the agent that the skills are in `skills/`, so an agent with repository access can read a `SKILL.md` file when a task matches, with no other setup.

```bash
git clone https://github.com/manueldezman/agent-skills.git
```

An agent that only reads instruction files can still use a skill. Point it at the `SKILL.md` file as instructions.

## Install into a skills directory

An agent that scans a skills directory needs each skill in the folder it reads. Clone the repository once and link the folders.

```bash
git clone https://github.com/manueldezman/agent-skills.git ~/agent-skills
~/agent-skills/install.sh ~/.agents/skills
```

Replace the target with the directory that your agent reads. `~/.agents/skills` is the default because opencode reads it. A project can also use `.agents/skills/` inside the repository root. The link makes the clone the source of truth, so a `git pull` updates every skill.

## Install one skill

Copy one folder into the directory that your agent reads.

```bash
cp -r skills/deslop-reviewer ~/.agents/skills/
```

## Diagram engine

The two diagram skills write a spec file and call `skills/_diagram-tools/diagram-engine.cjs`. The engine needs `roughjs` and `sharp`. Install them once in the clone.

```bash
cd ~/agent-skills/skills/_diagram-tools
npm install
```

Set the path to that folder wherever a skill example asks for `<path to _diagram-tools>`.

## License

MIT. One skill keeps its own license. `stick-scene` is MIT licensed by Kamran Ahmed, and its `LICENSE` file travels with the folder.
