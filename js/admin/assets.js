// Quản lý tài nguyên Studio qua API: lọc, phân trang, xem chi tiết và upload trước khi lưu metadata.
import {apiRequest} from '../core/api-client.js';

const labels={template:'Mẫu / Khung',sticker:'Sticker',background:'Nền',font:'Font'};
const stamp=new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'});
const markup=`<h1 id="admin-assets-heading" tabindex="-1">Tài nguyên</h1>
 <p class="admin-assets-intro">Quản lý kho mẫu, sticker, nền và font dùng trong Studio.</p>
 <div class="admin-assets-stats"><div><span>Tổng tài nguyên</span><strong data-total>—</strong></div><div><span>Đang cung cấp</span><strong data-active>—</strong></div><div><span>Ngừng cung cấp</span><strong data-inactive>—</strong></div></div>
 <div class="admin-assets-toolbar"><div class="admin-assets-tabs" role="group" aria-label="Loại tài nguyên">
  <button type="button" data-type="" aria-pressed="true">Tất cả</button><button type="button" data-type="template">Mẫu / Khung</button>
  <button type="button" data-type="sticker">Sticker</button><button type="button" data-type="background">Nền</button><button type="button" data-type="font">Font</button></div>
  <form data-search-form role="search"><input id="admin-assets-search" name="search" type="search" aria-label="Tìm tên hoặc mã tài nguyên" placeholder="Tìm tên hoặc mã tài nguyên…"><button type="submit" class="admin-assets-search-submit" aria-label="Tìm kiếm"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.8" cy="10.8" r="6.4"></circle><path d="m15.5 15.5 5 5"></path></svg></button></form>
  <button type="button" data-filter-open aria-expanded="false">Bộ lọc</button><button type="button" class="admin-assets-primary" data-add>+ Thêm tài nguyên</button></div>
 <form data-filter class="admin-assets-filter" hidden><label>Loại tài nguyên<select name="type"><option value="">Tất cả loại</option><option value="template">Mẫu / Khung</option><option value="sticker">Sticker</option><option value="background">Nền</option><option value="font">Font</option></select></label>
  <label>Sản phẩm tương thích<select name="product_id"><option value="">Tất cả sản phẩm</option><option value="1">SP1</option><option value="2">SP2</option><option value="3">SP3</option><option value="4">SP4</option><option value="5">SP5</option><option value="6">SP6</option><option value="7">SP7</option><option value="8">SP8</option></select></label>
  <label>Trạng thái<select name="status"><option value="">Tất cả</option><option value="active">Đang cung cấp</option><option value="inactive">Ngừng cung cấp</option></select></label>
  <div><button type="reset">Đặt lại</button><button type="submit" class="admin-assets-primary">Áp dụng</button></div></form>
 <p data-notice role="status" hidden></p><p data-loading role="status">Đang tải tài nguyên…</p>
 <div data-results hidden><div class="admin-assets-table-wrap"><table><thead><tr><th>Thumbnail</th><th>Mã tài nguyên</th><th>Tên tài nguyên</th><th>Loại</th><th>Sản phẩm tương thích</th><th>Ngày cập nhật</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody data-rows></tbody></table></div><div class="admin-assets-cards" data-cards></div>
  <div class="admin-assets-pagination"><span data-count></span><div><button type="button" data-prev>Trước</button><span data-page></span><button type="button" data-next>Sau</button></div></div></div>
 <div class="admin-assets-empty" data-empty hidden><strong data-empty-title></strong><p data-empty-copy></p><button type="button" data-empty-action>Thử lại</button></div>
 <div data-overlay class="admin-assets-overlay" hidden></div><aside data-drawer class="admin-assets-drawer" role="dialog" aria-modal="true" aria-labelledby="admin-assets-drawer-title" hidden><header><h2 id="admin-assets-drawer-title">Chi tiết tài nguyên</h2><button type="button" data-drawer-close aria-label="Đóng">×</button></header><div data-detail></div><footer><button type="button" data-status>Ngừng cung cấp</button><button type="button" data-drawer-close>Đóng</button><button type="button" class="admin-assets-primary" data-edit>Chỉnh sửa</button></footer></aside>
 <dialog data-dialog class="admin-assets-dialog"><form data-form><h2 data-form-title>Thêm tài nguyên</h2><label>Mã tài nguyên<input name="code" required maxlength="64"></label><label>Tên tài nguyên<input name="name" required maxlength="200"></label>
  <label>Loại<select name="type"><option value="template">Mẫu / Khung</option><option value="sticker">Sticker</option><option value="background">Nền</option><option value="font">Font</option></select></label>
  <label>File tài nguyên<input name="file" type="file" accept=".png,.jpg,.jpeg,.webp,.ttf,.otf"></label><small>PNG, JPEG, WebP hoặc TTF/OTF; tối đa 10 MB. SVG mới chưa hỗ trợ tải lên.</small>
  <label>Nguồn<input name="source_url" type="url" placeholder="https://…"></label><label>Thông tin license<input name="license_source" maxlength="1000"></label>
  <label>License<select name="license_status"><option value="pending">Chờ xác nhận</option><option value="confirmed">Đã xác nhận</option><option value="rejected">Không hợp lệ</option></select></label>
  <label>Sản phẩm/thành phần tương thích<input name="products" placeholder="1:1, 8:1"></label>
  <div data-template-fields><label>Phiên bản mẫu<input name="template_version" type="number" min="1" value="1"></label><label>Khổ mẫu<select name="physical_size"><option value="5x15">5x15</option><option value="10x15">10x15</option><option value="A5">A5</option></select></label><label>Cấu hình mẫu JSON<textarea name="config_json" rows="6"></textarea></label></div>
  <label class="admin-assets-checkbox"><input name="is_active" type="checkbox"> Đang cung cấp</label><p data-form-error role="alert" hidden></p><footer><button type="button" data-form-cancel>Hủy</button><button type="submit" class="admin-assets-primary">Lưu tài nguyên</button></footer></form></dialog>
 <dialog data-confirm class="admin-assets-dialog admin-assets-confirm"><h2>Ngừng cung cấp tài nguyên?</h2><p>Tài nguyên sẽ không còn được chọn cho thiết kế mới. Thiết kế và đơn đã lưu vẫn giữ lịch sử.</p><footer><button type="button" data-confirm-cancel>Hủy</button><button type="button" data-confirm-submit>Ngừng cung cấp</button></footer></dialog>`;

