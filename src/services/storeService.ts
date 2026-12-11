import { 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit,
  doc,
  getDoc,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Product, Category } from '../types';
import { safeSetItem, safeGetItem } from '../lib/safeStorage';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  if (errorMessage.includes('resource-exhausted') || errorMessage.includes('Quota limit exceeded')) {
    safeSetItem('firestoreDisabled', String(Date.now() + 30 * 60 * 1000));
  }
  const errInfo = {
    error: errorMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Quota protection: if Firestore said "quota exhausted", pause reads for this visitor for 30 minutes
// (previously this flag never expired and silently emptied the shop for that browser forever).
function checkFirestoreDisabled() {
  const v = safeGetItem('firestoreDisabled');
  if (!v) return false;
  const until = Number(v);
  if (Number.isFinite(until) && until > Date.now()) return true;
  try { localStorage.removeItem('firestoreDisabled'); } catch { /* ignore */ }
  return false;
}

// In-memory cache shared by every component on the page (nav, home, search…), with request de-duplication.
// Short TTL so price/stock changes from the admin panel reach customers within minutes.
const TTL_MS = 3 * 60 * 1000;
const memo = new Map<string, { t: number; p: Promise<any> }>();
function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.t < TTL_MS) return hit.p as Promise<T>;
  const p = load().catch(err => { memo.delete(key); throw err; });
  memo.set(key, { t: Date.now(), p });
  return p;
}
export function clearStoreCache() { memo.clear(); }

export const storeService = {
  async getProducts(categoryId?: string): Promise<Product[]> {
    if (checkFirestoreDisabled()) return [];
    const all = await cached('products_all', async () => {
      const snapshot = await getDocs(query(collection(db, 'products'), orderBy('createdAt', 'desc')));
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Product));
    });
    if (!categoryId || categoryId === 'all') return [...all];
    const want = categoryId.normalize('NFC');
    return all.filter(p => (p.category || '').normalize('NFC') === want);
  },

  async getCategories(): Promise<Category[]> {
    if (checkFirestoreDisabled()) return [];
    const list = await cached('categories', async () => {
      const snapshot = await getDocs(collection(db, 'categories'));
      return snapshot.docs.map(d => {
        const { id, ...rest } = d.data() as Category;
        return { id: d.id, ...rest };
      });
    });
    return [...list];
  },

  async getProduct(id: string) {
    if (checkFirestoreDisabled()) {
      return null;
    }
    const docRef = doc(db, 'products', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as Product;
    }
    return null;
  },

  async getFlashSaleProducts() {
    const all = await this.getProducts();
    return all.filter(p => p.isFlashSale).slice(0, 4);
  },

  async createOrder(orderData: any) {
    const path = 'orders';
    try {
      return await addDoc(collection(db, path), {
        ...orderData,
        userId: auth.currentUser?.uid || null,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, path);
    }
  }
};
