import { mountAccountAvatarDisplay } from '../account/avatar.js';
import { mountAccountHeader } from '../account/header.js';

// Hiển thị ảnh đại diện từ hồ sơ của quản trị viên hiện tại.
mountAccountAvatarDisplay(document);
// Dùng chung phần kiểm tra phiên và điều hướng tài khoản trên thanh đầu trang.
mountAccountHeader(document);
