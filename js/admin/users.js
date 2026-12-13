import { apiRequest } from '../core/api-client.js';

// Cường gắn vào #admin-users-content; danh sách chỉ đọc dữ liệu được API cho phép.
export function manageAdminUsers({root, request = apiRequest}) {
  if (!root) throw new Error('ADMIN_USERS_ROOT_REQUIRED');
  const document = root.ownerDocument;
  let page = 1, generation = 0;
  const node = (tag, value) => { const el = document.createElement(tag); if (value != null) el.textContent = String(value); return el; };
  async function load() {
    const version = ++generation;
    root.replaceChildren(node('p', 'Đang tải người dùng…'));
    try {
      const result = await request(`admin/users?page=${page}&limit=20`, {cache:'no-store'});
      if (!result?.success || !Array.isArray(result.data?.users)) throw new Error('INVALID_RESPONSE');
      if (version !== generation) return;
      const {users,total,limit} = result.data;
      if (!users.length) { root.replaceChildren(node('p', 'Chưa có người dùng.')); return; }
      const table=node('table'); const head=node('thead'); const heading=node('tr');
      for (const text of ['Mã','Họ tên','Email','Điện thoại','Ngày sinh','Giới tính','Ngày tạo tài khoản','Vai trò','Trạng thái','Thao tác']) heading.append(node('th',text));
      head.append(heading); const body=node('tbody');
      for (const user of users) {
        const row=node('tr');
        const genders = {male:'Nam', female:'Nữ', other:'Khác'};
        for (const value of [user.user_id,user.display_name,user.email,user.phone || '—',user.birth_date || '—',genders[user.gender] || '—',user.created_at ? user.created_at.split('-').reverse().join('/') : '—',user.role === 'admin' ? 'Admin' : 'Customer',user.status === 'active' ? 'Hoạt động' : user.status]) row.append(node('td',value));
        const action=node('td'); const button=node('button',user.status==='active'?'Khóa':'Mở khóa');
        button.type='button'; button.disabled=!['active','locked'].includes(user.status) || user.user_id === result.data.current_user_id;
        if (user.user_id === result.data.current_user_id) button.title = 'Không thể tự khóa tài khoản đang đăng nhập.';
        button.addEventListener('click',async()=>{
          const status=user.status==='active'?'locked':'active';
          if(!document.defaultView.confirm(`${status==='locked'?'Khóa':'Mở khóa'} tài khoản ${user.display_name}?`)) return;
          button.disabled=true;
          try { const result=await request(`admin/users/${user.user_id}/status`,{method:'PATCH',body:JSON.stringify({status})}); if(!result?.success) throw new Error('UPDATE_FAILED'); await load(); }
          catch { button.disabled=false; feedback.textContent='Không cập nhật được tài khoản. Vui lòng thử lại.'; }
        });
        action.append(button); row.append(action); body.append(row);
      }
      table.append(head,body);
      const wrapper=node('div'); wrapper.className='admin-users-table'; wrapper.append(table);
      const nav=node('div'); const prev=node('button','Trang trước'); const next=node('button','Trang sau');
      prev.type=next.type='button'; prev.disabled=page<=1; next.disabled=page*limit>=total;
      prev.addEventListener('click',()=>{page--;load();}); next.addEventListener('click',()=>{page++;load();});
      const feedback=node('p'); feedback.setAttribute('role','status');
      nav.append(prev,node('span',` Trang ${page} `),next); root.replaceChildren(wrapper,nav,feedback);
    } catch (error) {
      if (version !== generation) return;
      const message=error.status===401?'Vui lòng đăng nhập lại.':error.status===403?'Bạn không có quyền xem người dùng.':'Không tải được người dùng. Vui lòng thử lại.';
      const retry=node('button','Thử lại');retry.type='button';retry.addEventListener('click',load);
      root.replaceChildren(node('p',message),retry);
    }
  }
  return {load, dispose(){generation++;root.replaceChildren();}};
}

export function mountAdminUsers(doc) {
  const panel = doc.querySelector('[data-admin-panel="users"]');
  const root = doc.querySelector('#admin-users-content');
  if (!panel || !root || panel.dataset.usersBound) return;
  panel.dataset.usersBound = 'true';
  const users = manageAdminUsers({root});
  const open = () => { if (!panel.hidden) users.load(); };
  doc.addEventListener('admin:pagechange', open);
  open();
}

if (typeof document !== 'undefined') mountAdminUsers(document);
