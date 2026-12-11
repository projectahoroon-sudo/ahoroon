import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ShieldCheck, Trash2, Plus, Loader2 } from 'lucide-react';

// Staff who may open the admin panel with "Sign in with Google".
// Stored in settings/access.adminEmails; Firestore rules read the same list.
const OWNER_EMAILS = ['ahorooon@gmail.com', 'projectahoroon@gmail.com'];

export default function AdminAccess() {
  const [emails, setEmails] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    getDoc(doc(db, 'settings', 'access'))
      .then(s => setEmails((s.exists() && s.data().adminEmails) || []))
      .catch(() => setMsg({ ok: false, text: 'তালিকা লোড করা যায়নি।' }))
      .finally(() => setLoading(false));
  }, []);

  const save = async (next: string[]) => {
    setSaving(true); setMsg(null);
    try {
      await setDoc(doc(db, 'settings', 'access'), { adminEmails: next, updatedAt: serverTimestamp() }, { merge: true });
      setEmails(next);
      setMsg({ ok: true, text: 'সংরক্ষণ হয়েছে।' });
    } catch (e) {
      setMsg({ ok: false, text: 'সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।' });
    } finally { setSaving(false); }
  };

  const add = () => {
    const e = input.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return setMsg({ ok: false, text: 'সঠিক ইমেইল ঠিকানা দিন।' });
    if (emails.includes(e) || OWNER_EMAILS.includes(e)) return setMsg({ ok: false, text: 'এই ইমেইল আগেই তালিকায় আছে।' });
    setInput('');
    save([...emails, e]);
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-6 space-y-4">
      <div className="flex items-center gap-2">
        <ShieldCheck size={20} className="text-primary" />
        <h2 className="text-lg font-bold text-gray-900">অ্যাডমিন অ্যাক্সেস</h2>
      </div>
      <p className="text-sm text-gray-500">এই তালিকার Gmail ঠিকানাগুলো "Sign in with Google" দিয়ে অ্যাডমিন প্যানেলে ঢুকতে পারবে। স্থায়ী মালিক: {OWNER_EMAILS.join(', ')}।</p>
      {loading ? <Loader2 className="animate-spin text-gray-400" /> : (
        <ul className="divide-y divide-gray-100 border border-gray-100 rounded-2xl">
          {emails.length === 0 && <li className="p-4 text-sm text-gray-400">এখনো কোনো স্টাফ যোগ করা হয়নি।</li>}
          {emails.map(e => (
            <li key={e} className="p-4 flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-gray-800 break-all">{e}</span>
              <button onClick={() => { if (confirm(`${e} কে অ্যাডমিন তালিকা থেকে সরাবেন?`)) save(emails.filter(x => x !== e)); }}
                disabled={saving} className="p-2 rounded-xl text-red-500 hover:bg-red-50 disabled:opacity-50" aria-label="সরান"><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} type="email" placeholder="staff@gmail.com"
          className="flex-1 bg-gray-50 px-4 py-3 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-primary/20" />
        <button onClick={add} disabled={saving} className="px-4 py-3 bg-primary text-white rounded-2xl text-sm font-bold flex items-center gap-1 disabled:opacity-60">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} যোগ করুন
        </button>
      </div>
      {msg && <p className={`text-sm font-semibold ${msg.ok ? 'text-green-600' : 'text-red-600'}`}>{msg.text}</p>}
    </div>
  );
}
