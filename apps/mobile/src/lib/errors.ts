interface Refusal { response?: { status?: number; data?: { error?: { code?: string } } } }

/** What was asked does not exist, or is not for this person. */
export const isMissing = (error: unknown): boolean => (error as Refusal | null)?.response?.status === 404;
export const codeOf = (error: unknown): string | undefined => (error as Refusal | null)?.response?.data?.error?.code;
