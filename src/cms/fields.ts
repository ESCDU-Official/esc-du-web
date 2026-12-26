/** Counts the characters under a text field, against the length that reads or fits best. */
export const characterCount = (path: string, ideal: number) => ({
  afterInput: [{ path: "/admin/fields/character-count#CharacterCount", clientProps: { path, ideal } }],
});
