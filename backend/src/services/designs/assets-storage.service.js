const fs = require("node:fs/promises");
const path = require("node:path");
const { AppError } = require("../../utils/app-error");

const URL_PREFIX = "/api/designs";
const DEFAULT_ROOT = path.resolve(__dirname, "../../../storage/designs");

function createDesignAssetStorage({
  rootDirectory = process.env.DESIGN_STORAGE_DIR || DEFAULT_ROOT,
  isVercel = () => process.env.VERCEL === "1",
} = {}) {
  const root = path.resolve(rootDirectory);

  function urlFor(designId, versionNumber, kind) {
    return `${URL_PREFIX}/${designId}/assets/${versionNumber}/${kind}`;
  }

  function fileFor(designId, versionNumber, kind) {
    return path.join(root, `design-${designId}-v${versionNumber}-${kind}.png`);
  }

  async function stageAssets({ designId, versionNumber, preview, png }) {
    const images = { preview, png };
    const staged = [];
    const urls = { preview_url: null, png_url: null };
    if (preview || png) {
      if (isVercel()) {
        throw new AppError(
          503,
          "DESIGN_STORAGE_UNAVAILABLE",
          "Kho file bền vững chưa được cấu hình cho môi trường triển khai.",
        );
      }
      try {
        await fs.mkdir(root, { recursive: true, mode: 0o700 });
        for (const kind of ["preview", "png"]) {
          const buffer = images[kind];
          if (!buffer) continue;
          const finalPath = fileFor(designId, versionNumber, kind);
          const tempPath = `${finalPath}.${process.pid}.${Date.now()}.tmp`;
          staged.push({ finalPath, tempPath });
          await fs.writeFile(tempPath, buffer, { flag: "wx", mode: 0o600 });
          urls[`${kind}_url`] = urlFor(designId, versionNumber, kind);
        }
      } catch {
        await discard();
        throw new AppError(
          503,
          "DESIGN_STORAGE_UNAVAILABLE",
          "Không thể lưu ảnh thiết kế trên máy chủ.",
        );
      }
    }

    async function publish() {
      try {
        for (const file of staged) await fs.rename(file.tempPath, file.finalPath);
      } catch {
        await discard();
        throw new AppError(
          503,
          "DESIGN_STORAGE_UNAVAILABLE",
          "Không thể hoàn tất lưu ảnh thiết kế.",
        );
      }
    }

    async function discard() {
      for (const file of staged) {
        for (const filePath of [file.tempPath, file.finalPath]) {
          try {
            await fs.unlink(filePath);
          } catch (error) {
            if (error.code !== "ENOENT") console.error("DESIGN_ASSET_CLEANUP_FAILED");
          }
        }
      }
    }

    return { ...urls, publish, discard };
  }

  async function readAsset({ designId, versionNumber, kind }) {
    if (isVercel()) {
      throw new AppError(
        503,
        "DESIGN_STORAGE_UNAVAILABLE",
        "Kho file bền vững chưa được cấu hình cho môi trường triển khai.",
      );
    }
    try {
      return await fs.readFile(fileFor(designId, versionNumber, kind));
    } catch (error) {
      if (error.code === "ENOENT") {
        throw new AppError(404, "DESIGN_ASSET_NOT_FOUND", "Không tìm thấy ảnh thiết kế.");
      }
      throw new AppError(
        503,
        "DESIGN_STORAGE_UNAVAILABLE",
        "Không thể đọc ảnh thiết kế trên máy chủ.",
      );
    }
  }

  return { stageAssets, readAsset, urlFor };
}

module.exports = { ...createDesignAssetStorage(), createDesignAssetStorage };
