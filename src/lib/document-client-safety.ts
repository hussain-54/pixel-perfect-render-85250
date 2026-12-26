/** Strip private storage metadata before a document payload reaches the browser. */
export function stripClientDocumentStorage<
  T extends { storagePath?: string | null; storageBucket?: string | null },
>(doc: T): Omit<T, "storagePath" | "storageBucket"> {
  const { storagePath: _path, storageBucket: _bucket, ...rest } = doc;
  return rest;
}
