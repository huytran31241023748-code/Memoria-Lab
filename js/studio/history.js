export function createStudioHistory(initialValue, limit = 20) {
  const snapshots = [structuredClone(initialValue)];
  let index = 0;
  return {
    push(value) {
      if (JSON.stringify(snapshots[index]) === JSON.stringify(value)) return;
      snapshots.splice(index + 1);
      snapshots.push(structuredClone(value));
      if (snapshots.length > limit + 1) snapshots.shift();
      index = snapshots.length - 1;
    },
    undo() {
      if (index === 0) return null;
      index -= 1;
      return structuredClone(snapshots[index]);
    },
    redo() {
      if (index >= snapshots.length - 1) return null;
      index += 1;
      return structuredClone(snapshots[index]);
    },
    get canUndo() { return index > 0; },
    get canRedo() { return index < snapshots.length - 1; },
  };
}

export function editStudioHistory(context) {
  return createStudioHistory(context);
}
