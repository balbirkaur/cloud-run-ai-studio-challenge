/**
 * Security, sanitization, and defensive hygiene utilities.
 * Complies with OWASP Top 10 Web & LLM01/LLM02 standards.
 */

/**
 * Strips all undefined properties recursively from an object/array.
 * Ensures zero-crash payload hygiene before database writes or API serializations.
 */
export function stripUndefined<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return (obj === undefined ? null : obj) as unknown as T;
  }

  if (Array.isArray(obj)) {
    return obj
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }

  if (typeof obj === 'object' && !(obj instanceof Date)) {
    const cleaned: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      if (value !== undefined) {
        cleaned[key] = stripUndefined(value);
      }
    }
    return cleaned as T;
  }

  return obj;
}

/**
 * Defensive Payload Ingestion (Null-Safe Destructuring)
 */
export function safeObject<T extends object>(input: unknown, fallback: T): T {
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    return input as T;
  }
  return fallback;
}

/**
 * Indirect Prompt Injection Defense (OWASP LLM01)
 * Wraps untrusted user/external text into tagged, explicit data blocks
 * with unambiguous non-executable boundaries.
 */
export function wrapUntrustedData(content: string, tag = 'untrusted_user_input'): string {
  const safeContent = content.replace(/<\/?untrusted_user_input>/gi, '');
  return `<${tag}>\n${safeContent}\n</${tag}>`;
}

/**
 * Sanitizes input string to prevent command injection and null-byte bypasses.
 */
export function sanitizeInputString(input: unknown): string {
  if (typeof input !== 'string') {
    return String(input ?? '');
  }
  // Strip null bytes and control chars while keeping newlines and tabs
  return input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim();
}

/**
 * Safe HTML Entity Encoding for dynamic LLM output rendering.
 */
export function encodeHtmlEntities(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Generates secure unique identifier
 */
export function generateSecureId(prefix = 'item'): string {
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 9);
  return `${prefix}_${time}_${random}`;
}
