import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, getDoc, updateDoc, doc, query, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
const firebaseConfig = {
  apiKey: "AIzaSyDTUD0wxZCLe4-YW3qZAK8FBWNnV6kEPX0",
  authDomain: "clutch-app-2fdf2.firebaseapp.com",
  projectId: "clutch-app-2fdf2",
  storageBucket: "clutch-app-2fdf2.firebasestorage.app",
  messagingSenderId: "1052156417047",
  appId: "1:1052156417047:web:fbba3084bf7d879d50b852"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

window.db = db;
window.firestoreModules = { 
  collection, 
  addDoc, 
  getDocs,
  getDoc,
  updateDoc, 
  doc, 
  query, 
  orderBy 
};