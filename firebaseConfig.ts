import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAhSQlbZwj4HWjeysbf4GNDzicpIeB0CV4",
  authDomain: "its411-c0e0e.firebaseapp.com",
  projectId: "its411-c0e0e",
  storageBucket: "its411-c0e0e.firebasestorage.app",
  messagingSenderId: "225619611249",
  appId: "1:225619611249:web:d42da8997cd7eb208a95d0"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);