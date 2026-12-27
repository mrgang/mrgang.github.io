import { calculate } from './calculators';
import type { ToolDefinition } from '../data/tools';

export interface ToolResult {
  output: string;
  message?: string;
  details?: string;
  filename?: string;
  blob?: Blob;
  imageUrl?: string;
}

export interface ToolControl {
  key: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'number';
  options?: Array<{ value: string; label: string }>;
}

const controls: Record<string, ToolControl[]> = {
  'json-format': [
    {
      key: 'mode',
      label: '处理方式',
      options: [
        { value: 'format', label: '格式化' },
        { value: 'minify', label: '压缩' },
        { value: 'sort', label: '按键排序' },
        { value: 'tree', label: '树形查看' },
      ],
    },
    {
      key: 'indent',
      label: '缩进',
      options: [
        { value: '2', label: '2 空格' },
        { value: '4', label: '4 空格' },
      ],
    },
  ],
  'json-to-yaml': [{
    key: 'mode',
    label: '转换方向',
    options: [
      { value: 'json-yaml', label: 'JSON 转 YAML' },
      { value: 'yaml-json', label: 'YAML 转 JSON' },
    ],
  }],
  'url-codec': [{
    key: 'mode',
    label: '处理方式',
    options: [
      { value: 'encode', label: '编码' },
      { value: 'decode', label: '解码' },
    ],
  }],
  base64: [{
    key: 'mode',
    label: '处理方式',
    options: [
      { value: 'encode', label: '文本转 Base64' },
      { value: 'decode', label: 'Base64 转文本' },
    ],
  }],
  'html-escape': [{
    key: 'mode',
    label: '处理方式',
    options: [
      { value: 'escape', label: '转义' },
      { value: 'unescape', label: '还原' },
    ],
  }],
  regex: [
    { key: 'pattern', label: '正则表达式', placeholder: '例如：\\d+' },
    { key: 'flags', label: '标志', placeholder: '例如：gi' },
  ],
  'ascii-code': [{
    key: 'mode',
    label: '处理方式',
    options: [
      { value: 'encode', label: '文本转码点' },
      { value: 'decode', label: '码点转文本' },
    ],
  }],
  jsonpath: [{ key: 'query', label: 'JSONPath', placeholder: '$.items[*].name' }],
  'http-reference': [{ key: 'query', label: '状态码', placeholder: '留空显示常见状态码' }],
  'http-headers': [{ key: 'query', label: '请求头名称', placeholder: '留空显示常见请求头' }],
  'http-methods': [{ key: 'query', label: 'HTTP 方法', placeholder: '留空显示常见方法' }],
  'android-manifest': [{ key: 'query', label: '元素或属性', placeholder: '留空显示常见元素' }],
  'port-reference': [{ key: 'query', label: '端口号', placeholder: '留空显示常见端口' }],
  'country-code': [{ key: 'query', label: '国家 / 区号', placeholder: '例如：CN 或 86' }],
  hash: [{
    key: 'algorithm',
    label: '算法',
    options: [
      { value: 'SHA-256', label: 'SHA-256' },
      { value: 'SHA-384', label: 'SHA-384' },
      { value: 'SHA-512', label: 'SHA-512' },
      { value: 'SHA-1', label: 'SHA-1（兼容用途）' },
    ],
  }],
  uuid: [{ key: 'count', label: '生成数量', type: 'number', placeholder: '1' }],
  lorem: [{ key: 'paragraphs', label: '段落数', type: 'number', placeholder: '3' }],
  password: [{ key: 'length', label: '密码长度', type: 'number', placeholder: '20' }],
  'simplified-traditional': [{
    key: 'mode',
    label: '转换方向',
    options: [
      { value: 'to-traditional', label: '简体转繁体' },
      { value: 'to-simplified', label: '繁体转简体' },
    ],
  }],
  'text-case': [{
    key: 'mode',
    label: '转换方式',
    options: [
      { value: 'upper', label: '大写' },
      { value: 'lower', label: '小写' },
      { value: 'title', label: '标题式' },
      { value: 'camel', label: '驼峰命名' },
      { value: 'snake', label: '下划线命名' },
    ],
  }],
  unicode: [{
    key: 'mode',
    label: '处理方式',
    options: [
      { value: 'encode', label: '转 Unicode' },
      { value: 'decode', label: 'Unicode 转文本' },
    ],
  }],
  'hex-string': [{
    key: 'mode',
    label: '处理方式',
    options: [
      { value: 'encode', label: '文本转十六进制' },
      { value: 'decode', label: '十六进制转文本' },
    ],
  }],
  'image-compress': [{
    key: 'quality',
    label: '压缩质量 (0.1–1)',
    type: 'number',
    placeholder: '0.82',
  }],
  'image-resize': [
    { key: 'width', label: '宽度 (px)', type: 'number', placeholder: '保持比例可留空' },
    { key: 'height', label: '高度 (px)', type: 'number', placeholder: '保持比例可留空' },
  ],
  'image-convert': [{
    key: 'format',
    label: '输出格式',
    options: [
      { value: 'image/webp', label: 'WebP' },
      { value: 'image/jpeg', label: 'JPEG' },
      { value: 'image/png', label: 'PNG' },
    ],
  }],
  'calendar': [],
};

