import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
// A missing optional field on a product must never make an order fail.
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true }, (firebaseConfig as any).firestoreDatabaseId || 'ai-studio-1a2f6bae-5eda-4f23-866f-20423f54c4dd');
export const auth = getAuth();
