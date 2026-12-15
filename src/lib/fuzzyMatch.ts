import type { CommunityMember } from '../types';

function normalize(s: string): string {
  return s.trim().replace(/\s+/g, ' ');
}

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[n];
}

function similarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

export interface MatchResult {
  member: CommunityMember;
  score: number;
}

export function findBestMatches(fullName: string, members: CommunityMember[], topN = 3): MatchResult[] {
  const q = normalize(fullName);
  return members
    .map(m => {
      const n1 = normalize(`${m.name.firstName} ${m.name.lastName}`);
      const n2 = normalize(`${m.name.lastName} ${m.name.firstName}`);
      const score = Math.max(similarity(q, n1), similarity(q, n2));
      return { member: m, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);
}

export function scoreLabel(score: number): { label: string; color: string } {
  if (score >= 0.85) return { label: `התאמה ${Math.round(score * 100)}%`, color: 'text-green-700 bg-green-50 border-green-200' };
  if (score >= 0.6)  return { label: `התאמה ${Math.round(score * 100)}%`, color: 'text-amber-700 bg-amber-50 border-amber-200' };
  return { label: `התאמה חלשה ${Math.round(score * 100)}%`, color: 'text-stone-500 bg-stone-50 border-stone-200' };
}
