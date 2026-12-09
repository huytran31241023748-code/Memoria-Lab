// Điểm vào trang auth; các phần được thực hiện trong js/account/.
export * from "../account/index.js";
import { mountAuthPage } from '../account/auth-page.js';
if (typeof document !== 'undefined') mountAuthPage(document);
