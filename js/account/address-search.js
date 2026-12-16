const fold = value => value.normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/đ/g, 'd').trim().replace(/\s+/g, ' ');

// Chỉ select có name để FormData luôn gửi mã, không gửi từ khóa tìm kiếm.
export function mountAddressSearch(select, label) {
  const doc = select.ownerDocument;
  const view = doc.defaultView;
  const box = doc.createElement('div');
  const input = doc.createElement('input');
  const list = doc.createElement('ul');
  const error = doc.createElement('small');
  box.className = 'address-search';
  input.id = select.id + '-search';
  input.placeholder = 'Tìm ' + label;
  input.autocomplete = 'off';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-required', 'true');
  list.id = select.id + '-options';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', label);
  error.id = select.id + '-error';
  error.setAttribute('role', 'status');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-describedby', [error.id, select.getAttribute('aria-describedby')].filter(Boolean).join(' '));
  select.labels[0].htmlFor = input.id;
  select.hidden = true;
  select.required = false;
  select.after(box);
  box.append(input, list, error);
  let active = -1;

  function warn(message = '') {
    error.textContent = message;
    error.hidden = !message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }
  function sync() {
    close();
    warn();
    input.disabled = select.disabled;
    input.value = select.value ? select.selectedOptions[0].textContent : '';
    input.placeholder = select.disabled ? select.options[0]?.textContent || '' : 'Tìm ' + label;
  }
  function show() {
    close();
    const query = select.value ? '' : fold(input.value);
    const matches = [...select.options].filter(o => o.value && fold(o.textContent).includes(query));
    list.replaceChildren(...matches.map(option => {
      const item = doc.createElement('li');
      item.id = list.id + '-' + option.value;
      item.dataset.code = option.value;
      item.textContent = option.textContent;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(option.selected));
      return item;
    }));
    list.hidden = !matches.length;
    input.setAttribute('aria-expanded', String(!list.hidden));
    warn(!matches.length ? 'Không tìm thấy ' + label + ' phù hợp.' : '');
  }
  function choose(item) {
    if (!item || list.hidden) return;
    if (select.value === item.dataset.code) return close();
    select.value = item.dataset.code;
    select.dispatchEvent(new view.Event('change', {bubbles:true}));
  }
  function validate() {
    if (select.disabled || select.value) return true;
    if (error.hidden) warn('Vui lòng chọn ' + label + ' trong danh sách.');
    return false;
  }
  input.addEventListener('focus', () => { if (select.value) input.select(); show(); });
  input.addEventListener('click', () => { if (list.hidden) show(); });
  input.addEventListener('input', () => {
    if (select.value) {
      const query = input.value;
      select.value = '';
      select.dispatchEvent(new view.Event('change', {bubbles:true}));
      input.value = query;
    }
    show();
  });
  input.addEventListener('blur', () => { close(); validate(); });
  list.addEventListener('mousedown', event => event.preventDefault());
  list.addEventListener('click', event => choose(event.target.closest('[role=option]')));
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      close();
    } else if (event.key === 'Enter' && !list.hidden) {
      event.preventDefault();
      if (active >= 0 || list.children.length === 1) choose(list.children[Math.max(0, active)]);
      else if (select.value) close();
      else validate();
    } else if (['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      if (list.hidden) show();
      if (!list.children.length) return;
      active = Math.max(0, Math.min(list.children.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1)));
      const item = list.children[active];
      for (const node of list.children) node.setAttribute('aria-selected', String(node === item));
      input.setAttribute('aria-activedescendant', item.id);
      item.scrollIntoView?.({block:'nearest'});
    }
  });
  select.addEventListener('change', sync);
  new view.MutationObserver(sync).observe(select, { childList:true, attributes:true, attributeFilter:['disabled'] });
  sync();
  return { validate, warn, sync };
}
