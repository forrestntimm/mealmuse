// Timer Helper - Parses timer markers from AI responses and creates active timers
// Looks for patterns like "⏱️ SET TIMER: 8 minutes" in text

export interface TimerInfo {
  fullMatch: string; // Full matched text like "⏱️ SET TIMER: 8 minutes"
  duration: number; // Duration in minutes
  label: string; // Description like "pasta" or "chicken"
  index: number; // Position in text
}

/**
 * Extract all timer markers from AI response text
 * Looks for patterns: "⏱️ SET TIMER: X minutes" or "⏱️ SET TIMER: X min"
 */
export function extractTimers(text: string): TimerInfo[] {
  const timers: TimerInfo[] = [];

  console.log('🔍 Extracting timers from text:', text.substring(0, 200));

  // Regex to match timer patterns
  // Matches: "⏱️ SET TIMER: 8 minutes" or "⏱️ SET TIMER: 25 minutes for chicken"
  // Also handles ranges like "8-10 minutes" by capturing the first number
  const timerRegex = /⏱️\s*SET TIMER:\s*(\d+)(?:-\d+)?\s*min(?:utes?)?(?:\s+(?:for\s+)?([^(\n⏱️]+?))?(?:\s*\(|$|\n|⏱️)/gi;

  let match;
  while ((match = timerRegex.exec(text)) !== null) {
    const duration = parseInt(match[1], 10);
    const label = match[2] ? match[2].trim() : '';

    console.log('✅ Found timer:', duration, 'minutes', label ? `for ${label}` : '');

    timers.push({
      fullMatch: match[0],
      duration,
      label,
      index: match.index,
    });
  }

  console.log(`📊 Total timers found: ${timers.length}`);
  return timers;
}

/**
 * Format timer info for display
 */
export function formatTimerLabel(timer: TimerInfo): string {
  const labelText = timer.label ? ` (${timer.label})` : '';
  return `Set ${timer.duration} min timer${labelText}`;
}
