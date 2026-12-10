export type ValidationResult = {
  isValid: boolean;
  errors: string[];
};

export const USER_ROLES = ['contributor', 'maintainer'] as const;
export const ISSUE_TYPES = ['bug', 'feature_request'] as const;
export const ISSUE_STATUSES = ['open', 'in_progress', 'resolved'] as const;

export const TITLE_MAX_LENGTH = 150;
export const DESCRIPTION_MIN_LENGTH = 20;

type Input = Record<string, unknown> | null | undefined;

const isValidEmail = (email: unknown) => typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isOneOf = (list: readonly string[], value: unknown) => typeof value === 'string' && list.includes(value);
const trimmedLength = (value: unknown) => String(value).trim().length;

/** Parses a route id. Returns null for anything that is not a positive integer. */
export const parseId = (value: unknown): number | null => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

export const validateSignupInput = (input: Input): ValidationResult => {
  const errors: string[] = [];

  if (!input?.name || trimmedLength(input.name) < 2) {
    errors.push('name is required and must be at least 2 characters');
  }

  if (!isValidEmail(input?.email)) {
    errors.push('email is required and must be a valid email');
  }

  if (!input?.password || String(input.password).length < 6) {
    errors.push('password is required and must be at least 6 characters');
  }

  if (input?.role && !isOneOf(USER_ROLES, input.role)) {
    errors.push('role must be contributor or maintainer');
  }

  return { isValid: errors.length === 0, errors };
};

export const validateCreateIssueInput = (input: Input): ValidationResult => {
  const errors: string[] = [];

  if (!input?.title || trimmedLength(input.title) < 1 || trimmedLength(input.title) > TITLE_MAX_LENGTH) {
    errors.push(`title is required and must be 1-${TITLE_MAX_LENGTH} characters`);
  }

  if (!input?.description || trimmedLength(input.description) < DESCRIPTION_MIN_LENGTH) {
    errors.push(`description is required and must be at least ${DESCRIPTION_MIN_LENGTH} characters`);
  }

  if (!isOneOf(ISSUE_TYPES, input?.type)) {
    errors.push('type must be bug or feature_request');
  }

  return { isValid: errors.length === 0, errors };
};

export const validateUpdateIssueInput = (input: Input): ValidationResult => {
  const errors: string[] = [];

  if (input?.title !== undefined && (trimmedLength(input.title) < 1 || trimmedLength(input.title) > TITLE_MAX_LENGTH)) {
    errors.push(`title must be 1-${TITLE_MAX_LENGTH} characters`);
  }

  if (input?.description !== undefined && trimmedLength(input.description) < DESCRIPTION_MIN_LENGTH) {
    errors.push(`description must be at least ${DESCRIPTION_MIN_LENGTH} characters`);
  }

  if (input?.type !== undefined && !isOneOf(ISSUE_TYPES, input.type)) {
    errors.push('type must be bug or feature_request');
  }

  if (input?.status !== undefined && !isOneOf(ISSUE_STATUSES, input.status)) {
    errors.push('status must be open, in_progress, or resolved');
  }

  return { isValid: errors.length === 0, errors };
};
