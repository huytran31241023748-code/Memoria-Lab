import { apiRequest } from '../core/api-client.js';

// Cường gắn vào #admin-reviews-content; quyền ẩn/hiện được kiểm tra tại backend.
export function manageAdminReviews({root, request = apiRequest}) {
  if (!root) throw new Error('ADMIN_REVIEWS_ROOT_REQUIRED');
  const document=root.ownerDocument;
  let page=1, generation=0;
  const node=(tag,value)=>{const el=document.createElement(tag);if(value!=null)el.textContent=String(value);return el;};
  async function load() {
    const version=++generation;root.replaceChildren(node('p','Đang tải đánh giá…'));
    try {
      const result=await request(`admin/reviews?page=${page}&limit=20`,{cache:'no-store'});
      if(!result?.success || !Array.isArray(result.data?.reviews))throw new Error('INVALID_RESPONSE');
      if(version!==generation)return;
      const {reviews,total,limit}=result.data;
      if(!reviews.length){root.replaceChildren(node('p','Chưa có đánh giá.'));return;}
      const list=node('div');
      for(const review of reviews){
        const article=node('article');
        article.append(node('h3',review.product_name),node('p',`${review.display_name} · ${review.rating}/5 sao`),node('p',review.comment || 'Không có nhận xét'),node('p',review.status==='visible'?'Đang hiển thị':'Đã ẩn'));
        const form = node('form');
        const label = node('label', 'Phản hồi của cửa hàng');
        const reply = node('textarea'); reply.name = 'reply'; reply.maxLength = 1000; reply.required = true; reply.value = review.admin_reply || '';
        const submit = node('button', review.admin_reply ? 'Lưu phản hồi' : 'Gửi phản hồi'); submit.type = 'submit';
        const replyFeedback = node('p'); replyFeedback.setAttribute('role', 'status');
        label.append(reply); form.append(label, submit, replyFeedback);
        form.addEventListener('submit', async event => {
          event.preventDefault();
          if (!reply.value.trim()) { replyFeedback.textContent = 'Vui lòng nhập phản hồi.'; return; }
          submit.disabled = true;
          try {
            const result = await request(`admin/reviews/${review.review_id}/reply`, {method:'PUT', body:JSON.stringify({reply:reply.value})});
            if (!result?.success) throw new Error('REPLY_FAILED');
            replyFeedback.textContent = 'Đã lưu phản hồi.';
            submit.textContent = 'Lưu phản hồi';
          } catch { replyFeedback.textContent = 'Không lưu được phản hồi. Vui lòng thử lại.'; }
          finally { submit.disabled = false; }
        });
        article.append(form);
        for (const id of Array.isArray(review.image_ids) ? review.image_ids.slice(0,3) : []) {
          if (!Number.isSafeInteger(id) || id < 1) continue;
          const img=node('img');img.src=`/api/admin/reviews/images/${id}`;img.alt='Ảnh đánh giá';img.width=80;img.height=80;img.loading='lazy';article.append(img);
        }
        const button=node('button',review.status==='visible'?'Ẩn đánh giá':'Hiện đánh giá');
        button.type='button';button.dataset.reviewToggle='';
        const feedback=node('p');feedback.setAttribute('role','status');
        button.addEventListener('click',async()=>{
          button.disabled=true;
          try {
            const response = await request(`admin/reviews/${review.review_id}/status`,{method:'PATCH',body:JSON.stringify({status:review.status==='visible'?'hidden':'visible'})});
            if (!response?.success) throw new Error('INVALID_RESPONSE');
            await load();
          } catch {feedback.textContent='Không cập nhật được đánh giá. Vui lòng thử lại.';button.disabled=false;}
        });
        article.append(button,feedback);list.append(article);
      }
      const nav=node('div'),prev=node('button','Trang trước'),next=node('button','Trang sau');
      prev.type=next.type='button';prev.disabled=page<=1;next.disabled=page*limit>=total;
      prev.addEventListener('click',()=>{page--;load();});next.addEventListener('click',()=>{page++;load();});
      nav.append(prev,node('span',` Trang ${page} `),next);root.replaceChildren(list,nav);
    } catch(error){
      if(version!==generation)return;
      const msg=error.status===401?'Vui lòng đăng nhập lại.':error.status===403?'Bạn không có quyền xem đánh giá.':'Không tải được đánh giá. Vui lòng thử lại.';
      const retry=node('button','Thử lại');retry.type='button';retry.addEventListener('click',load);root.replaceChildren(node('p',msg),retry);
    }
  }
  return {load,dispose(){generation++;root.replaceChildren();}};
}

export function mountAdminReviews(doc) {
  const panel = doc.querySelector('[data-admin-panel="reviews"]');
  const root = doc.querySelector('#admin-reviews-content');
  if (!panel || !root || panel.dataset.reviewsBound) return;
  panel.dataset.reviewsBound = 'true';
  const reviews = manageAdminReviews({root});
  const open = () => { if (!panel.hidden) reviews.load(); };
  doc.addEventListener('admin:pagechange', open);
  open();
}

if (typeof document !== 'undefined') mountAdminReviews(document);
