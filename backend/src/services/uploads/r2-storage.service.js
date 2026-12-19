const {
  DeleteObjectCommand,
  CopyObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { readConfig } = require("../../config/env");
const { AppError } = require("../../utils/app-error");

let client;
let clientKey;

// Lấy cấu hình kết nối Cloudflare R2.
function getStorageConfig() {
  const config = readConfig().storage;
  if (!config.configured) {
    throw new AppError(503, "FILE_STORAGE_NOT_CONFIGURED", "Kho file chưa được cấu hình.");
  }
  return config;
}

// Khởi tạo và tái sử dụng S3 client khi cấu hình không thay đổi.
function getClient(config) {
  const key = `${config.accountId}:${config.accessKeyId}:${config.bucket}`;
  if (!client || clientKey !== key) {
    client = new S3Client({
      region: "auto",
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
    clientKey = key;
  }
  return client;
}

// Ký URL tải lên theo khóa tệp và kiểu nội dung để trình duyệt gửi trực tiếp tới R2 trong thời hạn được cấp.
async function createUploadUrl({ storageKey, contentType }) {
  const config = getStorageConfig();
  const expiresAt = new Date(Date.now() + config.uploadUrlTtlSeconds * 1000);
  const command = new PutObjectCommand({
    Bucket: config.bucket,
    Key: storageKey,
    ContentType: contentType,
  });
  const url = await getSignedUrl(getClient(config), command, {
    expiresIn: config.uploadUrlTtlSeconds,
  });
  return { url, expiresAt };
}

// Đọc toàn bộ nội dung tệp sau khi kiểm tra dung lượng và metadata.
async function readObject({ storageKey, maxBytes }) {
  const config = getStorageConfig();
  const storage = getClient(config);
  let head;
  // Kiểm tra thông tin tệp trước khi tải nội dung.
  try {
    head = await storage.send(new HeadObjectCommand({
      Bucket: config.bucket,
      Key: storageKey,
    }));
  } catch (error) {
    if (error.name === "NotFound" || error.name === "NoSuchKey" ||
        error.$metadata?.httpStatusCode === 404) {
      throw new AppError(409, "UPLOAD_NOT_FOUND_AT_STORAGE", "Chưa tìm thấy file đã tải lên.");
    }
    throw error;
  }
  if (!Number.isSafeInteger(head.ContentLength) || head.ContentLength < 1 || head.ContentLength > maxBytes) {
    throw new AppError(413, "UPLOAD_SIZE_INVALID", "Kích thước file không hợp lệ hoặc vượt giới hạn.");
  }
  let response;
  try {
    response = await storage.send(new GetObjectCommand({
      Bucket: config.bucket,
      Key: storageKey,
    }));
  } catch (error) {
    if (error.name === "NotFound" || error.name === "NoSuchKey" ||
        error.$metadata?.httpStatusCode === 404) {
      throw new AppError(409, "UPLOAD_NOT_FOUND_AT_STORAGE", "Chưa tìm thấy file đã tải lên.");
    }
    throw error;
  }
  if (!response.Body) {
    throw new AppError(422, "UPLOAD_CONTENT_INVALID", "Không đọc được nội dung file đã tải lên.");
  }

  const chunks = [];
  let length = 0;
  try {
    for await (const chunk of response.Body) {
      length += chunk.length;
      if (length > maxBytes) {
        response.Body.destroy?.();
        throw new AppError(413, "UPLOAD_SIZE_INVALID", "File vượt quá giới hạn cho phép.");
      }
      chunks.push(chunk);
    }
  } catch (error) {
    response.Body.destroy?.();
    throw error;
  }
  if (length !== head.ContentLength) {
    throw new AppError(422, "UPLOAD_CONTENT_INVALID", "Kích thước file lưu trữ không khớp.");
  }
  return Buffer.concat(chunks, length);
}

// Kiểm tra metadata và giới hạn dung lượng trước khi mở luồng đọc tệp.
async function readObjectStream({ storageKey, maxBytes }) {
  const config = getStorageConfig();
  const storage = getClient(config);
  let head;
  try {
    head = await storage.send(new HeadObjectCommand({
      Bucket: config.bucket,
      Key: storageKey,
    }));
  } catch (error) {
    if (error.name === "NotFound" || error.name === "NoSuchKey" ||
        error.$metadata?.httpStatusCode === 404) {
      throw new AppError(404, "FILE_NOT_FOUND", "Không tìm thấy file.");
    }
    throw error;
  }
   // Từ chối tệp rỗng, sai kích thước hoặc vượt giới hạn.
  if (!Number.isSafeInteger(head.ContentLength) || head.ContentLength < 1 || head.ContentLength > maxBytes) {
    throw new AppError(413, "FILE_SIZE_INVALID", "Kích thước file không hợp lệ hoặc vượt giới hạn.");
  }
   // Trả về luồng dữ liệu và kích thước tệp
  const response = await storage.send(new GetObjectCommand({
    Bucket: config.bucket,
    Key: storageKey,
  }));
  if (!response.Body) {
    throw new AppError(422, "FILE_CONTENT_INVALID", "Không đọc được nội dung file.");
  }
  return { body: response.Body, contentLength: head.ContentLength };
}

// Lấy metadata và kiểm tra dung lượng tệp trên R2.
async function headObject({ storageKey, maxBytes }) {
  const config = getStorageConfig();
  let head;
  try {
    head = await getClient(config).send(new HeadObjectCommand({ Bucket: config.bucket, Key: storageKey }));
  } catch (error) {
    if (error.name === "NotFound" || error.name === "NoSuchKey" || error.$metadata?.httpStatusCode === 404) {
      throw new AppError(404, "FILE_NOT_FOUND", "Không tìm thấy file.");
    }
    throw error;
  }
  if (!Number.isSafeInteger(head.ContentLength) || head.ContentLength < 1 || head.ContentLength > maxBytes) {
    throw new AppError(413, "FILE_SIZE_INVALID", "Kích thước file không hợp lệ hoặc vượt giới hạn.");
  }
  return { contentLength: head.ContentLength };
}

// Sao chép tệp trong R2 để đưa tệp từ khóa nguồn sang khóa đích mà không tải qua máy chủ ứng dụng.
async function promoteObject({ sourceKey, destinationKey }) {
  const config = getStorageConfig();
  const storage = getClient(config);
  const encodedSource = sourceKey.split("/").map(encodeURIComponent).join("/");
  await storage.send(new CopyObjectCommand({
    Bucket: config.bucket,
    Key: destinationKey,
    CopySource: `${config.bucket}/${encodedSource}`,
  }));
}

// Ghi nội dung tệp lên R2
async function writeObject({ storageKey, body, contentType }) {
  const config = getStorageConfig();
  await getClient(config).send(new PutObjectCommand({ Bucket: config.bucket, Key: storageKey, Body: body, ContentType: contentType }));
}

// Tạo URL có chữ ký để đọc tệp riêng tư, tối đa 5 phút.
async function createReadUrl({ storageKey }) {
  const config = getStorageConfig();
  // Giới hạn URL đọc đã ký tối đa 5 phút, kể cả khi thời hạn URL tải lên dài hơn.
  const expiresIn = Math.min(config.uploadUrlTtlSeconds, 300);
  const command = new GetObjectCommand({
    Bucket: config.bucket,
    Key: storageKey,
  });
  const url = await getSignedUrl(getClient(config), command, { expiresIn });
  return { url, expiresAt: new Date(Date.now() + expiresIn * 1000) };
}

// Xóa tệp khỏi R2 theo khóa lưu trữ.
async function deleteObject({ storageKey }) {
  const config = getStorageConfig();
  await getClient(config).send(new DeleteObjectCommand({
    Bucket: config.bucket,
    Key: storageKey,
  }));
}

// Tải buffer lên R2 kèm kiểu nội dung
async function putObject({ storageKey, contentType, buffer }) {
  const config = getStorageConfig();
  await getClient(config).send(new PutObjectCommand({
    Bucket: config.bucket,
    Key: storageKey,
    ContentType: contentType,
    Body: buffer,
  }));
}

// Nhận diện các lỗi xác nhận tệp không tồn tại hoặc không hợp lệ trên R2.
function isConfirmedObjectFailure(error) {
  return ["FILE_NOT_FOUND", "FILE_SIZE_INVALID", "FILE_CONTENT_INVALID",
    "FILE_METADATA_INVALID", "DESIGN_FILE_METADATA_INVALID", "ORDER_PRINT_METADATA_INVALID",
    "UPLOAD_NOT_FOUND_AT_STORAGE", "UPLOAD_CONTENT_INVALID", "UPLOAD_SIZE_INVALID"].includes(error?.code)
    || error?.name === "NoSuchKey" || error?.$metadata?.httpStatusCode === 404;
}

module.exports = {
  isConfirmedObjectFailure,
  createUploadUrl,
  readObject,
  readObjectStream,
  headObject,
  promoteObject,
  writeObject,
  createReadUrl,
  deleteObject,
  putObject,
};
