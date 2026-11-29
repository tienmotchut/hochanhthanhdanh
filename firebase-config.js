/* Cấu hình Firebase cho bản GitHub Pages (đăng nhập Google + lưu tiến trình trên Firestore).
   Khi mở trên claude.ai, web dùng bộ nhớ của Claude và bỏ qua cấu hình này. */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyB-iRLmYcupm9ev5fvKjLpK3ej8K_bxSrU",
  authDomain: "hoc-hanh-9b938.firebaseapp.com",
  projectId: "hoc-hanh-9b938",
  storageBucket: "hoc-hanh-9b938.firebasestorage.app",
  messagingSenderId: "187332039466",
  appId: "1:187332039466:web:640bdfe70f2405c8f1c453"
};

/* Khoá công khai Web Push (Firebase → Cài đặt dự án → Cloud Messaging → Web Push certificates → Key pair).
   Dán vào giữa hai dấu nháy để bật nhắc học trên điện thoại khi đã tắt web. */
window.FIREBASE_VAPID = "";
