// Kiểm thử validator danh sách và chi tiết sản phẩm, bao gồm giá trị hợp lệ, mặc định và dữ liệu sai.

const test = require("node:test");
const assert = require("node:assert/strict");

const { listProducts } = require("../src/validators/products/catalog.validator");
const { getProduct } = require("../src/validators/products/detail.validator");

function expectAppError(fn, status, code) {
  assert.throws(fn, (error) => {
    assert.equal(error.status, status);
    assert.equal(error.code, code);
    return true;
  });
}

// Kịch bản "Danh sách: sử dụng giá trị mặc định": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: sử dụng giá trị mặc định", () => {
  assert.deepEqual(listProducts({ query: {} }), {
    search: undefined,
    category: undefined,
    material: undefined,
    physicalSize: undefined,
    theme: undefined,
    minPrice: undefined,
    maxPrice: undefined,
    sort: "name_asc",
  });
});

// Kịch bản "Danh sách: chấp nhận các bộ lọc hợp lệ": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: chấp nhận các bộ lọc hợp lệ", () => {
  assert.deepEqual(
    listProducts({
      query: {
        search: "photostrip",
        category: "photostrip",
        material: "Giấy ảnh bóng",
        physical_size: "5 × 15 cm",
        theme: "Hàn Quốc",
        min_price: "50000",
        max_price: "150000",
        sort: "price_asc",
      },
    }),
    {
      search: "photostrip",
      category: "photostrip",
      material: "Giấy ảnh bóng",
      physicalSize: "5 × 15 cm",
      theme: "Hàn Quốc",
      minPrice: 50000,
      maxPrice: 150000,
      sort: "price_asc",
    },
  );
});

// Kịch bản "Danh sách: từ chối danh mục không hợp lệ": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: từ chối danh mục không hợp lệ", () => {
  expectAppError(
    () => listProducts({ query: { category: "unknown" } }),
    400,
    "VALIDATION_ERROR",
  );
});

// Kịch bản "Danh sách: nhận bộ lọc mã QR và từ chối giá trị khác boolean": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: nhận bộ lọc mã QR và từ chối giá trị khác boolean", () => {
  assert.equal(listProducts({ query: { has_qr: "true" } }).hasQr, true);
  assert.equal(listProducts({ query: { has_qr: "false" } }).hasQr, false);
  expectAppError(() => listProducts({ query: { has_qr: "1" } }), 400, "VALIDATION_ERROR");
});

// Kịch bản "Danh sách: từ chối chất liệu không hợp lệ": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: từ chối chất liệu không hợp lệ", () => {
  expectAppError(
    () => listProducts({ query: { material: "Unknown" } }),
    400,
    "VALIDATION_ERROR",
  );
});

// Kịch bản "Danh sách: từ chối kích thước không hợp lệ": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: từ chối kích thước không hợp lệ", () => {
  expectAppError(
    () => listProducts({ query: { physical_size: "999 cm" } }),
    400,
    "VALIDATION_ERROR",
  );
});

// Kịch bản "Danh sách: từ chối chủ đề không hợp lệ": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: từ chối chủ đề không hợp lệ", () => {
  expectAppError(
    () => listProducts({ query: { theme: "Unknown" } }),
    400,
    "VALIDATION_ERROR",
  );
});

// Kịch bản "Danh sách: từ chối giá âm": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: từ chối giá âm", () => {
  expectAppError(
    () => listProducts({ query: { min_price: "-1" } }),
    400,
    "VALIDATION_ERROR",
  );
});

// Kịch bản "Danh sách: từ chối giá thập phân": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: từ chối giá thập phân", () => {
  expectAppError(
    () => listProducts({ query: { max_price: "100.5" } }),
    400,
    "VALIDATION_ERROR",
  );
});

// Kịch bản "Danh sách: từ chối min_price lớn hơn max_price": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: từ chối min_price lớn hơn max_price", () => {
  expectAppError(
    () =>
      listProducts({
        query: { min_price: "200000", max_price: "100000" },
      }),
    400,
    "VALIDATION_ERROR",
  );
});

// Kịch bản "Danh sách: từ chối kiểu sắp xếp không hợp lệ": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Danh sách: từ chối kiểu sắp xếp không hợp lệ", () => {
  expectAppError(
    () => listProducts({ query: { sort: "random" } }),
    400,
    "VALIDATION_ERROR",
  );
});

// Kịch bản "Chi tiết: chấp nhận ID hợp lệ": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Chi tiết: chấp nhận ID hợp lệ", () => {
  assert.deepEqual(
    getProduct({ params: { productId: "1" } }),
    { productId: 1 },
  );
});

// Kịch bản "Chi tiết: từ chối ID bị thiếu": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Chi tiết: từ chối ID bị thiếu", () => {
  expectAppError(
    () => getProduct({ params: {} }),
    400,
    "INVALID_PRODUCT_ID",
  );
});

// Kịch bản "Chi tiết: từ chối ID bằng 0": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Chi tiết: từ chối ID bằng 0", () => {
  expectAppError(
    () => getProduct({ params: { productId: "0" } }),
    400,
    "INVALID_PRODUCT_ID",
  );
});

// Kịch bản "Chi tiết: từ chối ID âm, chữ và số thập phân": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Chi tiết: từ chối ID âm, chữ và số thập phân", () => {
  for (const productId of ["-1", "abc", "1.5", ""]) {
    expectAppError(
      () => getProduct({ params: { productId } }),
      400,
      "INVALID_PRODUCT_ID",
    );
  }
});

// Kịch bản "Chi tiết: từ chối ID vượt giới hạn số nguyên an toàn": xác nhận hành vi mong đợi và các trường hợp biên của luồng.
test("Chi tiết: từ chối ID vượt giới hạn số nguyên an toàn", () => {
  expectAppError(
    () =>
      getProduct({
        params: { productId: "9007199254740992" },
      }),
    400,
    "INVALID_PRODUCT_ID",
  );
});
