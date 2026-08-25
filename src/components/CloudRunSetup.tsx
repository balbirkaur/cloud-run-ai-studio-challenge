import React, { useState } from 'react';
import { Cloud, Copy, Check, Terminal, ShieldCheck, Database, KeyRound, ExternalLink } from 'lucide-react';

export const CloudRunSetup: React.FC = () => {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const copyCode = (text: string, sectionId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionId);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const firestoreRulesSnippet = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // User-isolated journal entries and reflections
    match /users/{userId}/entries/{entryId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    match /users/{userId}/interactions/{interactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    match /users/{userId}/threat_models/{modelId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    match /users/{userId}/security_reviews/{reviewId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Default-deny all other document paths
    match /{document=**} {
      allow read, write: if false;
    }
  }
}`;

  const secretManagerCommands = `# 1. Enable Secret Manager & Cloud Run APIs
gcloud services enable secretmanager.googleapis.com run.googleapis.com

# 2. Create the GEMINI_API_KEY secret in Secret Manager
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"

# 3. Add your Gemini API key value to the secret
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# 4. Grant Cloud Run Compute Service Account Secret Accessor Role
PROJECT_NUMBER=$(gcloud projects describe $(gcloud config get-value project) --format="value(projectNumber)")

gcloud secrets add-iam-policy-binding GEMINI_API_KEY \\
  --member="serviceAccount:\${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \\
  --role="roles/secretmanager.secretAccessor"`;

  const cloudRunDeployCommand = `# Deploy SentinelAI directly to Google Cloud Run with Secret Injection
gcloud run deploy sentinel-ai \\
  --source . \\
  --region us-central1 \\
  --platform managed \\
  --allow-unauthenticated \\
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest \\
  --set-env-vars NODE_ENV=production,PORT=3000`;

  const challengeVerificationCommand = `# Mandatory Campaign Labeling for Challenge Verification
gcloud run services update sentinel-ai \\
  --update-labels=dev-tutorial=cloud-run-ai-challenge \\
  --region=us-central1`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Cloud Run & Secret Manager Hub</h2>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 rounded-full">
              Production Deployment
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            GCP IAM bindings, Secret Manager dynamic injection, and mandatory campaign verification commands.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs text-slate-300 bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800">
          <Cloud className="h-4 w-4 text-cyan-400" />
          <span>Cloud Run Service Ready</span>
        </div>
      </div>

      {/* 1. Mandatory Campaign Labeling */}
      <div className="bg-slate-900/60 border border-emerald-500/30 rounded-2xl p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">1. Mandatory Campaign Labeling (Challenge Verification)</h3>
          </div>
          <button
            onClick={() => copyCode(challengeVerificationCommand, 'verification')}
            className="text-xs text-slate-400 hover:text-emerald-300 flex items-center space-x-1 cursor-pointer bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800"
          >
            {copiedSection === 'verification' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedSection === 'verification' ? 'Copied' : 'Copy Command'}</span>
          </button>
        </div>
        <p className="text-xs text-slate-300">
          Applies the required resource label to register your Cloud Run service for automated challenge verification:
        </p>
        <pre className="p-4 bg-slate-950 rounded-xl font-mono text-xs text-emerald-300 border border-slate-800 overflow-x-auto whitespace-pre-wrap">
          {challengeVerificationCommand}
        </pre>
      </div>

      {/* 2. Secret Manager Configuration & IAM Bindings */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <KeyRound className="h-5 w-5 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">2. Google Cloud Secret Manager & IAM Bindings</h3>
          </div>
          <button
            onClick={() => copyCode(secretManagerCommands, 'secrets')}
            className="text-xs text-slate-400 hover:text-emerald-300 flex items-center space-x-1 cursor-pointer bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800"
          >
            {copiedSection === 'secrets' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedSection === 'secrets' ? 'Copied' : 'Copy Commands'}</span>
          </button>
        </div>
        <p className="text-xs text-slate-300">
          Zero-hardcoding setup: Stores the Gemini API key in Secret Manager and grants access to the Cloud Run service account:
        </p>
        <pre className="p-4 bg-slate-950 rounded-xl font-mono text-xs text-cyan-300 border border-slate-800 overflow-x-auto whitespace-pre-wrap">
          {secretManagerCommands}
        </pre>
      </div>

      {/* 3. Cloud Run Deploy Command */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Cloud className="h-5 w-5 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">3. Cloud Run Single-Command Deployment</h3>
          </div>
          <button
            onClick={() => copyCode(cloudRunDeployCommand, 'deploy')}
            className="text-xs text-slate-400 hover:text-emerald-300 flex items-center space-x-1 cursor-pointer bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800"
          >
            {copiedSection === 'deploy' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedSection === 'deploy' ? 'Copied' : 'Copy Command'}</span>
          </button>
        </div>
        <p className="text-xs text-slate-300">
          Builds and deploys the full-stack container on port 3000 with environment secrets linked:
        </p>
        <pre className="p-4 bg-slate-950 rounded-xl font-mono text-xs text-indigo-300 border border-slate-800 overflow-x-auto whitespace-pre-wrap">
          {cloudRunDeployCommand}
        </pre>
      </div>

      {/* 4. Owner-Bound Firestore Security Rules */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Database className="h-5 w-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">4. Firestore Security Rules (Owner-Bound Isolation)</h3>
          </div>
          <button
            onClick={() => copyCode(firestoreRulesSnippet, 'rules')}
            className="text-xs text-slate-400 hover:text-emerald-300 flex items-center space-x-1 cursor-pointer bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800"
          >
            {copiedSection === 'rules' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedSection === 'rules' ? 'Copied' : 'Copy Rules'}</span>
          </button>
        </div>
        <p className="text-xs text-slate-300">
          Enforces user data isolation so that <code className="text-emerald-300">request.auth.uid == userId</code> on all personal document collections:
        </p>
        <pre className="p-4 bg-slate-950 rounded-xl font-mono text-xs text-emerald-300 border border-slate-800 overflow-x-auto whitespace-pre-wrap">
          {firestoreRulesSnippet}
        </pre>
      </div>
    </div>
  );
};
