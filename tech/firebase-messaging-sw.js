/* 기사앱 알림 받기 (Firebase) — 화면이 꺼져 있을 때 알림을 띄운다. 저장(캐시)은 하지 않음 (늘 최신 화면) */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: 'AIzaSyCe9DETXB4cLEwpI_2KsQ_21QRTky4-on4',
  authDomain: 'andong-yanmar.firebaseapp.com',
  projectId: 'andong-yanmar',
  storageBucket: 'andong-yanmar.firebasestorage.app',
  messagingSenderId: '1079503655490',
  appId: '1:1079503655490:web:e25927717bbbf2df6dd3db'
});
firebase.messaging();   // 서버가 보내는 webpush.notification 은 Firebase 가 알아서 띄우고, 누르면 fcm_options.link 로 연다
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
