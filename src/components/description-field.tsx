/** The optional one-sentence description of an exercise, in the new/edit exercise forms. */
export function DescriptionField({ defaultValue }: { defaultValue?: string | null }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm text-zinc-400">Description</span>
      <input
        name="description"
        defaultValue={defaultValue ?? ""}
        maxLength={160}
        placeholder="Optional"
        autoComplete="off"
        autoCapitalize="sentences"
        className="field"
      />
    </label>
  );
}
