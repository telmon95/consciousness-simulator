/**
 * Security utilities for input validation and sanitization
 */

// XSS protection - sanitize user input
export function sanitizeInput(input: string): string {
  if (typeof input !== 'string') return '';
  
  // Remove potentially dangerous characters
  return input
    .replace(/[<>]/g, '') // Remove < and >
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim()
    .slice(0, 500); // Limit length
}

// Validate thought text
export function validateThoughtText(text: string): { valid: boolean; error?: string } {
  if (!text || typeof text !== 'string') {
    return { valid: false, error: 'Thought text is required' };
  }
  
  const sanitized = sanitizeInput(text);
  
  if (sanitized.length < 1) {
    return { valid: false, error: 'Thought text cannot be empty' };
  }
  
  if (sanitized.length > 500) {
    return { valid: false, error: 'Thought text is too long (max 500 characters)' };
  }
  
  return { valid: true };
}

// Validate emotion values
export function validateEmotion(emotion: { curiosity?: number; fear?: number; joy?: number }): { valid: boolean; error?: string } {
  const { curiosity = 0, fear = 0, joy = 0 } = emotion;
  
  if (typeof curiosity !== 'number' || curiosity < 0 || curiosity > 1) {
    return { valid: false, error: 'Curiosity must be between 0 and 1' };
  }
  
  if (typeof fear !== 'number' || fear < 0 || fear > 1) {
    return { valid: false, error: 'Fear must be between 0 and 1' };
  }
  
  if (typeof joy !== 'number' || joy < 0 || joy > 1) {
    return { valid: false, error: 'Joy must be between 0 and 1' };
  }
  
  return { valid: true };
}

// Validate session ID format
export function validateSessionId(id: string): boolean {
  if (!id || typeof id !== 'string') return false;
  // Session IDs should match pattern: session-{timestamp}-{random}
  return /^session-\d+-[a-zA-Z0-9]+$/.test(id) || /^share-\d+-[a-zA-Z0-9]+$/.test(id);
}

// Validate share ID format
export function validateShareId(id: string): boolean {
  if (!id || typeof id !== 'string') return false;
  return /^share-\d+-[a-zA-Z0-9]+$/.test(id);
}

// Rate limiting helper (simple in-memory, for production use Redis)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(key: string, maxRequests: number = 10, windowMs: number = 60000): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(key);
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }
  
  if (record.count >= maxRequests) {
    return false;
  }
  
  record.count++;
  return true;
}

// Generate secure random ID
export function generateSecureId(prefix: string = 'id'): string {
  const timestamp = Date.now();
  const random = crypto.getRandomValues(new Uint32Array(2));
  const randomStr = Array.from(random)
    .map(n => n.toString(36))
    .join('');
  return `${prefix}-${timestamp}-${randomStr}`;
}

// Escape HTML for safe rendering
export function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