export function getToolControls(id: string): ToolControl[] {
  return controls[id] ?? [];
}

export function getDefaultToolOptions(id: string): Record<string, string> {
  const defaults: Record<string, string> = {};
  for (const control of getToolControls(id)) {
    const firstOption = control.options?.[0];
    if (firstOption) defaults[control.key] = firstOption.value;
  }
  return defaults;
}

const decoder = new TextDecoder();
const encoder = new TextEncoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value.replace(/\s+/g, ''));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJson);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, child]) => [key, sortJson(child)]),
    );
  }
  return value;
}

function inferType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) {
    const types = [...new Set(value.map(inferType))];
    return `${types.length ? types.join(' | ') : 'unknown'}[]`;
  }
  if (typeof value === 'object') {
    return `{ ${Object.entries(value as Record<string, unknown>)
      .map(([key, child]) => `${/^[$A-Z_][\w$]*$/i.test(key) ? key : JSON.stringify(key)}: ${inferType(child)};`)
      .join(' ')} }`;
  }
  if (typeof value === 'string') return 'string';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  return 'unknown';
}

function prettyXml(source: string): string {
  const document = new DOMParser().parseFromString(source, 'application/xml');
  if (document.querySelector('parsererror')) throw new Error('XML 语法无效，请检查标签是否闭合。');
  const compact = new XMLSerializer().serializeToString(document);
  const tokens = compact.replace(/>\s*</g, '><').replace(/(<\/?[^>]+>)/g, '\n$1\n').split('\n').filter(Boolean);
  let depth = 0;
  return tokens
    .map((token) => {
      if (/^<\//.test(token)) depth = Math.max(depth - 1, 0);
      const line = `${'  '.repeat(depth)}${token.trim()}`;
      if (/^<[^!?/][^>]*[^/]?>$/.test(token) && !token.includes('</')) depth += 1;
      return line;
    })
    .join('\n');
}

function parseCron(expression: string): string {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== 5) throw new Error('请输入标准五段式 Cron：分 时 日 月 周。');
  const names = ['分钟', '小时', '日', '月', '星期'];
  const ranges = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
  fields.forEach((value, index) => {
    if (!/^[\d*/?,\-]+$/.test(value)) throw new Error(`${names[index]}字段含有不支持的字符。`);
    const numbers = value.match(/\d+/g)?.map(Number) ?? [];
    if (numbers.some((number) => number < ranges[index][0] || number > ranges[index][1])) {
      throw new Error(`${names[index]}字段超出允许范围 ${ranges[index][0]}–${ranges[index][1]}。`);
    }
  });
  return fields.map((value, index) => `${names[index]}：${value}`).join('\n');
}

function splitSqlValues(source: string): string[] {
  const values: string[] = [];
  let current = '';
  let quote = '';
  let depth = 0;
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (quote) {
      current += character;
      if (character === quote && source[index + 1] === quote) current += source[++index];
      else if (character === quote) quote = '';
    } else if (character === "'" || character === '"' || character === '`') {
      quote = character;
      current += character;
    } else if (character === '(') {
      depth++;
      current += character;
    } else if (character === ')') {
      depth--;
      current += character;
    } else if (character === ',' && depth === 0) {
      values.push(current.trim());
      current = '';
    } else {
      current += character;
    }
  }
  if (current.trim()) values.push(current.trim());
  return values;
}

function extractSqlTuples(source: string): string[] {
  const tuples: string[] = [];
  let quote = '';
  let depth = 0;
  let start = -1;
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (quote) {
      if (character === quote && source[index + 1] === quote) index++;
      else if (character === quote) quote = '';
    } else if (character === "'" || character === '"') {
      quote = character;
    } else if (character === '(') {
      if (depth === 0) start = index + 1;
      depth++;
    } else if (character === ')') {
      depth--;
      if (depth === 0 && start >= 0) tuples.push(source.slice(start, index));
    }
  }
  if (quote || depth !== 0 || tuples.length === 0) throw new Error('未找到有效的 SQL VALUES 记录。');
  return tuples;
}

function parseSqlValue(value: string): unknown {
  const trimmed = value.trim();
  if (/^null$/i.test(trimmed)) return null;
  if (/^(true|false)$/i.test(trimmed)) return trimmed.toLocaleLowerCase() === 'true';
  if (/^'(?:[^']|'')*'$/.test(trimmed)) return trimmed.slice(1, -1).replace(/''/g, "'");
  if (/^"(?:[^"]|"")*"$/.test(trimmed)) return trimmed.slice(1, -1).replace(/""/g, '"');
  if (/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed)) return Number(trimmed);
  return trimmed;
}

