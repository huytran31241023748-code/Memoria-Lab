import {apiRequest} from '../core/api-client.js';
const PENDING_KEY='memoria_wishlist_pending';
export function createWishlistStore(view,{request=apiRequest,redirect=url=>view.location.assign(url)}={}) {
  let ids=new Set(), user=null, state='idle', generation=0;
  const listeners=new Set();
  const emit=()=>listeners.forEach(fn=>fn());
  const valid=id=>Number.isSafeInteger(id)&&id>0&&id<=2147483647;
  async function load(){
    const version=++generation; state='loading';ids=new Set();user=null;emit();
    try {
      const auth=await request('auth/me',{cache:'no-store'});
      if (!auth?.success || !Number.isSafeInteger(auth.data?.id)) throw new Error('INVALID_SESSION');
      if (version!==generation) return;
      user=auth.data;
      if (user.role!=='customer') {state='forbidden';emit();return;}
      const response=await request('wishlist',{cache:'no-store'});
      if (!response?.success || !Array.isArray(response.data?.product_ids) || response.data.product_ids.some(id=>!valid(id))) throw new Error('INVALID_WISHLIST');
      if (version!==generation) return;
      ids=new Set(response.data.product_ids);state='ready';emit();
      let pending;
      try { pending=JSON.parse(view.sessionStorage.getItem(PENDING_KEY)||'null'); } catch { pending=null; }
      if (pending && valid(pending.id) && Date.now()-pending.at>=0 && Date.now()-pending.at<900000) {
        if (!ids.has(pending.id)) {
          const result=await request(`wishlist/${pending.id}`,{method:'PUT',body:'{}'});
          if (!result?.success || result.data?.product_id !== pending.id || result.data?.saved !== true) throw new Error('WISHLIST_UPDATE_FAILED');
          if (version!==generation) return;
          ids.add(pending.id);emit();
        }
        view.sessionStorage.removeItem(PENDING_KEY);
      } else if (pending) view.sessionStorage.removeItem(PENDING_KEY);
    } catch(error){
      if (version!==generation) return;
      if (error.status===401) {user=null;state='guest';ids=new Set();emit();return;}
      state='error';ids=new Set();emit();throw error;
    }
  }
  async function toggle(id){
    if (!valid(id)) throw new Error('INVALID_PRODUCT');
    if (state==='guest') {
      view.sessionStorage.setItem(PENDING_KEY,JSON.stringify({id,at:Date.now()}));
      const next=view.location.pathname+view.location.search+view.location.hash;
      redirect(`/login.html?next=${encodeURIComponent(next)}`);return;
    }
    if (state!=='ready'||!user) throw new Error('WISHLIST_NOT_READY');
    const owner=user.id, version=generation, remove=ids.has(id);
    const result=await request(`wishlist/${id}`,{method:remove?'DELETE':'PUT',body:'{}'});
    if (!result?.success) throw new Error('WISHLIST_UPDATE_FAILED');
    if(version!==generation||user?.id!==owner)return;
    if(remove)ids.delete(id);else ids.add(id);emit();
  }
  return {load,toggle,has:id=>ids.has(id),ids:()=>[...ids],state:()=>state,subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn);}};
}
