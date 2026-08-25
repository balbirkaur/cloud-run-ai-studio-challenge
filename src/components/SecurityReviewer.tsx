import React, { useState } from 'react';
import { ShieldCheck, FileCode2, Sparkles, Check, Copy, AlertTriangle, ArrowRight } from 'lucide-react';
import { SecurityReviewResult, SecurityVulnerability } from '../types';

export const SecurityReviewer: React.FC = () => {
  const [snippet, setSnippet] = useState<string>(`// Potentially Vulnerable Snippet to Audit:
import { GoogleGenAI } from "@google/genai";
import { getFirestore, doc, setDoc } from "firebase/firestore";

const API_KEY = "AIzaSyD-EXPOSED-HARDCODED-KEY"; // HARDCODED SECRET
const ai = new GoogleGenAI({ apiKey: API_KEY });

export async function handleUserReflection(userId: string, rawPrompt: string) {
  // Vulnerability: Direct Prompt Concatenation
  const fullPrompt = "Analyze this user entry: " + rawPrompt;
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: fullPrompt
  });

  // Vulnerability: Insecure database payload with potential undefined fields
  const db = getFirestore();
  await setDoc(doc(db, "global_journal", Date.now().toString()), {
    userId: userId,
    prompt: rawPrompt,
    aiResponse: response.text,
    unvalidatedNote: undefined // Will cause runtime crash
  });
}`);

  const [analyzing, setAnalyzing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const defaultVulnerabilities: SecurityVulnerability[] = [
    {
      id: 'VULN-01',
      title: 'Hardcoded Operational Credential (Zero-Hardcoding Flaw)',
      severity: 'CRITICAL',
      category: 'Secret Hygiene',
      owaspTag: 'OWASP A02: Cryptographic Failures',
      affectedCodeLocation: 'Line 4: const API_KEY = "AIzaSy..."',
      description: 'Hardcoded secret strings in client-side or repository code risk exposure and key revocation.',
      vulnerableSnippet: `const API_KEY = "AIzaSyD-EXPOSED-HARDCODED-KEY";\nconst ai = new GoogleGenAI({ apiKey: API_KEY });`,
      remediatedSnippet: `// Remediation: Dynamic Secret Manager resolution on server\nconst apiKey = process.env.GEMINI_API_KEY;\nif (!apiKey) throw new Error("GEMINI_API_KEY environment variable required");\nconst ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { "User-Agent": "aistudio-build" } } });`,
      countermeasureExplanation: 'Inject credentials at runtime using Google Cloud Secret Manager and execute all AI calls server-side.',
    },
    {
      id: 'VULN-02',
      title: 'Unsanitized Prompt Concatenation (Indirect Injection)',
      severity: 'HIGH',
      category: 'LLM Security',
      owaspTag: 'OWASP LLM01: Prompt Injection',
      affectedCodeLocation: 'Line 8: "Analyze this user entry: " + rawPrompt',
      description: 'Concatenating untrusted user input without delimiters allows prompt escape and system instruction override.',
      vulnerableSnippet: `const fullPrompt = "Analyze this user entry: " + rawPrompt;`,
      remediatedSnippet: `// Remediation: Tagged Delimiter Encapsulation\nconst safePrompt = \`Analyze this user entry:\n<untrusted_user_input>\n\${rawPrompt.replace(/<\\/?untrusted_user_input>/g, "")}\n</untrusted_user_input>\`;`,
      countermeasureExplanation: 'Wrap all user inputs in explicit XML boundaries and sanitize nested boundary tags.',
    },
    {
      id: 'VULN-03',
      title: 'Insecure Document Collection & Undefined Field Crash',
      severity: 'HIGH',
      category: 'Access Control',
      owaspTag: 'OWASP A01: Broken Access Control & Data Integrity',
      affectedCodeLocation: 'Line 17: doc(db, "global_journal", ...)',
      description: 'Writing to global collection breaks owner isolation; passing undefined fields crashes Firestore SDK.',
      vulnerableSnippet: `await setDoc(doc(db, "global_journal", Date.now().toString()), {\n  userId: userId,\n  unvalidatedNote: undefined\n});`,
      remediatedSnippet: `// Remediation: Owner-Scoped Path & Undefined Stripping\nimport { stripUndefined } from '../utils/security';\nconst cleanPayload = stripUndefined({\n  prompt: rawPrompt,\n  aiResponse: response.text,\n  createdAt: new Date().toISOString()\n});\nawait setDoc(doc(db, "users", userId, "entries", Date.now().toString()), cleanPayload);`,
      countermeasureExplanation: 'Enforce /users/{userId}/entries path checking and sanitize payloads through recursive undefined stripper.',
    },
  ];

  const [reviewResult, setReviewResult] = useState<SecurityReviewResult>({
    id: 'rev_initial',
    timestamp: new Date().toISOString(),
    analyzedTarget: 'Journal & Gemini Handler',
    vulnerabilities: defaultVulnerabilities,
    hygieneScore: 58,
    zeroHardcodingCompliance: false,
    userIsolationCompliance: false,
    indirectInjectionGuards: false,
    recommendations: [
      'Migrate Gemini API keys to Google Cloud Secret Manager.',
      'Wrap all dynamic prompt injections inside <untrusted_user_input> delimiters.',
      'Enforce owner-scoped Firestore paths with strict undefined-stripping hygiene.',
    ],
  });

  const handleRunSecurityReview = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch('/api/security-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snippet, title: 'Code Security Audit' }),
      });
      if (!res.ok) throw new Error('Audit failed');
      const data = await res.json();
      setReviewResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Security Reviewer & Remediation Diffs</h2>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full">
              OWASP Top 10 Standard
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Data flow inspection from untrusted entry point to storage/sink with severity-ranked code diffs.
          </p>
        </div>

        <button
          onClick={handleRunSecurityReview}
          disabled={analyzing}
          className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-md shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
        >
          <Sparkles className={`h-4 w-4 ${analyzing ? 'animate-spin' : ''}`} />
          <span>{analyzing ? 'Auditing Code...' : 'Execute Security Audit'}</span>
        </button>
      </div>

      {/* Code Input Box */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
        <label className="block text-xs font-semibold text-slate-300">
          Source Code or System Architecture to Inspect:
        </label>
        <textarea
          rows={7}
          value={snippet}
          onChange={(e) => setSnippet(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-emerald-300 focus:outline-none focus:border-emerald-500/50 leading-relaxed"
        />
      </div>

      {/* Vulnerabilities & Diffs */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Severity-Ranked Findings ({reviewResult.vulnerabilities.length})</h3>
          <span className="text-xs text-slate-400">
            Hygiene Score: <span className="text-emerald-400 font-bold">{reviewResult.hygieneScore}/100</span>
          </span>
        </div>

        <div className="space-y-4">
          {reviewResult.vulnerabilities.map((vuln) => {
            const isCrit = vuln.severity === 'CRITICAL';
            return (
              <div key={vuln.id} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isCrit
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {vuln.severity}
                    </span>
                    <h4 className="text-sm font-bold text-white">{vuln.title}</h4>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">{vuln.owaspTag}</span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{vuln.description}</p>

                {/* Code Diff Comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Vulnerable */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider">Vulnerable Code</span>
                    <pre className="p-3 bg-rose-950/20 border border-rose-900/40 rounded-xl font-mono text-[11px] text-rose-200 overflow-x-auto whitespace-pre-wrap">
                      {vuln.vulnerableSnippet}
                    </pre>
                  </div>

                  {/* Remediated */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Remediated Standard</span>
                      <button
                        onClick={() => copyToClipboard(vuln.remediatedSnippet, vuln.id)}
                        className="text-[10px] text-slate-400 hover:text-emerald-300 flex items-center space-x-1 cursor-pointer"
                      >
                        {copiedId === vuln.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedId === vuln.id ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="p-3 bg-emerald-950/20 border border-emerald-900/40 rounded-xl font-mono text-[11px] text-emerald-300 overflow-x-auto whitespace-pre-wrap">
                      {vuln.remediatedSnippet}
                    </pre>
                  </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-400 flex items-start space-x-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-200">Defense Standard: </strong>
                    {vuln.countermeasureExplanation}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