function sqlInsertToJson(source: string): unknown[] {
  const match = source.match(/insert\s+into\s+(?:`[^`]+`|"[^"]+"|[\w.]+)\s*(?:\(([^)]*)\))?\s*values\s*([\s\S]*);?\s*$/i);
  if (!match) throw new Error('目前只解析 INSERT INTO … VALUES (…) 形式的 SQL。');
  const columns = match[1]
    ? splitSqlValues(match[1]).map((column) => column.trim().replace(/^[`"]|[`"]$/g, ''))
    : [];
  return extractSqlTuples(match[2]).map((tuple) => {
    const values = splitSqlValues(tuple).map(parseSqlValue);
    const keys = columns.length ? columns : values.map((_value, index) => `column${index + 1}`);
    if (keys.length !== values.length) throw new Error('字段数量与 VALUES 中的值数量不一致。');
    return Object.fromEntries(keys.map((key, index) => [key, values[index]]));
  });
}

function sqlCreateToColumns(source: string): object[] {
  const match = source.match(/create\s+table[\s\S]*?\(([\s\S]*)\)\s*;?\s*$/i);
  if (!match) throw new Error('请输入 CREATE TABLE 语句。');
  const columns = splitSqlValues(match[1]).flatMap((line) => {
    const column = line.match(/^\s*(?:`([^`]+)`|"([^"]+)"|([\w-]+))\s+([\w]+(?:\s*\([^)]*\))?)/);
    if (!column || /^(primary|unique|key|index|constraint|foreign|check)$/i.test(column[1] ?? column[2] ?? column[3])) return [];
    const name = column[1] ?? column[2] ?? column[3];
    return [{ field: name, title: name, sort: true, type: column[4].trim() }];
  });
  if (columns.length === 0) throw new Error('没有识别到字段定义。');
  return columns;
}

function jsonPathQuery(source: unknown, path: string): unknown[] {
  const parts = path.trim().replace(/^\$\.?/, '')
    .replace(/\[(\d+)\]/g, '.$1')
    .replace(/\[\*\]/g, '.*')
    .replace(/\['([^']+)'\]|\["([^"]+)"\]/g, '.$1$2')
    .split('.')
    .filter(Boolean);
  let current: unknown[] = [source];
  for (const part of parts) {
    current = current.flatMap((item) => {
      if (part === '*') {
        return Array.isArray(item) ? item : item && typeof item === 'object' ? Object.values(item) : [];
      }
      if (Array.isArray(item) && /^\d+$/.test(part)) return item[Number(part)] === undefined ? [] : [item[Number(part)]];
      if (item && typeof item === 'object' && part in item) return [(item as Record<string, unknown>)[part]];
      return [];
    });
  }
  return current;
}

function jsonSchema(value: unknown): object {
  if (value === null) return { type: 'null' };
  if (Array.isArray(value)) {
    const itemTypes = [...new Set(value.map((item) => JSON.stringify(jsonSchema(item))))];
    return {
      type: 'array',
      items: itemTypes.length === 1 ? JSON.parse(itemTypes[0]) : { anyOf: itemTypes.map((item) => JSON.parse(item)) },
    };
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    return {
      type: 'object',
      properties: Object.fromEntries(entries.map(([key, child]) => [key, jsonSchema(child)])),
      required: entries.map(([key]) => key),
      additionalProperties: false,
    };
  }
  return { type: typeof value === 'number' ? 'number' : typeof value };
}

function parseHexColor(value: string): [number, number, number] {
  const input = value.trim();
  const short = input.match(/^#([0-9a-f]{3})$/i);
  const full = input.match(/^#?([0-9a-f]{6})$/i);
  const rgb = input.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (short) return [...short[1]].map((digit) => parseInt(digit + digit, 16)) as [number, number, number];
  if (full) {
    const color = full[1];
    return [parseInt(color.slice(0, 2), 16), parseInt(color.slice(2, 4), 16), parseInt(color.slice(4, 6), 16)];
  }
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  throw new Error('请输入 #RGB、#RRGGBB 或 rgb(r, g, b) 格式。');
}

function colorResult(source: string): string {
  const [red, green, blue] = parseHexColor(source);
  const [r, g, b] = [red, green, blue].map((value) => value / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  let hue = 0;
  let saturation = 0;
  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
  }
  hue = Math.round(((hue * 60 + 360) % 360));
  return `HEX: #${[red, green, blue].map((value) => value.toString(16).padStart(2, '0')).join('').toUpperCase()}\nRGB: rgb(${red}, ${green}, ${blue})\nHSL: hsl(${hue}, ${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%)`;
}

function textDiff(leftText: string, rightText: string): string {
  const left = leftText.split('\n');
  const right = rightText.split('\n');
  if (left.length * right.length > 90000) throw new Error('文本过长，当前比较器最多处理约 300 行 × 300 行。');
  const rows = left.length + 1;
  const cols = right.length + 1;
  const table = Array.from({ length: rows }, () => new Uint16Array(cols));
  for (let i = left.length - 1; i >= 0; i--) {
    for (let j = right.length - 1; j >= 0; j--) {
      table[i][j] = left[i] === right[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const diff: string[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length || j < right.length) {
    if (i < left.length && j < right.length && left[i] === right[j]) {
      diff.push(`  ${left[i++]}`);
      j++;
    } else if (j < right.length && (i === left.length || table[i][j + 1] >= table[i + 1][j])) {
      diff.push(`+ ${right[j++]}`);
    } else {
      diff.push(`- ${left[i++]}`);
    }
  }
  return diff.join('\n');
}

async function formatWithPrettier(source: string, parser: 'babel' | 'html' | 'css'): Promise<string> {
  const prettier = await import('prettier/standalone');
  const plugin = parser === 'babel'
    ? await import('prettier/plugins/babel')
    : parser === 'html'
      ? await import('prettier/plugins/html')
      : await import('prettier/plugins/postcss');
  return prettier.format(source, {
    parser,
    plugins: [plugin],
    semi: true,
    singleQuote: true,
    tabWidth: 2,
  });
}

function fileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('读取文件失败。'));
    reader.readAsDataURL(file);
  });
}

async function processImage(
  file: File,
  outputType: string,
  qualityInput: string | boolean | undefined,
  widthInput?: string | boolean,
  heightInput?: string | boolean,
): Promise<ToolResult> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('请选择 JPEG、PNG 或 WebP 图片。');
  }
  const quality = Number(qualityInput || 0.82);
  if (!Number.isFinite(quality) || quality < 0.1 || quality > 1) throw new Error('压缩质量请输入 0.1 到 1。');
  const bitmap = await createImageBitmap(file);
  if (bitmap.width * bitmap.height > 40000000) {
    bitmap.close();
    throw new Error('图片超过 4000 万像素，当前设备不处理以避免内存占用过高。');
  }
  const hasWidth = widthInput !== undefined && String(widthInput).trim() !== '';
  const hasHeight = heightInput !== undefined && String(heightInput).trim() !== '';
  const requestedWidth = hasWidth ? Number(widthInput) : 0;
  const requestedHeight = hasHeight ? Number(heightInput) : 0;
  if ((hasWidth && (!Number.isInteger(requestedWidth) || requestedWidth < 1))
    || (hasHeight && (!Number.isInteger(requestedHeight) || requestedHeight < 1))) {
    bitmap.close();
    throw new Error('输出宽高必须是大于 0 的整数。');
  }
  if ([requestedWidth, requestedHeight].some((value) => value < 0 || value > 10000)) {
    bitmap.close();
    throw new Error('输出宽高需在 1 到 10000 像素之间。');
  }
  let width = requestedWidth || bitmap.width;
  let height = requestedHeight || bitmap.height;
  if (requestedWidth && !requestedHeight) height = Math.round(bitmap.height * requestedWidth / bitmap.width);
  if (requestedHeight && !requestedWidth) width = Math.round(bitmap.width * requestedHeight / bitmap.height);
  if (width < 1 || height < 1) {
    bitmap.close();
    throw new Error('输出宽高必须大于 0。');
  }
  if (width * height > 40000000) {
    bitmap.close();
    throw new Error('输出超过 4000 万像素，当前设备不处理以避免内存占用过高。');
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('当前浏览器无法创建图片画布。');
  }
  if (outputType === 'image/jpeg') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => result ? resolve(result) : reject(new Error('图片编码失败。')), outputType, quality);
  });
  if (blob.type !== outputType) throw new Error(`当前浏览器不支持输出 ${outputType} 格式。`);
  const extension = outputType === 'image/jpeg' ? 'jpg' : outputType.slice('image/'.length);
  return {
    output: `处理完成：${canvas.width} × ${canvas.height}\n原始大小：${file.size.toLocaleString()} 字节\n输出大小：${blob.size.toLocaleString()} 字节\n大小变化：${((blob.size / Math.max(1, file.size) - 1) * 100).toFixed(1)}%`,
    details: outputType,
    blob,
    filename: `${file.name.replace(/\.[^.]+$/, '')}-processed.${extension}`,
  };
}

