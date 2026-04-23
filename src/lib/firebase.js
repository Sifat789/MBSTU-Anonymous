import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC_Fa61H_hnj02ru3IAGugs_8Uwwi7UNy8",
  authDomain: "mbstu-anonymous.firebaseapp.com",
  projectId: "mbstu-anonymous",
  storageBucket: "mbstu-anonymous.appspot.com",
  messagingSenderId: "155995711146",
  appId: "1:155995711146:web:ed8d5f1672285b8250d2d3"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
