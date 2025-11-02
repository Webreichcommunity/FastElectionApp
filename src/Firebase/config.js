// src/Firebase/config.js
import { initializeApp } from "firebase/app";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDZWd-2zpb4QQrOtqOcBCAhq1G1XSIWKm0",
  authDomain: "fastelectionapp-7e0d7.firebaseapp.com",
  projectId: "fastelectionapp-7e0d7",
  storageBucket: "fastelectionapp-7e0d7.firebasestorage.app",
  messagingSenderId: "116878848951",
  appId: "1:116878848951:web:b257560b12c1924f3dae32"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firestore with offline persistence and long polling
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  }),
  experimentalForceLongPolling: true, // better for low-speed networks
  useFetchStreams: false,
});

export { db };