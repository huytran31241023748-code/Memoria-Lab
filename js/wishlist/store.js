import {apiRequest} from '../core/api-client.js';
const GUEST_KEY = 'memoria_wishlist_guest';
export function createWishlistStore(view,{request=apiRequest}={}) {
  let ids=new Set(), user=null, state='idle', generation=0;
  const listeners=new Set();
  const emit=()=>listeners.forEach(fn=>fn());
  const valid=id=>Number.isSafeInteger(id)&&id>0&&id<=2147483647;
  function readGuestIds() {
    try {
      const saved = JSON.parse(view.localStorage.getItem(GUEST_KEY));
      return new Set(Array.isArray(saved) ? saved.filter(valid) : []);
    } catch {
      return new Set();
    }
  }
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
    } catch(error){
      if (version!==generation) return;
      if (error.status===401) {user=null;state='guest';ids=readGuestIds();emit();return;}
      state='error';ids=new Set();emit();throw error;
    }
  }
  async function toggle(id){
    if (!valid(id)) throw new Error('INVALID_PRODUCT');
    if (state==='guest') {
      const guestIds = readGuestIds();
      if (guestIds.has(id)) guestIds.delete(id);
      else guestIds.add(id);
      view.localStorage.setItem(GUEST_KEY, JSON.stringify([...guestIds]));
      ids = guestIds;
      emit();
      return;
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