export async function convertToolInput(
  tool: ToolDefinition | undefined,
  source: string,
  options: Record<string, string | boolean>,
  file?: File,
): Promise<ToolResult> {
  if (!tool) throw new Error('找不到这个工具。');
  const mode = String(options.mode ?? '');
  switch (tool.id) {
    case 'json-format': {
      const parsed = JSON.parse(source) as unknown;
      if (mode === 'sort') return { output: JSON.stringify(sortJson(parsed), null, Number(options.indent ?? 2)) };
      return {
        output: mode === 'minify'
          ? JSON.stringify(parsed)
          : JSON.stringify(parsed, null, Number(options.indent ?? 2)),
      };
    }
    case 'json-to-yaml': {
      const yaml = await import('yaml');
      if (mode === 'yaml-json') return { output: JSON.stringify(yaml.parse(source), null, 2) };
      return { output: yaml.stringify(JSON.parse(source)) };
    }
    case 'json-to-typescript':
      return { output: `export type Root = ${inferType(JSON.parse(source))};` };
    case 'sql-to-json':
      return { output: JSON.stringify(sqlInsertToJson(source), null, 2) };
    case 'sql-to-layui':
      return { output: JSON.stringify(sqlCreateToColumns(source), null, 2) };
    case 'ascii-code': {
      if (mode === 'decode') {
        const codePoints = source.trim().split(/[\s,]+/).filter(Boolean).map((token) => {
          const value = Number(/^0x/i.test(token) ? parseInt(token.slice(2), 16) : token);
          if (!Number.isInteger(value) || value < 0 || value > 0x10ffff) throw new Error(`无效的 Unicode 码点：${token}`);
          return value;
        });
        return { output: String.fromCodePoint(...codePoints) };
      }
      return { output: [...source].map((character) => {
        const codePoint = character.codePointAt(0)!;
        return `${character}\t${codePoint}\tU+${codePoint.toString(16).toUpperCase()}`;
      }).join('\n') };
    }
    case 'ipv4-mapped-ipv6': {
      const octets = source.trim().split('.').map(Number);
      if (octets.length !== 4 || octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
        throw new Error('请输入有效的 IPv4 地址。');
      }
      const [a, b, c, d] = octets;
      return { output: `::ffff:${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}` };
    }
    case 'json-schema':
      return { output: JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...jsonSchema(JSON.parse(source)) }, null, 2) };
    case 'jsonpath': {
      const values = jsonPathQuery(JSON.parse(source), String(options.query ?? '$'));
      return { output: JSON.stringify(values, null, 2), details: `匹配 ${values.length} 项` };
    }
    case 'text-diff':
      return { output: textDiff(source, String(options.compareText ?? '')) };
    case 'url-codec':
      return { output: mode === 'decode' ? decodeURIComponent(source.replace(/\+/g, '%20')) : encodeURIComponent(source) };
    case 'base64':
      return { output: mode === 'decode' ? decoder.decode(base64ToBytes(source)) : bytesToBase64(encoder.encode(source)) };
    case 'html-escape':
      return {
        output: mode === 'unescape'
          ? source.replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" })[entity] ?? entity)
          : source.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character),
      };
    case 'jwt-decode': {
      const sections = source.trim().split('.');
      if (sections.length !== 3) throw new Error('JWT 需要包含 header、payload 和 signature 三段。');
      const decodePart = (part: string) => JSON.stringify(JSON.parse(decoder.decode(base64ToBytes(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')))), null, 2);
      return { output: `Header\n${decodePart(sections[0])}\n\nPayload\n${decodePart(sections[1])}\n\n签名未验证。` };
    }
    case 'hash': {
      if (!crypto.subtle) throw new Error('当前页面需要 HTTPS 才能使用浏览器加密 API。');
      const algorithm = String(options.algorithm ?? 'SHA-256');
      const hash = await crypto.subtle.digest(algorithm, encoder.encode(source));
      return { output: [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, '0')).join(''), details: algorithm };
    }
    case 'uuid': {
      const count = Math.min(100, Math.max(1, Number(options.count ?? 1)));
      return { output: Array.from({ length: count }, () => crypto.randomUUID()).join('\n') };
    }
    case 'number-base': {
      const parsed = BigInt(source.trim());
      return { output: `二进制：${parsed.toString(2)}\n八进制：${parsed.toString(8)}\n十进制：${parsed.toString(10)}\n十六进制：${parsed.toString(16).toUpperCase()}` };
    }
    case 'timestamp': {
      const raw = Number(source.trim());
      if (!Number.isFinite(raw)) throw new Error('请输入有效的秒或毫秒时间戳。');
      const date = new Date(Math.abs(raw) < 1e11 ? raw * 1000 : raw);
      if (Number.isNaN(date.getTime())) throw new Error('时间戳超出有效范围。');
      return { output: `ISO 8601：${date.toISOString()}\n本地时间：${date.toLocaleString('zh-CN')}\nUnix 秒：${Math.floor(date.getTime() / 1000)}\nUnix 毫秒：${date.getTime()}` };
    }
    case 'cron':
      return { output: parseCron(source) };
    case 'regex': {
      const pattern = String(options.pattern ?? '');
      let expression: RegExp;
      try {
        expression = new RegExp(pattern, String(options.flags ?? 'g'));
      } catch {
        throw new Error('正则表达式或标志无效。');
      }
      const matches = [...source.matchAll(expression)].map((match, index) => ({
        index: match.index,
        match: match[0],
        groups: match.slice(1),
        namedGroups: match.groups ?? {},
        number: index + 1,
      }));
      return { output: JSON.stringify(matches, null, 2), details: `匹配 ${matches.length} 项` };
    }
    case 'markdown': {
      const [{ marked }, { default: DOMPurify }] = await Promise.all([
        import('marked'),
        import('dompurify'),
      ]);
      const html = await marked.parse(source, { breaks: true, gfm: true });
      return { output: DOMPurify.sanitize(html) };
    }
    case 'qr': {
      if (!source.trim()) throw new Error('请输入要生成二维码的内容。');
      const QRCode = await import('qrcode');
      const imageUrl = await QRCode.toDataURL(source, { width: 320, margin: 2, errorCorrectionLevel: 'M' });
      return { output: '二维码已生成，可下载 PNG 图片。', imageUrl, blob: await (await fetch(imageUrl)).blob(), filename: 'qrcode.png' };
    }
    case 'color':
      return { output: colorResult(source) };
    case 'html-format':
      return { output: await formatWithPrettier(source, /<[^>]+>/.test(source) ? 'html' : 'babel') };
    case 'css-format':
      return { output: await formatWithPrettier(source, 'css') };
    case 'xml-format':
      return { output: prettyXml(source) };
    case 'sql-format':
      return {
        output: (await import('sql-formatter')).format(source, {
          language: String(options.dialect ?? 'sql') as 'sql',
        }),
      };
    case 'unicode':
      return { output: mode === 'decode'
        ? source.replace(/\\u\{([0-9a-f]{1,6})\}|\\u([0-9a-f]{4})/gi, (_all, codePoint: string, codeUnit: string) => String.fromCodePoint(parseInt(codePoint ?? codeUnit, 16)))
        : [...source].map((character) => `\\u{${character.codePointAt(0)!.toString(16)}}`).join('') };
    case 'hex-string': {
      if (mode === 'decode') {
        const hex = source.replace(/[\s,]/g, '');
        if (hex.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(hex)) throw new Error('请输入偶数长度的十六进制字节。');
        return { output: decoder.decode(Uint8Array.from(hex.match(/../g)?.map((pair) => parseInt(pair, 16)) ?? [])) };
      }
      return { output: [...encoder.encode(source)].map((byte) => byte.toString(16).padStart(2, '0')).join(' ') };
    }
    case 'lorem': {
      const count = Math.min(30, Math.max(1, Number(options.paragraphs ?? 3)));
      const paragraph = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer sed justo vel arcu commodo viverra.';
      return { output: Array.from({ length: count }, () => paragraph).join('\n\n') };
    }
    case 'password': {
      const length = Math.min(128, Math.max(8, Number(options.length ?? 20)));
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*+-_=';
      const limit = Math.floor(256 / alphabet.length) * alphabet.length;
      const result: string[] = [];
      while (result.length < length) {
        const bytes = crypto.getRandomValues(new Uint8Array(length - result.length + 8));
        for (const byte of bytes) {
          if (byte < limit) result.push(alphabet[byte % alphabet.length]);
          if (result.length === length) break;
        }
      }
      return { output: result.join('') };
    }
    case 'text-case': {
      if (mode === 'upper') return { output: source.toLocaleUpperCase() };
      if (mode === 'lower') return { output: source.toLocaleLowerCase() };
      if (mode === 'title') return { output: source.toLocaleLowerCase().replace(/\b\p{L}/gu, (character) => character.toLocaleUpperCase()) };
      const words = source.trim().split(/[\s_-]+/).filter(Boolean);
      return { output: mode === 'camel'
        ? words.map((word, index) => index ? word[0].toLocaleUpperCase() + word.slice(1) : word.toLocaleLowerCase()).join('')
        : words.map((word) => word.toLocaleLowerCase()).join('_') };
    }
    case 'text-info':
      return { output: `字符数：${[...source].length}\nUTF-16 长度：${source.length}\n行数：${source ? source.split(/\r\n|\r|\n/).length : 0}\nUTF-8 字节数：${encoder.encode(source).length}\n单词数：${source.trim() ? source.trim().split(/\s+/).length : 0}` };
    case 'simplified-traditional': {
      const OpenCC = (await import('opencc-js')).default;
      const converter = OpenCC.Converter({
        from: options.mode === 'to-simplified' ? 'tw' : 'cn',
        to: options.mode === 'to-simplified' ? 'cn' : 'tw',
      });
      return { output: converter(source) };
    }
    case 'image-compress':
    case 'image-resize':
    case 'image-convert': {
      if (!file) throw new Error('请先选择图片文件。');
      if (tool.id === 'image-resize' && !options.width && !options.height) {
        throw new Error('请填写目标宽度或高度。');
      }
      const outputType = tool.id === 'image-compress'
        ? 'image/webp'
        : tool.id === 'image-resize'
          ? file.type
          : String(options.format ?? 'image/webp');
      return processImage(
        file,
        outputType,
        options.quality,
        tool.id === 'image-resize' ? options.width : undefined,
        tool.id === 'image-resize' ? options.height : undefined,
      );
    }
    case 'image-exif': {
      if (!file) throw new Error('请先选择图片文件。');
      const exifr = await import('exifr');
      const metadata = await exifr.parse(file, { tiff: true, exif: true, gps: true, iptc: true, icc: false });
      const detail = metadata ? Object.fromEntries(Object.entries(metadata).filter(([key]) => !key.startsWith('_'))) : {};
      return { output: JSON.stringify({ name: file.name, type: file.type, size: file.size, ...(await createImageBitmap(file).then((bitmap) => { const dimensions = { width: bitmap.width, height: bitmap.height }; bitmap.close(); return dimensions; })), exif: detail }, null, 2) };
    }
    case 'image-base64':
      if (file) return { output: await fileAsDataUrl(file), details: 'Data URL' };
      if (/^data:[^;]+;base64,/i.test(source)) {
        const [header, encoded] = source.split(',', 2);
        const bytes = base64ToBytes(encoded);
        const buffer = new ArrayBuffer(bytes.byteLength);
        new Uint8Array(buffer).set(bytes);
        const blob = new Blob([buffer], { type: header.slice(5, header.indexOf(';')) });
        return { output: `已解码 ${blob.size.toLocaleString()} 字节`, blob, filename: 'decoded-image' };
      }
      throw new Error('请选择图片文件，或输入以 data:image/ 开头的 Base64 Data URL。');
    case 'lottie-viewer': {
      const content = file ? await file.text() : source;
      const data = JSON.parse(content) as { v?: string; fr?: number; ip?: number; op?: number; w?: number; h?: number; layers?: unknown[] };
      if (!Array.isArray(data.layers)) throw new Error('这不是有效的 Lottie 动画 JSON。');
      return { output: JSON.stringify(data), details: `${data.w ?? '?'} × ${data.h ?? '?'} · ${data.layers.length} 个图层 · Lottie ${data.v ?? ''}` };
    }
    case 'http-reference':
      return { output: httpStatus(String(options.query ?? source).trim()) };
    case 'http-headers':
      return { output: httpHeaderReference(String(options.query ?? source).trim()) };
    case 'http-methods':
      return { output: httpMethodReference(String(options.query ?? source).trim()) };
    case 'android-manifest':
      return { output: androidManifestReference(String(options.query ?? source).trim()) };
    case 'port-reference':
      return { output: portDescription(String(options.query ?? source).trim()) };
    case 'public-dns':
      return { output: publicDnsReference() };
    case 'country-code':
      return { output: countryReference(String(options.query ?? source).trim()) };
    case 'calendar': {
      const date = source ? new Date(source) : new Date();
      if (Number.isNaN(date.getTime())) throw new Error('请输入有效日期，例如 2026-12-27。');
      const lunar = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { dateStyle: 'long' }).format(date);
      return { output: `公历：${date.toLocaleDateString('zh-CN', { dateStyle: 'full' })}\n农历：${lunar}\nISO：${date.toISOString()}\n星期：${new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(date)}` };
    }
    case 'currency-uppercase':
      return { output: calculate(tool.id, { taxAmount: source || options.taxAmount || '' }) };
    default:
      if (tool.kind === 'calculator') return { output: calculate(tool.id, options) };
      throw new Error('该工具尚未实现。');
  }
}

