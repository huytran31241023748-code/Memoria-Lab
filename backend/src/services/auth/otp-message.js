// Chỉ nhận chuỗi sáu chữ số trước khi chèn mã vào nội dung thư.
function otpMessage(code, deleting) {
  if (typeof code !== 'string' || !/^[0-9]{6}$/.test(code)) throw new Error(deleting ? 'INVALID_DELETION_CODE' : 'INVALID_REGISTRATION_CODE');
  // Dùng tên thương hiệu thay cho ảnh nếu trang chưa có địa chỉ HTTPS hợp lệ.
  const base = URL.canParse(process.env.APP_BASE_URL) ? new URL(process.env.APP_BASE_URL) : null;
  const logo = base?.protocol === 'https:'
    ? `<img src="${base.origin}/images/logo-memoria-header.png" width="176" alt="Memoria Lab" style="display:block;margin:auto;width:176px;height:auto;color:#9d3455;font: bold 24px Georgia,serif">`
    : '<strong style="color:#9d3455;font:bold 28px Georgia,serif">Memoria Lab</strong>';
  // Nội dung theo mục đích được chọn ở máy chủ, không lấy từ biểu mẫu.
  const subject = deleting ? 'Xác nhận xóa tài khoản Memoria Lab' : 'Xác nhận đăng ký Memoria Lab';
  // Dòng xem trước trong hộp thư chỉ mô tả yêu cầu, không chứa mã OTP.
  const preview = deleting ? 'Chỉ nhập mã nếu bạn muốn xóa tài khoản Memoria Lab.'
    : 'Nhập mã xác nhận trong 5 phút để hoàn tất đăng ký Memoria Lab.';
  const instructions = deleting
    ? 'Nhập mã bên dưới vào hộp xác nhận trên trang Thông tin tài khoản. Thao tác xóa không thể hoàn tác.'
    : 'Nhập mã bên dưới vào trang đăng ký để bắt đầu lưu giữ kỷ niệm cùng Memoria Lab.';
  // Nếu người nhận không yêu cầu xóa, nhắc họ kiểm tra bảo mật tài khoản.
  const notice = deleting
    ? 'Nếu bạn không yêu cầu xóa tài khoản, hãy bỏ qua email này và kiểm tra bảo mật tài khoản.'
    : 'Nếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.';

  // Dùng chung mã và thời hạn cho bản văn bản thuần và bản HTML gửi qua Brevo.
  return {
    subject,
    text: `Mã xác nhận ${deleting ? 'xóa tài khoản Memoria Lab' : 'đăng ký'} của bạn là ${code}. Mã có hiệu lực 5 phút. ${deleting ? 'Thao tác xóa không thể hoàn tác. ' : ''}Không chia sẻ mã này với bất kỳ ai. ${notice}`,
    html: `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${subject}</title></head>
<body style="margin:0;background:#fff4f6;color:#38252c;font-family:Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${preview}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#fff4f6">
<tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#ffffff" style="max-width:540px;border:1px solid #efd3db;border-radius:20px">
<tr><td align="center" style="padding:30px 20px 24px;border-bottom:1px solid #f4e1e6">${logo}</td></tr>
<tr><td align="center" style="padding:30px 24px">
<div style="font:bold 11px Arial,sans-serif;letter-spacing:2px;color:#a33d60">✦ &nbsp; ${deleting ? 'XÓA TÀI KHOẢN' : 'TẠO TÀI KHOẢN'} &nbsp; ✦</div>
<h1 style="margin:12px 0;font:bold 28px/1.25 Georgia,serif;color:#38252c">${deleting ? 'Xác nhận xóa tài khoản' : 'Xác nhận email'}</h1>
<p style="margin:0 auto 22px;max-width:360px;font:15px/1.6 Arial,sans-serif;color:#66545b">${instructions}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#fff3f6" style="border:1px dashed #d9a2b5;border-radius:14px">
<tr><td align="center" style="padding:20px 4px">
<div dir="ltr" style="font:bold 34px/1.3 'Courier New',monospace;letter-spacing:6px;padding-left:6px;color:#9d3455">${code}</div>
<div style="margin-top:6px;font:14px/1.5 Arial,sans-serif;color:#704254">Mã có hiệu lực trong <strong>5 phút</strong></div>
</td></tr></table>
<p style="margin:22px 0 0;font:14px/1.6 Arial,sans-serif;color:#533a44"><strong>Không chia sẻ mã này với bất kỳ ai.</strong></p>
<p style="margin:5px 0 0;font:14px/1.6 Arial,sans-serif;color:#725e67">${notice}</p>
</td></tr></table>
<p style="margin:20px 0 0;font:italic 15px Georgia,serif;color:#855165">Memoria Lab &nbsp;·&nbsp; In lại những điều muốn nhớ.</p>
</td></tr></table></body></html>`,
  };
}

// Hai hàm riêng để nơi gửi thư luôn chọn đúng nội dung của từng thao tác.
module.exports = {
  registrationMessage: code => otpMessage(code, false),
  deletionMessage: code => otpMessage(code, true),
};
