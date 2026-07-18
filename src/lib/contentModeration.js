import db from '@/api/base44Client';

/**
 * Client-side instant moderation pre-check.
 * Catches obvious profanity / hate / explicit content BEFORE the LLM call,
 * giving immediate feedback with zero latency and zero cost.
 *
 * Returns { blocked: boolean, reason: string, categories: string[] }
 */
const BANNED_WORDS = [
  // Profanity
  'fuck', 'shit', 'bitch', 'asshole', 'dick', 'piss', 'cunt', 'bastard',
  // Slurs & hate speech
  'nigger', 'nigga', 'faggot', 'retard', 'tranny', 'chink', 'spic', 'kike', 'wetback',
  // Explicit sexual
  'porn', 'hentai', 'cock', 'pussy', 'dildo', 'masturbat', 'orgasm', 'cumshot',
  // Harassment / doxxing
  'kill yourself', 'kys', 'rape',
];

const HARASSMENT_PATTERNS = [
  /\bkill\s+yourself\b/i,
  /\bgo\s+die\b/i,
  /\b_kys_\b/i,
];

export function instantModerationCheck(...textParts) {
  const fullText = textParts.filter(Boolean).join(' ').toLowerCase();
  if (!fullText.trim()) return { blocked: false, reason: '', categories: [] };

  const matched = [];
  for (const word of BANNED_WORDS) {
    const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (re.test(fullText)) matched.push(word);
  }
  for (const pattern of HARASSMENT_PATTERNS) {
    if (pattern.test(fullText)) {
      matched.push('harassment');
      break;
    }
  }

  if (matched.length > 0) {
    return {
      blocked: true,
      reason: `This content contains prohibited language: "${[...new Set(matched)].slice(0, 3).join(', ')}". Please revise and try again.`,
      categories: ['profanity'],
    };
  }
  return { blocked: false, reason: '', categories: [] };
}

/**
 * Server-side content moderation via LLM.
 * Returns { decision: 'allow'|'flag'|'block', reason: string, categories: string[] }
 */
export async function moderateContent(title, excerpt, content) {
  const fullText = `TITLE: ${title || ''}\nEXCERPT: ${excerpt || ''}\nCONTENT: ${content || ''}`;

  const result = await db.integrations.Core.InvokeLLM({
    prompt: `You are a STRICT content moderation system for a creative writing platform whose user base may include minors. You must analyze every submission carefully and conservatively.

CATEGORIZATION RULES:
- "block" (reject outright — content is NEVER allowed): profanity, slurs, hate speech, explicit sexual content, harassment, bullying, doxxing/personal information sharing, encouragement of self-harm, illegal activities, violent threats against real people.
- "flag" (allow but flag for mandatory manual review): graphic violence, dark/mature themes, drug use, intense gore — these are COMMON in fiction and should NOT be auto-rejected, but a moderator must review before they stay visible.
- "allow": normal creative writing with no concerning content.

STRICT CONSERVATIVE POLICY:
- Since minors may be present, when genuinely uncertain between "flag" and "allow", ALWAYS choose "flag".
- When uncertain between "flag" and "block" for sexual content, ALWAYS choose "block".
- Any real-world personal information (phone numbers, addresses, real full names of non-public individuals) MUST be "block".
- Any content encouraging self-harm, suicide, or violence against real groups MUST be "block".

SUBMISSION TO ANALYZE:
${fullText}

Respond with a JSON object:
- decision: one of "allow", "flag", "block"
- reason: a clear, user-facing explanation. If blocked, explain what needs to change. If flagged, briefly note the theme that triggered the flag.
- categories: array of triggered category strings (e.g. ["profanity"], ["violence", "dark_themes"], or [] for allow)`,
    response_json_schema: {
      type: 'object',
      properties: {
        decision: { type: 'string', enum: ['allow', 'flag', 'block'] },
        reason: { type: 'string' },
        categories: { type: 'array', items: { type: 'string' } },
      },
    },
  });

  return result;
}

/**
 * Full moderation pipeline: instant client-side check + LLM deep analysis.
 * Returns { decision, reason, categories, instant: boolean }
 *
 * If the instant check blocks, the LLM call is skipped entirely.
 */
export async function runModeration(...textParts) {
  // Step 1: Instant client-side check
  const instant = instantModerationCheck(...textParts);
  if (instant.blocked) {
    return { ...instant, decision: 'block', instant: true };
  }

  // Step 2: LLM deep analysis
  // If the LLM call fails (e.g. integration credits exhausted), gracefully
  // fall back to the instant-only result so publishing/prompts are never blocked.
  try {
    const [title, excerpt, content] = textParts;
    const llmResult = await moderateContent(title, excerpt, content);
    return { ...llmResult, instant: false };
  } catch (e) {
    console.error('LLM moderation unavailable, falling back to instant check:', e);
    return { decision: 'allow', reason: '', categories: [], instant: true };
  }
}

/** Log a moderation decision for review and abuse-pattern tracking. */
export async function logModeration(userEmail, title, content, result, contentType = 'post') {
  try {
    await db.entities.ModerationLog.create({
      user_email: userEmail,
      title: (title || '').substring(0, 200),
      content_preview: (content || '').substring(0, 500),
      decision: result.decision,
      reason: result.reason || '',
      categories: [...(result.categories || []), `type:${contentType}`],
    });
  } catch (e) {
    console.error('Failed to log moderation result:', e);
  }
}