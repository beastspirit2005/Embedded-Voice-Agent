// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import {getAuth,GoogleAuthProvider} from "firebase/auth";

const firebaseConfig = {
  apiKey:import.meta.env.VITE_FIREBASE_API_KEY ,
  authDomain: "ronin-ai-3ee7a.firebaseapp.com",
  projectId: "ronin-ai-3ee7a",
  storageBucket: "ronin-ai-3ee7a.firebasestorage.app",
  messagingSenderId: "264181931007",
  appId: "1:264181931007:web:b534a64a95437922fc65ca",
  measurementId: "G-G02MNZRZ4Q"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

export{auth,provider};

