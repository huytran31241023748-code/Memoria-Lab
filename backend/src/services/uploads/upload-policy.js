const MAX_SOURCE_BYTES = 10_000_000;
const MAX_PRINT_BYTES = 20_971_520;
const SOURCE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const OUTPUT_TYPES = new Set(["image/png"]);
const FILE_STATUSES = new Set(["pending", "verifying", "unavailable", "processing", "ready", "failed", "deleted"]);
const FILE_PURPOSES = new Set(["source", "preview", "print", "share_copy", "music", "avatar"]);

function memoryPhotoPrefix(memoryId, staging = false) {
  return `share_copy/${staging ? "staging/" : ""}${memoryId}/`;
}

module.exports = {
  MAX_SOURCE_BYTES,
  MAX_PRINT_BYTES,
  SOURCE_TYPES,
  OUTPUT_TYPES,
  FILE_STATUSES,
  FILE_PURPOSES,
  memoryPhotoPrefix,
};
