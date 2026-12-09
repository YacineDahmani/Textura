import {
  Type,
  Eraser,
  BarChart2,
  Braces,
  GitCompare,
  Code,
  KeyRound,
  Link,
  Fingerprint,
  Minimize2,
  FileText,
  Database,
  Lock,
  ShieldCheck,
  Clock,
  ArrowLeftRight,
  Hash,
} from 'lucide-react';

export const TOOLS = [
  { id: 'case-converter', name: 'Case Converter', desc: 'UPPER, lower, camel, snake, kebab converter', group: 'Text', icon: Type },
  { id: 'text-cleaner', name: 'Text Cleaner', desc: 'Trim spaces, strip HTML tags, clean text', group: 'Text', icon: Eraser },
  { id: 'text-stats', name: 'Text Stats', desc: 'Characters, words, read times statistics', group: 'Text', icon: BarChart2 },
  { id: 'json-formatter', name: 'JSON Formatter', desc: 'Pretty print, minify, validate JSON strings', group: 'Format', icon: Braces },
  { id: 'diff-viewer', name: 'Diff Viewer', desc: 'Compare and diff lines, words, chars of texts', group: 'Format', icon: GitCompare },
  { id: 'regex-tester', name: 'Regex Tester', desc: 'Test patterns, capture groups, replace matching', group: 'Format', icon: Code },
  { id: 'base64', name: 'Base64 Tool', desc: 'Encode and decode Base64 strings safely', group: 'Encode', icon: KeyRound },
  { id: 'url-encoder', name: 'URL Encoder', desc: 'Encode and decode percent URLs', group: 'Encode', icon: Link },
  { id: 'hash-generator', name: 'Hash Generator', desc: 'Generate SHA256, MD5, SHA512 digests', group: 'Encode', icon: Fingerprint },
  { id: 'minifier', name: 'Code Minifier', desc: 'Minify HTML, CSS, and JavaScript code blocks', group: 'Format', icon: Minimize2 },
  { id: 'markdown-tool', name: 'Markdown Preview', desc: 'Format and render Markdown to HTML preview', group: 'Format', icon: FileText },
  { id: 'xml-yaml-formatter', name: 'XML/YAML Format', desc: 'Format and minify XML and YAML blocks', group: 'Format', icon: Database },
  { id: 'format-converter', name: 'Format Converter', desc: 'Convert between JSON, YAML, TOML, and CSV', group: 'Format', icon: ArrowLeftRight },
  { id: 'timestamp-cron', name: 'Timestamp & Cron', desc: 'Convert Unix/ISO dates and break down cron schedules', group: 'Format', icon: Clock },
  { id: 'password-generator', name: 'Password Gen', desc: 'Generate passwords and evaluate entropy strength', group: 'Encode', icon: Lock },
  { id: 'jwt-inspector', name: 'JWT Inspector', desc: 'Decode JWT header, payload, and expiry locally', group: 'Encode', icon: ShieldCheck },
  { id: 'id-generator', name: 'ID Generator', desc: 'Batch generate UUID v4/v7, ULID, and NanoID', group: 'Encode', icon: Hash },
];

export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((tool) => [tool.id, tool]));

export const TOOL_INDEX_MAP = TOOLS.map((tool) => tool.id);

export const TOOL_GROUPS = ['Text', 'Format', 'Encode'].map((title) => ({
  title,
  tools: TOOLS.filter((tool) => tool.group === title),
}));
