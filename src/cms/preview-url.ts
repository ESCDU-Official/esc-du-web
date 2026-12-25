/** The address behind the editor's Preview button. The route checks the sign-in itself. */
export const previewUrl = (type: string, id?: unknown) =>
  `/preview?${new URLSearchParams({ type, ...(id ? { id: String(id) } : {}) })}`;
