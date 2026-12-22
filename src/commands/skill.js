import { existsSync } from 'node:fs';
import { cp, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { PACKAGE_ROOT } from '../engine/render.js';
import { UsageError } from '../spec/store.js';

/**
 * `.agents/skills` is read by Codex, Muse Code, Antigravity and Gemini CLI; `.claude/skills` by
 * Claude Code. The extra user folders cover Antigravity IDE and a relocated Claude config.
 */
function skillRoots(projectDir) {
  if (projectDir) return [path.join(projectDir, '.agents', 'skills'), path.join(projectDir, '.claude', 'skills')];
  const home = homedir();
  const claude = process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude');
  return [
    path.join(home, '.agents', 'skills'),
    path.join(claude, 'skills'),
    ...(existsSync(path.join(home, '.gemini')) ? [path.join(home, '.gemini', 'config', 'skills')] : [])
  ];
}

export async function installSkill([action], flags) {
  if (action !== 'install') throw new UsageError('Usage: jardal skill install [--project] [--dir D]');
  const source = path.join(PACKAGE_ROOT, 'skills', 'jardal-builder');
  const projectDir = flags.project || flags.dir ? path.resolve(flags.dir ?? '.') : null;
  const installed = [];
  for (const root of skillRoots(projectDir)) {
    const destination = path.join(root, 'jardal-builder');
    await rm(destination, { recursive: true, force: true });
    await cp(source, destination, { recursive: true });
    installed.push(destination);
  }
  return {
    text: [
      'Skill installed:',
      ...installed.map(dir => `  ${dir}`),
      'Now ask your agent, for example: "Use jardal-builder to create a clinic system with patients and appointments".'
    ].join('\n'),
    data: { installed }
  };
}
