// Khởi tạo hiệu ứng máy in và xử lý tương tác in dải ảnh mẫu.
function mountPrinter(section, motionPreference) {
  const paper = section.querySelector("[data-home-paper]");
  const button = section.querySelector("[data-home-print]");
  const status = section.querySelector("[data-home-print-status]");
  const action = section.querySelector("[data-home-print-action]");
  let print;

    // Hiển thị hướng dẫn và hỗ trợ đóng hướng dẫn bằng phím Escape.
  action.hidden = false;
  action.addEventListener("keydown", event => {
    if (event.key === "Escape") action.classList.add("is-tip-dismissed");
  });
  const resetTip = () => action.classList.remove("is-tip-dismissed");
  action.addEventListener("pointerleave", resetTip);
  action.addEventListener("focusout", resetTip);

    // Chạy hiệu ứng giấy ảnh đi ra khỏi máy in khi nhấn nút.
  button.addEventListener("click", () => {
    print?.cancel();
    if (motionPreference.matches || typeof paper.animate !== "function") {
      status.textContent = "Dải ảnh mẫu đã sẵn sàng.";
      return;
    }

    action.classList.add("is-printing");
    status.textContent = "Đang in dải ảnh mẫu.";
    print = paper.animate([
      { transform: "translateY(-106%)" },
      { transform: "translateY(-65%)", offset: .34 },
      { transform: "translateY(-59%)", offset: .45 },
      { transform: "translateY(-25%)", offset: .69 },
      { transform: "translateY(-17%)", offset: .76 },
      { transform: "translateY(0)" }
    ], { duration: 1500, easing: "cubic-bezier(.22,.56,.39,.98)" });
    print.onfinish = () => {
      action.classList.remove("is-printing");
      status.textContent = "Đã in xong dải ảnh mẫu.";
    };
  });

    // Hoàn tất hiệu ứng nếu người dùng chuyển sang chế độ giảm chuyển động.
  motionPreference.addEventListener("change", () => {
    if (!motionPreference.matches || print?.playState !== "running") return;
    print.finish();
  });
}

// Khởi tạo hiệu ứng máy in nếu khu vực giới thiệu quy trình tồn tại.
export function mountHomeProcess(motionPreference) {
  const section = document.querySelector(".home-process");
  if (section) mountPrinter(section, motionPreference);
}
