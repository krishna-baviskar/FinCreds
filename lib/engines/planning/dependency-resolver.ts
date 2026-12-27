export function order<T extends { id: string; dependencies: string[] }>(
  items: T[],
) {
  if (items.length > 1800) throw Error("Action limit");
  const index = new Map(items.map((x) => [x.id, x])),
    done = new Set<string>(),
    visiting = new Set<string>(),
    out: T[] = [];
  if (index.size !== items.length) throw Error("Duplicate action");
  function walk(id: string) {
    if (done.has(id)) return;
    const a = index.get(id);
    if (
      !a ||
      visiting.has(id) ||
      a.dependencies.length > 100 ||
      new Set(a.dependencies).size !== a.dependencies.length
    )
      throw Error("Missing or circular dependency");
    visiting.add(id);
    a.dependencies.forEach(walk);
    visiting.delete(id);
    done.add(id);
    out.push(a);
  }
  items.forEach((a) => walk(a.id));
  return out;
}
