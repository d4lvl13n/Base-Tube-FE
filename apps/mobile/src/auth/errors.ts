import { copy } from '../copy';

interface ClerkRefusal { errors?: Array<{ code?: string }> }

/** What an account form says: what happened, and what to do. Never the code. */
export function authMessage(error: unknown): string {
  const code = (error as ClerkRefusal | null)?.errors?.[0]?.code;
  return (code && copy.join.errors[code]) || copy.join.failed;
}