function httpStatus(value: string): string {
  const status: Record<string, string> = {
    '200': 'OK：请求成功。',
    '201': 'Created：资源已创建。',
    '204': 'No Content：请求成功，无响应正文。',
    '301': 'Moved Permanently：资源已永久移动。',
    '302': 'Found：资源临时重定向。',
    '304': 'Not Modified：资源未修改，可使用缓存。',
    '400': 'Bad Request：请求格式或参数无效。',
    '401': 'Unauthorized：需要身份认证。',
    '403': 'Forbidden：服务器拒绝访问。',
    '404': 'Not Found：资源不存在。',
    '409': 'Conflict：请求与资源当前状态冲突。',
    '422': 'Unprocessable Content：语义校验失败。',
    '429': 'Too Many Requests：请求过于频繁。',
    '500': 'Internal Server Error：服务器内部错误。',
    '502': 'Bad Gateway：上游服务器响应无效。',
    '503': 'Service Unavailable：服务暂不可用。',
    '504': 'Gateway Timeout：上游服务器超时。',
  };
  if (!value) return Object.entries(status).map(([code, description]) => `${code}  ${description}`).join('\n');
  return status[value] ?? '暂未收录该状态码，请按官方 HTTP 规范核对。';
}

function portDescription(value: string): string {
  const ports: Record<string, string> = {
    '20': 'FTP 数据传输', '21': 'FTP 控制连接', '22': 'SSH', '23': 'Telnet（不加密）',
    '25': 'SMTP 邮件传输', '53': 'DNS', '67': 'DHCP 服务端', '68': 'DHCP 客户端',
    '80': 'HTTP', '110': 'POP3', '123': 'NTP 时间同步', '143': 'IMAP',
    '161': 'SNMP', '389': 'LDAP', '443': 'HTTPS', '445': 'SMB',
    '465': 'SMTP over TLS', '587': 'SMTP Submission', '993': 'IMAPS',
    '995': 'POP3S', '1433': 'Microsoft SQL Server', '1521': 'Oracle Database',
    '3306': 'MySQL', '3389': 'Remote Desktop Protocol', '5432': 'PostgreSQL',
    '5672': 'AMQP', '6379': 'Redis', '8080': '常见 HTTP 替代端口',
    '8443': '常见 HTTPS 替代端口', '27017': 'MongoDB',
  };
  if (!value) return Object.entries(ports).map(([port, name]) => `${port}  ${name}`).join('\n');
  return ports[value] ?? '暂未收录该端口。端口用途可由部署者自定义，并非固定绑定服务。';
}

