// Điểm vào trang account; các phần được thực hiện trong js/account/.
export * from "../account/index.js";
import { mountAccountProfile, mountPasswordChange } from '../account/profile.js';
import { mountAccountAddresses } from '../account/addresses.js';
import { mountAccountAvatar } from '../account/avatar.js';

if (typeof document !== 'undefined') {
  mountAccountProfile(document);
  mountPasswordChange(document);
  mountAccountAddresses(document);
  mountAccountAvatar(document);
}
