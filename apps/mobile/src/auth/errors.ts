import { copy } from '../copy';

interface ClerkRefusal { errors?: Array<{ code?: string }>; response?: { status?: number } }

/** What an account form says: what happened, and what to do. Never the code. */
export function authMessage(error: unknown): string {
  const refusal = error as ClerkRefusal | null;
  // Our own server refuses a name that is taken with one of these.
  const code = [409, 422].includes(refusal?.response?.status ?? 0) ? 'form_identifier_exists' : refusal?.errors?.[0]?.code;
  return (code && copy.join.errors[code]) || copy.join.failed;
}
