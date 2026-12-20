// Uốn tiêu đề theo từng dòng mà trình duyệt thực sự xuống hàng. Kiểm tra lại sau khi font sẵn sàng hoặc vùng hiển thị đổi kích thước.
export function mountCurvedHeadings(view, headings) {
  if (typeof Intl.Segmenter !== "function") return;
  const document = view.document;
  const segmenter = new Intl.Segmenter("vi", { granularity: "grapheme" });
  const lettersByArc = new Map();

  for (const heading of headings) {
    const label = heading.textContent.trim();
    if (!label || heading.querySelector(".memory-public__arc") || !heading.getClientRects().length) continue;
    const arc = document.createElement("span");
    const letters = [];
    arc.className = "memory-public__arc";
    arc.setAttribute("aria-hidden", "true");
    for (const word of label.split(/\s+/)) {
      if (letters.length) arc.append(" ");
      const group = document.createElement("span");
      for (const { segment } of segmenter.segment(word)) {
        const letter = document.createElement("span");
        letter.textContent = segment;
        group.append(letter);
        letters.push(letter);
      }
      arc.append(group);
    }
    if (heading.localName === "p") {
      const readable = document.createElement("span");
      readable.className = "memory-screen-reader";
      readable.textContent = label;
      heading.replaceChildren(readable, arc);
    } else {
      heading.setAttribute("aria-label", label);
      heading.replaceChildren(arc);
    }
    lettersByArc.set(arc, letters);
  }

  // Tính độ cong dựa trên vị trí từng ký tự trong dòng. Mỗi dòng lấy tâm riêng để vẫn cân khi xuống hàng.
  function bendLines(letters) {
    const lines = new Map();
    for (const letter of letters) {
      const top = letter.offsetTop;
      if (!lines.has(top)) lines.set(top, []);
      lines.get(top).push({ letter, center: letter.offsetLeft + letter.offsetWidth / 2 });
    }
    for (const line of lines.values()) {
      const start = line[0].center;
      const width = line.at(-1).center - start;
      for (const { letter, center } of line) {
        const position = width ? 2 * (center - start) / width - 1 : 0;
        letter.style.setProperty("--arc-offset", (position ** 2).toFixed(3));
        letter.style.setProperty("--arc-tilt", `${(9 * position).toFixed(1)}deg`);
      }
    }
  }

  const observer = new view.ResizeObserver(entries => {
    for (const { target } of entries) bendLines(lettersByArc.get(target));
  });
  for (const [arc, letters] of lettersByArc) {
    bendLines(letters);
    observer.observe(arc);
  }
  document.fonts?.ready.then(() => {
    for (const letters of lettersByArc.values()) bendLines(letters);
  });
  return () => {
    observer.disconnect();
    lettersByArc.clear();
  };
}

export function frameMemoryImage(image) {
  const surface = image.ownerDocument.createElement("span");
  surface.className = "memory-public__photo-surface";
  surface.append(image);
  return surface;
}

// Đánh dấu phần tử khi đi vào vùng nhìn để CSS quyết định cách trình bày, kể cả khi người dùng giảm chuyển động.
export function mountEntryEffects(view, targets) {
  const observer = new view.IntersectionObserver(entries => {
    for (const { intersectionRatio, target } of entries) {
      const inView = intersectionRatio >= .2;
      const idle = target.hasAttribute("data-memory-idle");
      if (idle) target.toggleAttribute("data-memory-in-view", inView);
      if (inView) {
        target.dataset.memoryRevealed = "true";
        if (!idle) observer.unobserve(target);
      }
    }
  }, { threshold: .2 });
  for (const target of targets) observer.observe(target);
}