function preview(item,admin=false){
 const kind=item.type==='template'?'template':'asset';
 if(item.file_id||item.preview_file_id)return `/api/${admin?'admin/':''}assets/${kind}/${item.id||item.asset_id||item.template_id}/media`;
 const path=item.public_path||item.preview_path;
 return typeof path==='string'&&/^assets\/studio\/[\w./-]+$/.test(path)?`/${path}`:null;
}
function node(document,tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;}
function media(document,item){const box=node(document,'span',undefined,'admin-assets-thumb');const src=preview(item,true);
 if(item.type==='font'){box.textContent='Aa';box.classList.add('is-font');
  if(src&&document.defaultView?.FontFace){const family=`AdminAsset${item.id||item.asset_id||item.template_id}`;
   new document.defaultView.FontFace(family,`url(${src})`).load().then(face=>{
    document.fonts.add(face);if(box.isConnected)box.style.fontFamily=`"${family}", Georgia, serif`;
   }).catch(()=>{});}}
 else if(src){const img=node(document,'img');img.src=src;img.alt='';img.loading='lazy';img.onerror=()=>{img.remove();box.textContent='◇';};box.append(img);}
 else box.textContent='◇';return box;}
function parseProducts(value){if(!value.trim())return [];return value.split(',').map(part=>{const m=/^\s*([1-9]\d*):([1-9]\d*)\s*$/.exec(part);if(!m)throw Error('Nhập sản phẩm theo dạng 1:1, 8:2.');return {product_id:Number(m[1]),component_no:Number(m[2])};});}

