#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const mode = (process.argv[2] || "").toLowerCase();
const validModes = ["architect", "qa", "design-review", "office-audit"];

if (!validModes.includes(mode)) {
  console.error(`Usage: node .office/pack.mjs <${validModes.join(" | ")}>`);
  process.exit(1);
}

const root = process.cwd();
const sections = [];

function readSafe(relPath, maxChars = 40000) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) return null;
  let text = fs.readFileSync(full, "utf8");
  if (text.length > maxChars) {
    text = text.slice(0, maxChars) + `\n\n<!-- TRUNCATED: exceeded ${maxChars} chars -->`;
  }
  return text;
}

function addFile(relPath, title) {
  const content = readSafe(relPath);
  if (!content) {
    sections.push(`## ${title || relPath}\n_(File not found: ${relPath})_`);
    return;
  }
  sections.push(`## ${title || relPath}\n<!-- source: ${relPath} -->\n\n${content}`);
}

function getGitDiff() {
  try {
    const branch = execSync("git rev-parse --abbrev-ref HEAD", { encoding: "utf8" }).trim();
    let diff = "";
    try {
      diff = execSync("git diff main...HEAD", { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
    } catch {
      diff = "";
    }
    if (!diff.trim()) {
      diff = execSync("git diff HEAD", { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
    }
    const status = execSync("git status --short", { encoding: "utf8" });
    if (diff.length > 100000) {
      diff = diff.slice(0, 100000) + "\n\n<!-- DIFF TRUNCATED AT 100KB -->";
    }
    return `Branch: ${branch}\n\n### Git Status\n\`\`\`text\n${status || "(clean)"}\n\`\`\`\n\n### Git Diff\n\`\`\`diff\n${diff || "(no diff found)"}\n\`\`\``;
  } catch (err) {
    return `_(Could not read git diff: ${err.message})_`;
  }
}

if (mode === "architect") {
  sections.push(`# ROLE: Principal Software Architect
You are acting as the independent Principal Architect for this AI-run engineering office.
Produce a production-grade Technical Specification (Modular Monolith, strict types, PostgreSQL + indexing, concurrency/locking, idempotency, third-party adapters, ADRs, observability, and atomic tasks T01..TN).
Do NOT write application code. Follow all rules below strictly.`);

  addFile(".agent/rules/01-architecture-scale.md", "Rule 01: Architecture & Scale");
  addFile(".agent/rules/04-prod-observability.md", "Rule 04: Production Observability");
  addFile(".agent/skills/06-postgres-scale/SKILL.md", "Skill: Postgres Scale");
  addFile(".office/templates/SPEC_TEMPLATE.md", "Required Output Template: SPEC");
  addFile(".office/templates/ADR_TEMPLATE.md", "Required Output Template: ADR");
  addFile("docs/00-project-brief.md", "Project Brief");
  addFile("docs/01-prd.md", "Product Requirements (PRD)");

  sections.push(`## STRICT OUTPUT FORMAT
Return ONLY clean Markdown ready to save directly into \`handoff/IN_spec.md\` (no conversational intro/outro).
Include every section of SPEC_TEMPLATE, one ADR per tech/DB/third-party choice, and atomic tasks T01, T02, ... with exact file boundaries and acceptance tests.`);
}

if (mode === "qa") {
  sections.push(`# ROLE: Hostile Adversarial QA & Security Auditor
You did NOT write this code. Your job is to break it before it reaches thousands of users.
Be ruthless, skeptical, and evidence-based. Zero politeness or filler.
Attack all 5 vectors: Auth/IDOR/RLS, Concurrency/Money/Idempotency, DB/Performance/N+1, Third-Party Failure/Timeouts, and Fake/Mocked Tests.`);

  addFile(".agent/rules/01-architecture-scale.md", "Rule 01: Architecture & Scale");
  addFile(".agent/rules/03-adversarial-qa.md", "Rule 03: Adversarial QA");
  addFile(".agent/skills/06-postgres-scale/SKILL.md", "Skill: Postgres Scale");
  addFile(".agent/skills/07-security-and-ops/SKILL.md", "Skill: Security & Ops");
  addFile("docs/03-tech-spec.md", "Approved Technical SPEC");
  sections.push(`## CODE UNDER REVIEW (GIT DIFF)\n${getGitDiff()}`);

  sections.push(`## STRICT OUTPUT FORMAT
Return ONLY clean Markdown ready to save directly into \`handoff/IN_qa.md\`.
Start with: \`VERDICT: REJECT\` (if any BLOCKER exists) or \`VERDICT: APPROVE\`.
List every finding as:
- **[BLOCKER | WARN | NIT]** \`path/to/file:line\` — Exact failure scenario + concrete fix.
End with missing Integration/Edge-case tests that MUST be added.`);
}

if (mode === "design-review") {
  sections.push(`# ROLE: Senior Design Director (Anti-AI-Slop Reviewer)
Review the attached mobile (375px) and desktop (1440px) screenshots against the human design system, Arabic/RTL rules, and the 5 mandatory UI states.
Be brutally honest if anything looks like generic AI SaaS boilerplate.`);

  addFile(".agent/rules/02-human-ui-arabic.md", "Rule 02: Human UI & Arabic RTL");
  addFile(".agent/skills/02-anti-slop-design/SKILL.md", "Skill: Anti-Slop Design");
  addFile("docs/02-design-system.md", "Project Design System");

  sections.push(`## STRICT OUTPUT FORMAT
Return ONLY clean Markdown ready to save directly into \`handoff/IN_design-review.md\`.
Classify every visual issue as \`[P0 BLOCKER]\`, \`[P1 HIGH]\`, or \`[P2 POLISH]\` with exact CSS/layout fixes.`);
}

if (mode === "office-audit") {
  sections.push(`# ROLE: Staff Systems Auditor
Audit this AI engineering office template for contradictions, blind spots, or bloated context across rules and skills.`);
  for (const dir of [".agent/rules", ".agent/workflows"]) {
    const fullDir = path.join(root, dir);
    if (fs.existsSync(fullDir)) {
      for (const f of fs.readdirSync(fullDir).sort()) {
        if (f.endsWith(".md")) addFile(`${dir}/${f}`);
      }
    }
  }
  const skillsDir = path.join(root, ".agent/skills");
  if (fs.existsSync(skillsDir)) {
    for (const d of fs.readdirSync(skillsDir).sort()) {
      const skillFile = `.agent/skills/${d}/SKILL.md`;
      if (fs.existsSync(path.join(root, skillFile))) addFile(skillFile);
    }
  }
  sections.push(`## STRICT OUTPUT FORMAT
List only concrete conflicts, gaps, or redundant rules to cut, ready to save into \`handoff/IN_office-audit.md\`.`);
}

fs.mkdirSync(path.join(root, "handoff"), { recursive: true });
const outRel = `handoff/OUT_${mode}.md`;
const outFull = path.join(root, outRel);
const payload = sections.join("\n\n---\n\n") + "\n";
fs.writeFileSync(outFull, payload, "utf8");

const lines = payload.split("\n").length;
const estTokens = Math.ceil(payload.length / 4);
console.log(`\n[OK] Generated: ${outRel}`);
console.log(`     Lines: ${lines} | Approx tokens: ~${estTokens}`);
console.log(`     Next: Upload ${outRel} to Claude/ChatGPT and save the reply into handoff/IN_${mode}.md\n`);