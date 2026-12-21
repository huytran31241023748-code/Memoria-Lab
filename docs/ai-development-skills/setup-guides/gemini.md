# Gemini CLI

Nguồn chính thức: https://geminicli.com/docs/cli/skills/

1. Từ gốc Memoria Lab, chạy `node docs/ai-development-skills/scripts/verify-installation.cjs --sync` rồi mở Gemini CLI.
2. Gemini CLI đọc bản `GEMINI.md` local, tạo từ [mẫu hướng dẫn Gemini](../context/GEMINI.md) khi chưa có tệp riêng. Workspace skills nằm tại `.agents/skills/`.
3. Kiểm tra quản lý skills của phiên/`gemini skills list` theo phiên bản; xác minh tên skill/path, rồi yêu cầu một skill phù hợp.
4. Gemini có thể yêu cầu skill consent/trust. Thực hiện theo UI của công cụ, không bypass hoặc đánh dấu đã nạp khi chưa được cho phép.

Bản này không cài Gemini extension toàn máy, không thêm API key và không đổi model/quyền. Gemini website chat không tự đọc workspace skill từ link GitHub. Các tác vụ cần subagent chỉ dùng nếu công cụ hiện tại hỗ trợ và người dùng đã giao.
