import { CheckCircle2, Database, Flame, HardDrive, KeyRound, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function FirebaseSetupPage() {
  const { isFirebaseConfigured } = useApp();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold ${
            isFirebaseConfigured
              ? 'bg-[#E4EFE9] text-[#143628]'
              : 'bg-amber-100 text-amber-900'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          {isFirebaseConfigured
            ? 'Firebase Connected & Active'
            : 'Currently Running in Offline Mode'}
        </span>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#143628]">
          Firebase Configuration Guide
        </h1>
        <p className="text-sm text-[#45584D] leading-relaxed">
          StayWise BLR supports full production integration with Firebase Authentication, Cloud Firestore, and Firebase Storage. When credentials are not configured, it runs in Offline Mode — real PG directory listings are still shown, and your saved data stays in your browser.
        </p>
      </div>

      <div className="space-y-5">
        <div className="rounded-3xl border border-[#E8DFCE] bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#143628]">
            <KeyRound className="w-5 h-5 text-[#2D6A4F]" />
            <h2 className="font-display text-xl font-semibold">
              1. Create a Firebase Project &amp; Enable Services
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-[#3C4F44] list-disc pl-5">
            <li>
              In the Firebase Console, create a new project and register a <strong>Web App</strong>.
            </li>
            <li>
              Enable <strong>Authentication → Sign-in method → Email/Password</strong>.
            </li>
            <li>
              Create a <strong>Cloud Firestore</strong> database (collections used: <code>users</code>, <code>properties</code>, <code>enquiries</code>).
            </li>
            <li>
              Enable <strong>Firebase Storage</strong> for owner PG room photos.
            </li>
          </ul>
        </div>

        <div className="rounded-3xl border border-[#E8DFCE] bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#143628]">
            <Database className="w-5 h-5 text-[#2D6A4F]" />
            <h2 className="font-display text-xl font-semibold">
              2. Add Environment Variables in <code>.env.local</code>
            </h2>
          </div>
          <p className="text-sm text-[#3C4F44]">
            Copy <code>.env.example</code> to <code>.env.local</code> (already gitignored so secrets are never committed) and paste your Firebase Web App keys:
          </p>
          <pre className="rounded-2xl bg-[#143628] text-[#E4EFE9] p-4 text-xs overflow-x-auto leading-relaxed">
{`VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id`}
          </pre>
        </div>

        <div className="rounded-3xl border border-[#E8DFCE] bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#143628]">
            <Shield className="w-5 h-5 text-[#2D6A4F]" />
            <h2 className="font-display text-xl font-semibold">
              3. Deploy Security Rules
            </h2>
          </div>
          <p className="text-sm text-[#3C4F44]">
            Ready-to-use Firestore and Storage rules are included in the repository root as <code>firestore.rules</code> and <code>storage.rules</code>. Deploy them via the Firebase CLI or paste them into your Firebase Console Rules tab.
          </p>
          <div className="flex flex-wrap gap-3 text-xs font-medium text-[#143628]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E4EFE9] px-3 py-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6A4F]" />
              firestore.rules
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E4EFE9] px-3 py-1">
              <HardDrive className="w-3.5 h-3.5 text-[#2D6A4F]" />
              storage.rules
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
