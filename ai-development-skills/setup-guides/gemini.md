# Gemini CLI

Nguồn chính thức: https://geminicli.com/docs/cli/skills/

1. Checkout nhánh, chạy Gemini CLI từ Memoria-Lab.
2. Đọc `GEMINI.md`; repo dùng `.agents/skills/` là alias được Gemini CLI hỗ trợ cho workspace skills, không cần thêm bản trùng tại `.gemini/skills/`.
3. Kiểm tra quản lý skills của phiên/`gemini skills list` theo phiên bản; xác minh tên skill/path, rồi yêu cầu một skill phù hợp.
4. Gemini có thể yêu cầu skill consent/trust. Thực hiện theo UI của công cụ, không bypass hoặc đánh dấu đã nạp khi chưa được cho phép.

Bản này không cài Gemini extension toàn máy, không thêm API key và không đổi model/quyền. Gemini website chat không tự đọc workspace skill từ link GitHub. Các tác vụ cần subagent chỉ dùng nếu công cụ hiện tại hỗ trợ và người dùng đã giao.
