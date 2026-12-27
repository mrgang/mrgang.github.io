export type JsonPathPart =
  | { kind: 'key'; value: string }
  | { kind: 'each' };

export interface JsonFieldNode {
  id: string;
  label: string;
  pathLabel: string;
  depth: number;
  typeLabel: string;
  isArrayItem: boolean;
  parentId?: string;
  children: JsonFieldNode[];
}

export interface JsonFieldTree {
  value: Record<string, unknown> | unknown[];
  roots: JsonFieldNode[];
  ids: string[];
}

const maximumDepth = 60;
const maximumNodes = 10000;
const omitted = Symbol('omitted');

function pathId(path: JsonPathPart[]): string {
  return JSON.stringify(path.map((part) => (
    part.kind === 'key' ? [part.kind, part.value] : [part.kind]
  )));
}

function pathName(path: JsonPathPart[]): string {
  return path.reduce((label, part) => {
    if (part.kind === 'each') return `${label}[*]`;
    return /^[A-Za-z_$][\w$]*$/.test(part.value)
      ? `${label}.${part.value}`
      : `${label}[${JSON.stringify(part.value)}]`;
  }, '$');
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function mergeRepresentativeObjects(
  objects: Record<string, unknown>[],
  depth: number,
): Record<string, unknown> {
  const merged = new Map<string, unknown>();
  for (const objectValue of objects) {
    for (const [key, value] of Object.entries(objectValue)) {
      if (merged.has(key)) {
        merged.set(key, mergeRepresentativeValues([merged.get(key), value], depth + 1));
      } else {
        merged.set(key, value);
      }
    }
  }
  return Object.fromEntries(merged);
}

function mergeRepresentativeValues(values: unknown[], depth: number): unknown {
  if (depth > maximumDepth) throw new Error(`JSON 嵌套不能超过 ${maximumDepth} 层。`);

  const objects = values.filter(isJsonObject);
  if (objects.length) return mergeRepresentativeObjects(objects, depth);

  const arrays = values.filter(Array.isArray);
  if (arrays.length) {
    function* arrayItems() {
      for (const array of arrays) {
        yield* array;
      }
    }
    const representative = getRepresentativeArrayItem(arrayItems(), depth + 1);
    return representative === undefined ? [] : [representative];
  }

  return values[0];
}

function getRepresentativeArrayItem(
  items: Iterable<unknown>,
  depth = 0,
): unknown | undefined {
  if (depth > maximumDepth) throw new Error(`JSON 嵌套不能超过 ${maximumDepth} 层。`);

  const widestObjects: Record<string, unknown>[] = [];
  let widestObjectKeyCount = -1;
  let longestArray: unknown[] | undefined;
  let firstItem: unknown;
  let hasFirstItem = false;

  for (const item of items) {
    if (!hasFirstItem) {
      firstItem = item;
      hasFirstItem = true;
    }
    if (isJsonObject(item)) {
      const keyCount = Object.keys(item).length;
      if (keyCount > widestObjectKeyCount) {
        widestObjects.length = 0;
        widestObjects.push(item);
        widestObjectKeyCount = keyCount;
      } else if (keyCount === widestObjectKeyCount) {
        widestObjects.push(item);
      }
    } else if (Array.isArray(item) && (!longestArray || item.length > longestArray.length)) {
      longestArray = item;
    }
  }

  if (widestObjects.length) return mergeRepresentativeObjects(widestObjects, depth + 1);
  return longestArray ?? (hasFirstItem ? firstItem : undefined);
}

function typeLabel(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return '数组';
  if (typeof value === 'object') return '对象';
  if (typeof value === 'string') return '字符串';
  if (typeof value === 'number') return '数字';
  return '布尔值';
}

export function parseJsonFieldTree(source: string): JsonFieldTree {
  const value: unknown = JSON.parse(source);
  if (!value || typeof value !== 'object') {
    throw new Error('根数据必须是 JSON 对象或数组。');
  }
  const rootValue = Array.isArray(value)
    ? value
    : Object.fromEntries(Object.entries(value));

  let nodeCount = 0;
  const buildNode = (
    childValue: unknown,
    path: JsonPathPart[],
    label: string,
    depth: number,
    parentId?: string,
  ): JsonFieldNode => {
    if (depth > maximumDepth) throw new Error(`JSON 嵌套不能超过 ${maximumDepth} 层。`);
    nodeCount += 1;
    if (nodeCount > maximumNodes) throw new Error(`字段超过 ${maximumNodes} 个，请缩小 JSON 后再操作。`);

    const id = pathId(path);
    const children: JsonFieldNode[] = [];
    if (Array.isArray(childValue)) {
      const representative = getRepresentativeArrayItem(childValue);
      if (representative !== undefined) {
        children.push(buildNode(representative, [...path, { kind: 'each' }], '每一项', depth + 1, id));
      }
    } else if (childValue && typeof childValue === 'object') {
      Object.entries(childValue).forEach(([key, item]) => {
        children.push(buildNode(item, [...path, { kind: 'key', value: key }], key, depth + 1, id));
      });
    }

    return {
      id,
      label,
      pathLabel: pathName(path),
      depth,
      typeLabel: typeLabel(childValue),
      isArrayItem: path[path.length - 1]?.kind === 'each',
      parentId,
      children,
    };
  };

  const roots = Array.isArray(rootValue)
    ? rootValue.length
      ? [buildNode(getRepresentativeArrayItem(rootValue), [{ kind: 'each' }], '每一项', 0)]
      : []
    : Object.entries(rootValue).map(([key, item]) => buildNode(item, [{ kind: 'key', value: key }], key, 0));
  const ids: string[] = [];
  const collectIds = (nodes: JsonFieldNode[]) => {
    for (const node of nodes) {
      ids.push(node.id);
      collectIds(node.children);
    }
  };
  collectIds(roots);

  return {
    value: rootValue,
    roots,
    ids,
  };
}

export function getJsonFieldDescendantIds(node: JsonFieldNode): string[] {
  return [node.id, ...node.children.flatMap(getJsonFieldDescendantIds)];
}

export function filterJsonFields(
  value: Record<string, unknown> | unknown[],
  selectedIds: ReadonlySet<string>,
): Record<string, unknown> | unknown[] {
  const filterNode = (nodeValue: unknown, path: JsonPathPart[]): unknown | typeof omitted => {
    if (!selectedIds.has(pathId(path))) return omitted;
    if (Array.isArray(nodeValue)) {
      const items = nodeValue
        .map((item) => filterNode(item, [...path, { kind: 'each' }]))
        .filter((item) => item !== omitted);
      return items;
    }
    if (nodeValue && typeof nodeValue === 'object') {
      const entries = Object.entries(nodeValue)
        .map(([key, item]) => [
          key,
          filterNode(item, [...path, { kind: 'key', value: key }]),
        ] as const)
        .filter((entry) => entry[1] !== omitted);
      return entries.length ? Object.fromEntries(entries) : omitted;
    }
    return nodeValue;
  };

  if (Array.isArray(value)) {
    return value
      .map((item) => filterNode(item, [{ kind: 'each' }]))
      .filter((item) => item !== omitted);
  }

  const entries = Object.entries(value)
    .map(([key, item]) => [key, filterNode(item, [{ kind: 'key', value: key }])] as const)
    .filter((entry) => entry[1] !== omitted);
  return Object.fromEntries(entries);
}
