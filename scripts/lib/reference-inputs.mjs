export function listedReferences(manifest, path) {
  const references = manifest?.references;
  if (references === undefined) return [];
  if (!Array.isArray(references)) throw Error(`Invalid reference list in ${path}`);
  for (const reference of references) {
    if (!reference || typeof reference.path !== 'string' || !reference.path.trim() ||
      ![undefined, 'local-only', 'public'].includes(reference.distribution)) {
      throw Error(`Invalid reference in ${path}`);
    }
  }
  return references;
}

export function privateReferences(manifest, path) {
  const primary = manifest?.reference;
  return [
    ...(primary?.distribution === 'local-only' ? [primary] : []),
    ...listedReferences(manifest, path).filter(reference => reference.distribution !== 'public'),
  ];
}