const httpHeaders: Record<string, string> = {
  Accept: '客户端可处理的媒体类型。',
  'Accept-Encoding': '客户端支持的内容压缩编码。',
  Authorization: '认证凭据，注意避免记录或公开。',
  'Cache-Control': '缓存策略指令。',
  Connection: '连接管理语义；HTTP/2 中不应使用。',
  'Content-Length': '消息正文长度（字节）。',
  'Content-Type': '消息正文的媒体类型。',
  Cookie: '请求携带的站点 Cookie。',
  Host: '目标主机名和可选端口。',
  Origin: '跨源请求的来源。',
  Referer: '引发请求的来源页面。',
  'User-Agent': '客户端软件标识。',
  'X-Content-Type-Options': '常见值 nosniff，用于禁用 MIME 嗅探。',
  'Access-Control-Allow-Origin': '响应允许访问资源的来源。',
  ETag: '资源版本标识，可用于条件请求。',
  Location: '重定向或新建资源的位置。',
  'Set-Cookie': '设置浏览器 Cookie 的响应头。',
  'Strict-Transport-Security': '要求浏览器后续通过 HTTPS 访问。',
};

function httpHeaderReference(value: string): string {
  const entries = Object.entries(httpHeaders);
  if (!value) return entries.map(([name, description]) => `${name}  ${description}`).join('\n');
  const match = entries.find(([name]) => name.toLocaleLowerCase() === value.toLocaleLowerCase());
  return match ? `${match[0]}\n${match[1]}` : '暂未收录该字段，请核对 HTTP 规范。';
}

