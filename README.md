# SentinelAI — Agentic Threat Modeling & Secure AI Workbench

SentinelAI is an enterprise-grade agentic threat modeling and security review workbench designed for mission-critical AI applications. Built according to OWASP Top 10 (Web) and OWASP Top 10 for LLM Applications, SentinelAI incorporates an automated **5-Zone Agentic Threat Model**, **Resilient Gemini Fallback Ladder**, **Strict Undefined-Stripping Database Hygiene**, and **Owner-Bound Security Isolation**.

---

## Production Security Directives

### 1. The 5 Threat Zones
Every agentic feature is verified against the 5 critical threat surfaces:
- **Input Surfaces**: Untrusted user prompts, document uploads, external API payloads (OWASP A03 / LLM02).
- **Planning & Reasoning**: Direct & indirect prompt injection, system instruction bypass, tool routing hijacking (OWASP LLM01).
- **Tool Execution**: Privilege escalation, SSRF, dynamic code execution risks, unauthorized tool triggers.
- **Memory & State**: Cross-user state leakage, session hijacking, unprotected persistence layers.
- **Inter-System Communication**: External token leakage, credential exposure, unauthenticated webhooks.

### 2. Resilient Gemini Fallback Protocol
To guarantee uninterrupted operational stability against upstream rate limits or transient errors, API requests cascade through the following ladder:
1. **Primary Model**: `gemini-3.6-flash`
2. **High-Availability Fallback**: `gemini-3.1-flash-lite`
3. **Dynamic Alias**: `gemini-flash-latest`
4. **Deep Reasoning Fallback**: `gemini-3.7-flash`

---

## Deployment & Configuration Guide

### 1. Prerequisites & GCP API Activation
Ensure you have the Google Cloud SDK (`gcloud`) installed and authenticated:

```bash
# Set your active GCP project
gcloud config set project YOUR_PROJECT_ID

# Enable required Google Cloud APIs
gcloud services enable \
  run.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com \
  cloudbuild.googleapis.com
```

---

### 2. Secret Manager Configuration & IAM Bindings
Zero-hardcoding policy requires operational API keys to be injected via Google Cloud Secret Manager.

```bash
# 1. Create the GEMINI_API_KEY secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"

# 2. Add your Gemini API key payload to the secret
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# 3. Retrieve your project number
PROJECT_NUMBER=$(gcloud projects describe YOUR_PROJECT_ID --format="value(projectNumber)")

# 4. Grant the default Cloud Run Compute Service Account access to read the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

---

### 3. Firestore Database & Security Rules Setup
Provision Firestore in Native Mode and deploy the secure owner-bound security rules:

#### `firestore.rules`:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // User-isolated interactions and audits
    match /users/{userId}/interactions/{interactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    match /users/{userId}/threat_models/{modelId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    match /users/{userId}/security_reviews/{reviewId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Role-based admin access
    match /admin_audits/{auditId} {
      allow read, write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    // Default-deny all other paths
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

Deploy rules using the Firebase CLI:
```bash
firebase deploy --only firestore:rules
```

---

### 4. Cloud Run Deployment Flow
Build and deploy the unified container application to Google Cloud Run:

```bash
# Deploy to Cloud Run with Secret Manager secret injection
gcloud run deploy sentinel-ai \
  --source . \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --set-env-vars NODE_ENV=production,PORT=3000
```

---

### 5. Mandatory Campaign Labeling
To register and verify the deployment for the Google Cloud Run challenge, attach the mandatory verification label:

```bash
gcloud run services update sentinel-ai \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```

Verify service labeling:
```bash
gcloud run services describe sentinel-ai \
  --region=us-central1 \
  --format="value(metadata.labels)"
```

---

## Local Development

```bash
# Install dependencies
npm install

# Start full-stack development server on port 3000
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

---

## Threat Model Summary Matrix

| Threat Zone | Key Risk Vector | OWASP Mapping | Mitigation Standard |
| :--- | :--- | :--- | :--- |
| **Input Surfaces** | Malformed payloads, oversized token streams | OWASP A03 / LLM02 | Strict schema validation, null-safe payload defaults |
| **Planning & Reasoning** | Direct & Indirect prompt injection | OWASP LLM01 | XML data encapsulation (`<untrusted_user_input>`), non-executable delimiters |
| **Tool Execution** | SSRF & privilege escalation in tool calling | OWASP A01 / LLM07 | Context-bound authorization tokens, hardened function schemas |
| **Memory & State** | Cross-tenant data contamination | OWASP A01 / LLM06 | Strict undefined-stripping, owner-isolated Firestore paths (`request.auth.uid == userId`) |
| **Inter-System Comms** | API token leakage & SSRF | OWASP A05 / LLM09 | Secret Manager dynamic resolution, server-side API proxying |
