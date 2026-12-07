# Căn cứ tổ chức mã nguồn

- [Lab backend giảng viên](https://drive.google.com/file/d/1lyr8_vkYUxNXR2uwQgxLO_mcpsR9o_YP/view): ASP.NET Core MVC, Models/Controllers/Views/Validation/Data-Migrations/Extension, SQL Server, upload, giỏ, checkout, email, hướng dẫn chạy và minh chứng.
- [Bài thuyết trình cộng điểm](https://github.com/huytran31241023748-code/headphone-hybrid-recommendation): tham khảo tách route/controller/service/repository/validator và quy trình nhánh → PR; [PR mẫu số 1](https://github.com/huytran31241023748-code/headphone-hybrid-recommendation/pull/1).
- [Outline và phân công cuối kỳ](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit).
- [Express static files](https://expressjs.com/en/starter/static-files/), [node-mssql](https://tediousjs.github.io/node-mssql/).

Áp dụng cách tách trách nhiệm, cập nhật dữ liệu theo thứ tự, cấu hình riêng, chạy/kiểm tra từng bước.
Giữ Node.js/Express + SQL Server đã thống nhất; không chép cấu trúc ASP-CORE, Views .cshtml hoặc Somee .NET vào dự án này.
Không kế thừa điểm yếu của mẫu: giỏ phải phân biệt thiết kế; tiền tính tại server; đơn giữ snapshot và các quan hệ;
file khách phải có quyền, không public như ảnh sản phẩm; thanh toán phải xác thực; email lỗi không làm mất đơn.
Đây là cấu trúc chuẩn bị cho sáu giai đoạn, không phải hoàn thành toàn bộ lab/chức năng thay thành viên.
