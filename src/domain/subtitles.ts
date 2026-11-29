export type Subtitle = { start: number; end: number; text: string };

const timing = /^(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})\s+-->\s+(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})(?:\s|$)/;
const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', lrm: '', rlm: '' };

export function parseSubtitles(source: string): Subtitle[] {
  const lines = source.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
  const subtitles: Subtitle[] = [];
  let current: { start: number; end: number; lines: string[] } | undefined;
  function finish() {
    if (!current) return;
    const text = current.lines.join('\n')
      .replace(/<\/?(?:b|i|u|c|v|lang|ruby|rt)(?:[ .][^<>]*)?>|<\d[\d:.,]*>/gi, '')
      .replace(/&(amp|lt|gt|quot|apos|nbsp|lrm|rlm);/g, (_, name: string) => entities[name])
      .trim();
    if (current.end > current.start && text) subtitles.push({ start: current.start, end: current.end, text });
    current = undefined;
  }
  const time = (hour: string, minute: string, second: string, fraction: string) =>
    ((Number(hour || 0) * 60 + Number(minute)) * 60 + Number(second)) * 1000 + Number(fraction);
  for (const line of lines) {
    const stamp = timing.exec(line.trim());
    if (stamp) {
      finish();
      current = {
        start: time(stamp[1], stamp[2], stamp[3], stamp[4]),
        end: time(stamp[5], stamp[6], stamp[7], stamp[8]),
        lines: []
      };
    } else if (!line.trim()) finish();
    else current?.lines.push(line);
  }
  finish();
  return subtitles.sort((a, b) => a.start - b.start);
}

export function subtitleTime(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}

export function alignedSubtitles(cue: Subtitle, translations: Subtitle[]) {
  return translations.filter(part => Math.min(part.end, cue.end) - Math.max(part.start, cue.start) > 0)
    .map(part => part.text).join('\n');
}