const httpMethods: Record<string, string> = {
  GET: '获取资源。安全且幂等；通常不带请求正文。',
  HEAD: '与 GET 类似，但只返回响应头。',
  POST: '提交数据或触发处理。通常不保证幂等。',
  PUT: '创建或整体替换目标资源；按规范应幂等。',
  PATCH: '对目标资源执行部分修改。',
  DELETE: '删除目标资源；按规范应幂等。',
  OPTIONS: '查询目标资源支持的通信选项。',
  TRACE: '诊断环回请求；生产服务通常会禁用。',
  CONNECT: '建立到目标服务器的隧道。',
};

function httpMethodReference(value: string): string {
  if (!value) return Object.entries(httpMethods).map(([method, description]) => `${method}  ${description}`).join('\n');
  const description = httpMethods[value.toUpperCase()];
  return description ? `${value.toUpperCase()}\n${description}` : '暂未收录该 HTTP 方法。';
}

const manifestItems: Record<string, string> = {
  '<manifest>': 'Android 应用清单根元素，包含包名和版本信息。',
  '<application>': '声明应用级组件、图标、标签和主题。',
  '<activity>': '声明 Activity 组件。',
  '<service>': '声明 Service 组件。',
  '<receiver>': '声明 BroadcastReceiver 组件。',
  '<provider>': '声明 ContentProvider 组件。',
  '<uses-permission>': '声明应用请求使用的权限。',
  '<uses-feature>': '声明应用依赖的设备硬件或软件能力。',
  'android:exported': '控制其他应用是否可启动该组件；含 intent-filter 的组件需明确设置。',
  'android:permission': '限制可与组件交互的调用方权限。',
  'android:theme': '设置应用或组件使用的主题资源。',
  'android:launchMode': '指定 Activity 实例的启动与复用方式。',
};

