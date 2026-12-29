// Import the functions you need from the SDKs you need
import { initializeApp, getApps } from "firebase/app";
import { getAuth, initializeAuth, GoogleAuthProvider, setPersistence, browserLocalPersistence, type Auth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCpmq3B74co2vLPqoTyampOrbd2eswsWhk",
  authDomain: "saas-nox.firebaseapp.com",
  projectId: "saas-nox",
  storageBucket: "saas-nox.firebasestorage.app",
  messagingSenderId: "654977639751",
  appId: "1:654977639751:web:338194d21a9305eea11862"
};

// Initialize Firebase
// Busca especificamente o app padrão ('[DEFAULT]') — assim continua funcionando mesmo
// quando existe um segundo app nomeado (ex.: 'apoio' para o material de apoio).
const app = getApps().find((a) => a.name === '[DEFAULT]') ?? initializeApp(firebaseConfig);
// Dentro da janela da Sede (uma tela do próprio site num iframe), a sessão é a mesma da página de fora.
// Ali o login só é LIDO de onde a página de fora guardou (localStorage), sem mudar de lugar: o getAuth padrão
// muda a sessão de lugar ao abrir, e a página de fora via a sessão sumir e deslogava a pessoa.
const naJanela = typeof window !== 'undefined' && (() => { try { return window.self !== window.top && window.top!.location.origin === window.location.origin; } catch { return false; } })();
let auth: Auth;
if (naJanela) { try { auth = initializeAuth(app, { persistence: browserLocalPersistence }); } catch { auth = getAuth(app); } } else {
  auth = getAuth(app);
  // Garantir persistência local para a sessão não sumir ao fechar aba ou ficar muito tempo inativo
  setPersistence(auth, browserLocalPersistence).catch(() => {});
}
const db = getFirestore(app);
const storage = getStorage(app);

// Configurar provedor do Google
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

export { app, auth, db, storage, googleProvider }; 