export function manageAdminAssets(root,request=apiRequest){
 if(root.dataset.assetsMounted)return;root.dataset.assetsMounted='true';
 root.classList.add('admin-assets');root.innerHTML=markup;
 const d=root.ownerDocument,v=d.defaultView,$=s=>root.querySelector(s),panel=root.closest('[data-admin-panel]');
 const state={type:'',search:'',product_id:'',status:'',page:1};let generation=0,abort,selected,editing,returnFocus,requestId,uploadedFileId,uploadedFile;
 const setNotice=(message)=>{const el=$('[data-notice]');el.textContent=message;el.hidden=!message;};
 const setBusy=busy=>{$('[data-loading]').hidden=!busy;$('[data-results]').hidden=busy;$('[data-empty]').hidden=true;};
 function empty(title,copy,action){$('[data-results]').hidden=true;$('[data-empty]').hidden=false;$('[data-empty-title]').textContent=title;
  $('[data-empty-copy]').textContent=copy;$('[data-empty-action]').textContent=action;}
 function row(item){const tr=node(d,'tr');const cells=[media(d,item),item.code,item.template_version?`${item.name} · v${item.template_version}`:item.name,labels[item.type]||item.type,
  item.product_labels||'Tất cả',item.updated_at?stamp.format(new Date(item.updated_at)):'—',
  item.is_active?'Đang cung cấp':'Ngừng cung cấp'];
  for(const value of cells){const td=node(d,'td');td.append(value instanceof v.Node?value:d.createTextNode(value));tr.append(td);}
  const action=node(d,'td');for(const [label,fn] of [['Xem',()=>openDetail(item)],['Sửa',()=>openForm(item)]]){
   const button=node(d,'button',label);button.type='button';button.addEventListener('click',fn);action.append(button);}tr.append(action);return tr;}
 function card(item){const card=node(d,'article',undefined,'admin-assets-card');card.append(media(d,item));const body=node(d,'div');
  body.append(node(d,'strong',item.name),node(d,'small',`${item.code} · ${labels[item.type]||item.type}${item.template_version?` · v${item.template_version}`:''}`),
   node(d,'span',item.is_active?'Đang cung cấp':'Ngừng cung cấp','admin-assets-badge'));
  card.append(body);const actions=node(d,'div');for(const [label,fn] of [['Xem',()=>openDetail(item)],['Sửa',()=>openForm(item)]]){
   const b=node(d,'button',label);b.type='button';b.addEventListener('click',fn);actions.append(b);}card.append(actions);return card;}
 // Hủy lượt tải cũ và kiểm tra generation để phản hồi chậm không ghi đè bộ lọc mới.
 async function load(){if(panel.hidden)return;const n=++generation;abort?.abort();abort=new AbortController();setBusy(true);setNotice('');
  const query=new URLSearchParams({page:String(state.page),page_size:'10'});
  for(const key of ['type','search','product_id','status'])if(state[key])query.set(key,state[key]);
  try{const result=await request(`admin/assets?${query}`,{signal:abort.signal,cache:'no-store'});if(n!==generation)return;
   const data=result.data;$('[data-total]').textContent=String(data.summary.total||0);$('[data-active]').textContent=String(data.summary.active||0);
   $('[data-inactive]').textContent=String(data.summary.inactive||0);$('[data-loading]').hidden=true;
   if(!data.items.length){const filtered=Boolean(state.search||state.type||state.product_id||state.status);
    empty(filtered?'Không tìm thấy tài nguyên':'Chưa có tài nguyên',filtered?'Thử thay đổi từ khóa hoặc bộ lọc.':'Kho tài nguyên chưa có dữ liệu.',filtered?'Đặt lại bộ lọc':'Thêm tài nguyên');return;}
   $('[data-rows]').replaceChildren(...data.items.map(row));$('[data-cards]').replaceChildren(...data.items.map(card));
   $('[data-count]').textContent=`Hiển thị ${(state.page-1)*10+1}–${Math.min(state.page*10,data.total)} trong ${data.total} tài nguyên`;
   $('[data-page]').textContent=`Trang ${state.page} / ${Math.ceil(data.total/10)}`;
   $('[data-prev]').disabled=state.page<=1;$('[data-next]').disabled=state.page*10>=data.total;
   $('[data-results]').hidden=false;
  }catch(error){if(n!==generation||error.name==='AbortError')return;$('[data-loading]').hidden=true;
   empty('Không thể tải tài nguyên','Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại.','Thử lại');}
 }
 function closeDrawer(){const drawer=$('[data-drawer]');drawer.hidden=true;$('[data-overlay]').hidden=true;returnFocus?.focus();}
 async function openDetail(item){selected=item;returnFocus=d.activeElement;const drawer=$('[data-drawer]');drawer.hidden=false;$('[data-overlay]').hidden=false;
  $('[data-detail]').replaceChildren(node(d,'p','Đang tải chi tiết…'));drawer.querySelector('[data-drawer-close]').focus();
  try{const kind=item.type==='template'?'template':'asset';const result=await request(`admin/assets/${kind}/${item.id}`,{cache:'no-store'});
   if(drawer.hidden)return;selected={...result.data,id:item.id};$('[data-status]').textContent=selected.is_active?'Ngừng cung cấp':'Bật lại';const content=$('[data-detail]');content.replaceChildren();
   const image=media(d,selected);image.classList.add('admin-assets-preview');content.append(image);
   for(const [label,value] of [['Tên',selected.name],['Mã',selected.code],['Loại',labels[selected.type]],
    ['Trạng thái',selected.is_active?'Đang cung cấp':'Ngừng cung cấp'],['License',selected.license_status],
    ['Nguồn',selected.source_url||'—'],['Thông tin license',selected.license_source||'—'],
    ['Phiên bản',selected.template_version?`v${selected.template_version}`:'—'],['Khổ',selected.physical_size||'—'],
    ['Sản phẩm',selected.products?.length?selected.products.map(p=>`SP${p.product_id}:${p.component_no}`).join(', '):'Tất cả'],
    ['Dữ liệu lịch sử',selected.in_history?'Đang được tham chiếu':'Chưa có tham chiếu']]){
     const line=node(d,'p');line.append(node(d,'strong',`${label}: `),d.createTextNode(value||'—'));content.append(line);}
  }catch{if(!drawer.hidden)$('[data-detail]').textContent='Không thể tải chi tiết. Đóng và thử lại.';}
 }
 function closeForm(){const dialog=$('[data-dialog]');dialog.close();returnFocus?.focus();}
 async function openForm(item){if(item&&(!item.products||!item.updated_at)){await openDetail(item);item=selected;closeDrawer();}
  editing=item||null;returnFocus=d.activeElement;requestId=v.crypto.randomUUID();uploadedFileId=null;uploadedFile=null;
  const form=$('[data-form]');form.reset();form.elements.type.disabled=Boolean(item);form.elements.code.readOnly=Boolean(item);
  form.elements.code.value=item?.code||'';form.elements.name.value=item?.name||'';form.elements.type.value=item?.type||'template';
  form.elements.source_url.value=item?.source_url||'';form.elements.license_source.value=item?.license_source||'';
  form.elements.license_status.value=item?.license_status||'pending';form.elements.is_active.checked=Boolean(item?.is_active);
  form.elements.products.value=item?.products?.map(p=>`${p.product_id}:${p.component_no}`).join(', ')||'';
  form.elements.template_version.value=item?.template_version||1;form.elements.physical_size.value=item?.physical_size||'5x15';
  form.elements.config_json.value=item?.config_json||'';$('[data-template-fields]').hidden=form.elements.type.value!=='template';
  $('[data-form-title]').textContent=item?'Chỉnh sửa tài nguyên':'Thêm tài nguyên';$('[data-form-error]').hidden=true;
  $('[data-dialog]').showModal();form.elements.name.focus();}
 async function save(event){event.preventDefault();const form=event.currentTarget,error=$('[data-form-error]'),submit=form.querySelector('[type=submit]');
  error.hidden=true;submit.disabled=true;
  try{const file=form.elements.file.files[0];
   // Kết quả upload chỉ tái sử dụng cho đúng đối tượng File đang chọn; đổi file phải upload lại.
   if(file!==uploadedFile){uploadedFileId=null;uploadedFile=null;}
   if(file&&!uploadedFileId){
    if(file.size>10_000_000)throw Error('File vượt 10 MB.');
    const mime=file.type||({ttf:'font/ttf',otf:'font/otf'}[file.name.split('.').pop().toLowerCase()]);
    const response=await fetch('/api/admin/assets/upload',{method:'POST',headers:{'Content-Type':mime},body:file,credentials:'same-origin'});
    const payload=await response.json();if(!response.ok)throw Error(payload?.error?.message||'Không thể tải file lên.');
    if(form.elements.file.files[0]!==file)throw Error('File đã thay đổi. Vui lòng lưu lại với file đang chọn.');
    uploadedFileId=payload.data.file_id;uploadedFile=file;}
   const type=form.elements.type.value,products=parseProducts(form.elements.products.value);
   const body={code:form.elements.code.value,name:form.elements.name.value,type,file_id:uploadedFileId,
    source_url:form.elements.source_url.value,license_source:form.elements.license_source.value,
    license_status:form.elements.license_status.value,is_active:form.elements.is_active.checked,products,
    template_version:Number(form.elements.template_version.value),physical_size:form.elements.physical_size.value,
    config_json:form.elements.config_json.value,request_id:requestId};
   const kind=type==='template'?'template':'asset';if(editing)body.expected_updated_at=editing.updated_at;
   await request(editing?`admin/assets/${kind}/${editing.id}`:'admin/assets',{method:editing?'PUT':'POST',body:JSON.stringify(body)});
   closeForm();setNotice(editing?'Đã cập nhật tài nguyên.':'Đã thêm tài nguyên.');load();
  }catch(e){error.textContent=e.message||'Không thể lưu tài nguyên.';error.hidden=false;}finally{submit.disabled=false;}
 }
 async function deactivate(){if(!selected)return;const button=$('[data-confirm-submit]');button.disabled=true;
  try{const kind=selected.type==='template'?'template':'asset';await request(`admin/assets/${kind}/${selected.id}/status`,
    {method:'PATCH',body:JSON.stringify({is_active:false})});$('[data-confirm]').close();closeDrawer();setNotice('Đã ngừng cung cấp tài nguyên.');load();
  }catch(e){$('[data-confirm]').close();setNotice(e.message||'Không thể cập nhật trạng thái.');}finally{button.disabled=false;}}
 async function activate(){if(!selected)return;const kind=selected.type==='template'?'template':'asset';
  try{await request(`admin/assets/${kind}/${selected.id}/status`,{method:'PATCH',body:JSON.stringify({is_active:true})});
   closeDrawer();setNotice('Đã bật lại tài nguyên.');load();}catch(e){setNotice(e.message||'Không thể bật lại tài nguyên.');}}
 root.querySelectorAll('[data-type]').forEach(button=>button.addEventListener('click',()=>{state.type=button.dataset.type;state.page=1;
  root.querySelectorAll('[data-type]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));load();}));
 let timer;$('[data-search-form]').addEventListener('submit',e=>{e.preventDefault();clearTimeout(timer);state.search=$('#admin-assets-search').value.trim();state.page=1;load();});
 $('#admin-assets-search').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{state.search=$('#admin-assets-search').value.trim();state.page=1;load();},300);});
 $('[data-filter-open]').addEventListener('click',()=>{const filter=$('[data-filter]');filter.hidden=!filter.hidden;$('[data-filter-open]').setAttribute('aria-expanded',String(!filter.hidden));});
 $('[data-filter]').addEventListener('submit',e=>{e.preventDefault();const f=e.currentTarget;state.product_id=f.elements.product_id.value;state.status=f.elements.status.value;
  state.type=f.elements.type.value;state.page=1;root.querySelectorAll('[data-type]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===state.type)));f.hidden=true;load();});
 $('[data-filter]').addEventListener('reset',()=>{state.product_id='';state.status='';state.type='';state.page=1;setTimeout(load,0);});
 $('[data-prev]').addEventListener('click',()=>{state.page--;load();});$('[data-next]').addEventListener('click',()=>{state.page++;load();});
 $('[data-empty-action]').addEventListener('click',()=>{if($('[data-empty-action]').textContent==='Thêm tài nguyên')openForm();
  else if($('[data-empty-action]').textContent==='Đặt lại bộ lọc'){state.search=state.type=state.status=state.product_id='';state.page=1;load();}else load();});
 $('[data-add]').addEventListener('click',()=>openForm());$('[data-edit]').addEventListener('click',()=>{const item=selected;closeDrawer();openForm(item);});
 $('[data-status]').addEventListener('click',()=>{if(selected?.is_active)$('[data-confirm]').showModal();else activate();});
 root.querySelectorAll('[data-drawer-close]').forEach(b=>b.addEventListener('click',closeDrawer));$('[data-overlay]').addEventListener('click',closeDrawer);
 $('[data-form]').addEventListener('submit',save);$('[data-form-cancel]').addEventListener('click',closeForm);
 $('[data-form]').elements.type.addEventListener('change',e=>{$('[data-template-fields]').hidden=e.target.value!=='template';});
 $('[data-confirm-cancel]').addEventListener('click',()=>$('[data-confirm]').close());$('[data-confirm-submit]').addEventListener('click',deactivate);
 $('[data-drawer]').addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();closeDrawer();return;}
  if(e.key!=='Tab')return;
  const controls=[...$('[data-drawer]').querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')];
  const first=controls[0],last=controls.at(-1);
  if(!first)return;
  if(e.shiftKey&&(d.activeElement===first||!$('[data-drawer]').contains(d.activeElement))){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&(d.activeElement===last||!$('[data-drawer]').contains(d.activeElement))){e.preventDefault();first.focus();}
 });
 panel.addEventListener('admin:pagechange',()=>{if(panel.hidden){abort?.abort();return;}load();});
 if(!panel.hidden)load();
}

const root=typeof document==='undefined'?null:document.querySelector('#admin-assets-content');
if(root)manageAdminAssets(root);
