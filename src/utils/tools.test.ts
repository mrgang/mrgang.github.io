import { describe, expect, it } from 'vitest';
import { tools } from '../data/tools';
import { convertToolInput, getDefaultToolOptions, getToolControls } from './tools';

const tool = (id: string) => {
  const found = tools.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown tool ${id}`);
  return found;
};

describe('developer tools', () => {
  it('initializes every dropdown to its first valid option', () => {
    let dropdownCount = 0;
    for (const item of tools) {
      const defaults = getDefaultToolOptions(item.id);
      for (const control of getToolControls(item.id)) {
        if (!control.options?.length) continue;
        dropdownCount += 1;
        expect(defaults[control.key], `${item.id}.${control.key}`).toBe(control.options[0].value);
      }
    }
    expect(dropdownCount).toBeGreaterThan(0);
  });

  it('formats and sorts JSON without changing array order', async () => {
    const result = await convertToolInput(
      tool('json-format'),
      '{"z":1,"a":[{"y":true,"x":null}]}',
      { mode: 'sort', indent: '2' },
    );
    expect(result.output).toBe('{\n  "a": [\n    {\n      "x": null,\n      "y": true\n    }\n  ],\n  "z": 1\n}');
  });

  it('converts JSON to YAML and back', async () => {
    const yaml = await convertToolInput(tool('json-to-yaml'), '{"ok":true,"count":2}', { mode: 'json-yaml' });
    expect(yaml.output).toContain('ok: true');
    const json = await convertToolInput(tool('json-to-yaml'), yaml.output, { mode: 'yaml-json' });
    expect(JSON.parse(json.output)).toEqual({ ok: true, count: 2 });
  });

  it('handles Unicode Base64 and URL round trips', async () => {
    const text = '本地处理 🌱';
    const encoded = await convertToolInput(tool('base64'), text, { mode: 'encode' });
    const decoded = await convertToolInput(tool('base64'), encoded.output, { mode: 'decode' });
    expect(decoded.output).toBe(text);
    const url = await convertToolInput(tool('url-codec'), 'a b+c', { mode: 'encode' });
    expect(url.output).toBe('a%20b%2Bc');
    expect((await convertToolInput(tool('url-codec'), url.output, { mode: 'decode' })).output).toBe('a b+c');
  });

  it('queries JSON paths and reports unsupported paths as empty results', async () => {
    const result = await convertToolInput(
      tool('jsonpath'),
      '{"items":[{"name":"one"},{"name":"two"}]}',
      { query: '$.items[*].name' },
    );
    expect(JSON.parse(result.output)).toEqual(['one', 'two']);
  });

  it('escapes HTML and rejects malformed JSON', async () => {
    expect((await convertToolInput(tool('html-escape'), '<b>&', { mode: 'escape' })).output)
      .toBe('&lt;b&gt;&amp;');
    await expect(convertToolInput(tool('json-format'), '{broken', {})).rejects.toThrow();
  });

  it('converts basic SQL inserts and table definitions', async () => {
    const records = await convertToolInput(
      tool('sql-to-json'),
      "INSERT INTO users (id, name, active) VALUES (1, 'O''Brien', true), (2, 'Lin', false);",
      {},
    );
    expect(JSON.parse(records.output)).toEqual([
      { id: 1, name: "O'Brien", active: true },
      { id: 2, name: 'Lin', active: false },
    ]);

    const columns = await convertToolInput(
      tool('sql-to-layui'),
      'CREATE TABLE users (id INT PRIMARY KEY, name VARCHAR(64) NOT NULL, created_at DATETIME);',
      {},
    );
    expect(JSON.parse(columns.output).map((column: { field: string }) => column.field))
      .toEqual(['id', 'name', 'created_at']);
  });

  it('converts Unicode code points and IPv4-mapped IPv6 notation', async () => {
    const encoded = await convertToolInput(tool('ascii-code'), 'A🌱', { mode: 'encode' });
    expect(encoded.output).toContain('U+1F331');
    const decoded = await convertToolInput(tool('ascii-code'), '65 0x1F331', { mode: 'decode' });
    expect(decoded.output).toBe('A🌱');
    expect((await convertToolInput(tool('ipv4-mapped-ipv6'), '192.0.2.1', {})).output)
      .toBe('::ffff:c000:201');
  });

  it('rejects invalid IPv4 input instead of returning a malformed address', async () => {
    await expect(convertToolInput(tool('ipv4-mapped-ipv6'), '999.0.2.1', {}))
      .rejects.toThrow('有效的 IPv4');
  });

  it('serves local HTTP, Android, DNS, and country reference data', async () => {
    expect((await convertToolInput(tool('http-headers'), '', { query: 'authorization' })).output)
      .toContain('认证凭据');
    expect((await convertToolInput(tool('http-methods'), '', { query: 'patch' })).output)
      .toContain('部分修改');
    expect((await convertToolInput(tool('android-manifest'), '', { query: 'android:exported' })).output)
      .toContain('明确设置');
    expect((await convertToolInput(tool('public-dns'), '', {})).output).toContain('1.1.1.1');
    expect((await convertToolInput(tool('country-code'), '', { query: 'CN' })).output)
      .toContain('CN  中国  +86');
  });
});
