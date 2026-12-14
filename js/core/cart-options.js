/* Memoria Lab: chuyển lựa chọn hiển thị sang mã dữ liệu giỏ đã thống nhất. */
(() => {
  'use strict';
  function optionCodes(product, chosen = {}) {
    const groups = new Map();
    for (const option of product.options || []) {
      const group = groups.get(option.group) || [];
      group.push(option); groups.set(option.group, group);
    }
    const result = {};
    for (const [code, values] of groups) {
      const selected = chosen[code] ?? chosen[values[0].optionLabel];
      const option = selected == null
        ? values.reduce((best, value) => Number(value.surcharge || 0) < Number(best.surcharge || 0) ? value : best)
        : values.find(v => v.code === selected || v.label === selected);
      if (!option) throw new Error(`Lựa chọn ${values[0].optionLabel} không còn áp dụng.`);
      result[code] = option.code;
    }
    if (Object.keys(chosen).some(key => !groups.has(key) && ![...groups.values()].some(v => v[0].optionLabel === key))) {
      throw new Error('Có lựa chọn không thuộc sản phẩm.');
    }
    return result;
  }
  function optionLabels(product, codes) {
    return Object.fromEntries((product.options || []).filter(v => codes[v.group] === v.code).map(v => [v.optionLabel, v.label]));
  }
  window.MemoriaCartOptions = Object.freeze({optionCodes, optionLabels});
})();
