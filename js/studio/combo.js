export function editComboDesigns(context) {
  if (context?.productId !== 8) return null;
  return {
    components: ["strip", "frame"],
    groupId: Number.isSafeInteger(context.comboGroupId) ? context.comboGroupId : null,
    current: context.component === "frame" ? "frame" : "strip",
  };
}
