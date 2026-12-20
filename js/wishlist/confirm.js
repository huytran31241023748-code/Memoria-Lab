// Trả kết quả xác nhận cho nơi gọi trước khi thay đổi danh sách yêu thích.
export function confirmRemoval(document,name) {
  return new Promise(resolve=>{
    // Dựng hộp thoại kèm tên sản phẩm để khách kiểm tra đúng mục sắp bỏ.
    const dialog=document.createElement('dialog');dialog.className='wishlist-confirm';dialog.setAttribute('aria-labelledby','wishlist-confirm-title');
    const title=document.createElement('h2');title.id='wishlist-confirm-title';title.textContent='Bỏ khỏi danh sách yêu thích?';
    const description=document.createElement('p');description.textContent=`Bạn có muốn bỏ ${name || 'sản phẩm này'} khỏi Wishlist không?`;
    const actions=document.createElement('div');actions.className='wishlist-confirm__actions';
    const cancel=document.createElement('button');cancel.type='button';cancel.className='account-action';cancel.textContent='Không';cancel.dataset.confirmCancel='';
    const yes=document.createElement('button');yes.type='button';yes.className='btn btn--primary';yes.textContent='Có, bỏ sản phẩm';yes.dataset.confirmRemove='';
    actions.append(cancel,yes);dialog.append(title,description,actions);document.body.append(dialog);
    // Mặc định giữ sản phẩm nếu khách hủy hoặc đóng hộp thoại bằng bàn phím.
    let result=false;
    cancel.addEventListener('click',()=>dialog.close());yes.addEventListener('click',()=>{result=true;dialog.close();});
    dialog.addEventListener('close',()=>{dialog.remove();resolve(result);},{once:true});dialog.showModal();cancel.focus();
  });
}