function androidManifestReference(value: string): string {
  if (!value) return Object.entries(manifestItems).map(([name, description]) => `${name}  ${description}`).join('\n');
  const match = Object.entries(manifestItems).find(([name]) => name.toLocaleLowerCase() === value.toLocaleLowerCase());
  return match ? `${match[0]}\n${match[1]}` : '暂未收录该元素或属性。请以 Android 官方文档为准。';
}

function publicDnsReference(): string {
  return [
    'Cloudflare  1.1.1.1 · 1.0.0.1 · IPv6 2606:4700:4700::1111',
    'Google      8.8.8.8 · 8.8.4.4 · IPv6 2001:4860:4860::8888',
    'Quad9       9.9.9.9 · 149.112.112.112 · IPv6 2620:fe::fe',
    'OpenDNS     208.67.222.222 · 208.67.220.220',
    '',
    '地址和策略可能变化。选择 DNS 服务前，请查看服务商隐私政策与可用性。',
  ].join('\n');
}

const countries: Array<[string, string, string]> = [
  ['CN', '中国', '86'], ['US', '美国', '1'], ['CA', '加拿大', '1'], ['GB', '英国', '44'],
  ['JP', '日本', '81'], ['KR', '韩国', '82'], ['TW', '中国台湾', '886'], ['HK', '中国香港', '852'],
  ['MO', '中国澳门', '853'], ['SG', '新加坡', '65'], ['MY', '马来西亚', '60'], ['TH', '泰国', '66'],
  ['AU', '澳大利亚', '61'], ['NZ', '新西兰', '64'], ['DE', '德国', '49'], ['FR', '法国', '33'],
  ['IT', '意大利', '39'], ['ES', '西班牙', '34'], ['IN', '印度', '91'], ['BR', '巴西', '55'],
];

function countryReference(value: string): string {
  const rows = countries.filter(([code, name, dial]) =>
    !value || code.toLocaleLowerCase() === value.toLocaleLowerCase()
      || name.toLocaleLowerCase().includes(value.toLocaleLowerCase())
      || dial === value.replace(/^\+/, ''),
  );
  return rows.length
    ? rows.map(([code, name, dial]) => `${code}  ${name}  +${dial}`).join('\n')
    : '暂未收录该国家或区号。';
}
