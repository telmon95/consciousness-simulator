# Security Features

This document outlines the security measures implemented in the Consciousness Journal application.

## Input Validation & Sanitization

### XSS Protection
- All user input is sanitized using `sanitizeInput()` function
- Removes potentially dangerous characters (`<`, `>`, `javascript:`, event handlers)
- Text length is limited to 500 characters
- HTML is escaped when rendering user content

### Emotion Validation
- Emotion values are validated to be between 0 and 1
- Type checking ensures numeric values only

### Session ID Validation
- Session IDs must match secure format: `session-{timestamp}-{random}`
- Share IDs must match format: `share-{timestamp}-{random}`
- Prevents injection attacks through malformed IDs

## Secure ID Generation

- Uses `crypto.getRandomValues()` for cryptographically secure random IDs
- Format: `{prefix}-{timestamp}-{random}`
- Prevents predictable ID sequences

## Rate Limiting

- Simple in-memory rate limiting (10 requests per minute per key)
- Prevents abuse of session creation/loading
- For production, consider Redis-based rate limiting

## Data Storage Security

### LocalStorage
- All data stored client-side in localStorage
- No sensitive user data transmitted to servers
- Session data is isolated per browser

### Data Validation
- Session data is validated before saving/loading
- Invalid sessions are filtered out
- Prevents corrupted data from breaking the app

## HTTP Security Headers

Configured in `next.config.js`:
- **X-Frame-Options**: SAMEORIGIN - Prevents clickjacking
- **X-Content-Type-Options**: nosniff - Prevents MIME sniffing
- **X-XSS-Protection**: 1; mode=block - XSS protection
- **Strict-Transport-Security**: Enforces HTTPS (when deployed)
- **Referrer-Policy**: origin-when-cross-origin
- **Permissions-Policy**: Restricts camera, microphone, geolocation

## Sharing Security

### Share Links
- Share IDs are cryptographically random
- Only public sessions can be shared
- Share links are validated before loading
- Invalid share IDs are rejected

### Data Privacy
- User IDs are not exported in session exports
- Imported sessions are private by default
- Users control which sessions are public

## Best Practices

1. **Never trust user input** - All input is validated and sanitized
2. **Validate on both client and server** - Client validation for UX, server for security
3. **Use secure random generation** - Never use `Math.random()` for IDs
4. **Limit data exposure** - Only export necessary data
5. **Rate limit operations** - Prevent abuse

## Future Security Enhancements

For production deployment, consider:
- Server-side validation and rate limiting
- Database encryption for sensitive data
- User authentication and authorization
- CSRF protection
- Content Security Policy (CSP)
- Regular security audits

