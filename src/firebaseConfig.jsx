import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

// Configuration Firebase - Remplacez par vos propres clés
const firebaseConfig = {
  apiKey: "AIzaSyCX021k2Wq2mrhP1heQtNR6EYYRox4JF9k",

  authDomain: "smart-recycle-hub-a984e.firebaseapp.com",

  projectId: "smart-recycle-hub-a984e",

  storageBucket: "smart-recycle-hub-a984e.firebasestorage.app",

  messagingSenderId: "745783585769",

  appId: "1:745783585769:web:ea205fa62c4161a63db978",

  measurementId: "G-D246CMZQR9",

  databaseURL: "https://smart-recycle-hub-a984e-default-rtdb.europe-west1.firebasedatabase.app/"
};

// Initialiser Firebase
const app = initializeApp(firebaseConfig);

// Initialiser Realtime Database
export const database = getDatabase(app);

export default app;
