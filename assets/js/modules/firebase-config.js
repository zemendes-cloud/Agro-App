// Configuração e inicialização do Firebase (projeto agro-app-f88c2).
// Os valores da configuração web não são segredos: a segurança vem das
// regras do Firestore, não de esconder esta chave.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-storage.js";

export const firebaseConfig = {
  apiKey: "AIzaSyBPLajqVPhSzHzkkABqwhJaDUQ_ZsQdS8Y",
  authDomain: "agro-app-f88c2.firebaseapp.com",
  projectId: "agro-app-f88c2",
  storageBucket: "agro-app-f88c2.firebasestorage.app",
  messagingSenderId: "975505705891",
  appId: "1:975505705891:web:ff438e9f25d1fa42ad2816"
};

export const app = initializeApp(firebaseConfig);

// Cache local: as plantas continuam visíveis quando o telemóvel está sem rede.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

export const auth = getAuth(app);
export const storage = getStorage(app);
