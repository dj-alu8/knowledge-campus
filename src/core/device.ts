/** 由 User-Agent 大略判斷裝置，只用來讓使用者認出自己的登入。無法辨識時留空，不猜測；不保存 User-Agent 原文與 IP。 */
export interface Device { browser?: string; system?: string; kind: 'phone' | 'tablet' | 'computer' }

/** 順序有意義：Edge、Opera 等也自稱 Chrome，Chrome 也自稱 Safari */
const BROWSERS: [RegExp, string][] = [
  [/\bEdg(?:e|A|iOS)?\//, 'Edge'], [/\bOPR\//, 'Opera'], [/SamsungBrowser\//, 'Samsung Internet'], [/\bLine\//, 'LINE'],
  [/\b(?:Firefox|FxiOS)\//, 'Firefox'], [/\b(?:Chrome|CriOS)\//, 'Chrome'], [/Version\/[\d.]+.*Safari\//, 'Safari'],
]
const SYSTEMS: [RegExp, string][] = [
  [/iPhone|iPod/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows NT/, 'Windows'], [/CrOS/, 'ChromeOS'], [/Mac OS X|Macintosh/, 'macOS'], [/Linux/, 'Linux'],
]
const match = (list: [RegExp, string][], ua: string) => list.find(([re]) => re.test(ua))?.[1]

export function describeDevice(ua: string): Device {
  const browser = match(BROWSERS, ua), system = match(SYSTEMS, ua)
  const kind = system === 'iPad' || (system === 'Android' && !/Mobile/.test(ua)) ? 'tablet' : system === 'iPhone' || system === 'Android' ? 'phone' : 'computer'
  return { ...(browser && { browser }), ...(system && { system }), kind }
}
