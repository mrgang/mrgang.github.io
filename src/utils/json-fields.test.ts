import { describe, expect, it } from 'vitest';
import {
  filterJsonFields,
  getJsonFieldDescendantIds,
  parseJsonFieldTree,
  type JsonFieldNode,
} from './json-fields';

function findNode(nodes: JsonFieldNode[], pathLabel: string): JsonFieldNode | undefined {
  for (const node of nodes) {
    if (node.pathLabel === pathLabel) return node;
    const nested = findNode(node.children, pathLabel);
    if (nested) return nested;
  }
  return undefined;
}

function requireNode(nodes: JsonFieldNode[], pathLabel: string): JsonFieldNode {
  const node = findNode(nodes, pathLabel);
  if (!node) throw new Error(`Missing JSON field ${pathLabel}`);
  return node;
}

describe('JSON field selection', () => {
  it('uses the widest object as an array schema and filters every array item', () => {
    const tree = parseJsonFieldTree(
      '{"keep":1,"drop":2,"profile":{"name":"Ada","secret":"x"},"rows":[{"id":1,"active":true},{"id":2,"active":false,"extra":"x"}]}',
    );
    const selected = new Set(tree.ids);
    for (const path of ['$.drop', '$.profile.secret', '$.rows[*].extra']) {
      for (const id of getJsonFieldDescendantIds(requireNode(tree.roots, path))) selected.delete(id);
    }

    expect(findNode(tree.roots, '$.rows[*].extra')).toBeDefined();
    expect(findNode(tree.roots, '$.rows[0].extra')).toBeUndefined();
    expect(filterJsonFields(tree.value, selected)).toEqual({
      keep: 1,
      profile: { name: 'Ada' },
      rows: [{ id: 1, active: true }, { id: 2, active: false }],
    });
  });

  it('supports a root array and rejects primitive roots', () => {
    const tree = parseJsonFieldTree('[{"id":1,"meta":{"ok":true}},{"id":2}]');
    const selected = new Set(tree.ids);
    selected.delete(requireNode(tree.roots, '$[*].meta.ok').id);
    expect(filterJsonFields(tree.value, selected)).toEqual([
      { id: 1 },
      { id: 2 },
    ]);
    expect(() => parseJsonFieldTree('"text"')).toThrow('对象或数组');
  });

  it('omits empty nested objects and array items after filtering', () => {
    const tree = parseJsonFieldTree(
      '{"rows":[{"id":1},{"id":2,"drop":true}],"profile":{"secret":"x"}}',
    );
    const selected = new Set(tree.ids);
    for (const path of ['$.rows[*].id', '$.rows[*].drop', '$.profile.secret']) {
      for (const id of getJsonFieldDescendantIds(requireNode(tree.roots, path))) selected.delete(id);
    }

    expect(filterJsonFields(tree.value, selected)).toEqual({ rows: [] });
    expect(filterJsonFields({ profile: { secret: 'x' } }, new Set())).toEqual({});
  });

  it('shows fields from the array object with the most keys', () => {
    const tree = parseJsonFieldTree(
      '{"items":[{"short":1},{"first":1,"second":2,"third":3}]}',
    );

    expect(tree.roots[0].children[0].label).toBe('每一项');
    expect(tree.roots[0].children[0].children.map((node) => node.label)).toEqual([
      'first',
      'second',
      'third',
    ]);
  });

  it('merges fields from tied widest objects without listing array indexes', () => {
    const tree = parseJsonFieldTree('[{"id":1,"name":"A"},{"url":"/b","name":"B"}]');
    const item = requireNode(tree.roots, '$[*]');

    expect(item.children.map((node) => node.label)).toEqual(['id', 'name', 'url']);
    expect(findNode(tree.roots, '$[0].id')).toBeUndefined();
    expect(filterJsonFields(tree.value, new Set(tree.ids))).toEqual([
      { id: 1, name: 'A' },
      { url: '/b', name: 'B' },
    ]);
  });
});
