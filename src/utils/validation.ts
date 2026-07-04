export type ValidationResult = {
  isValid: boolean;
  errors: string[];
};

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const validateSignupInput = (input: any): ValidationResult => {
  const errors: string[] = [];

  if (!input?.name || String(input.name).trim().length < 2) {
    errors.push('name is required and must be at least 2 characters');
  }

  if (!input?.email || !isValidEmail(input.email)) {
    errors.push('email is required and must be a valid email');
  }

  if (!input?.password || String(input.password).length < 6) {
    errors.push('password is required and must be at least 6 characters');
  }

  if (input?.role && !['contributor', 'maintainer'].includes(input.role)) {
    errors.push('role must be contributor or maintainer');
  }

  return { isValid: errors.length === 0, errors };
};

export const validateCreateIssueInput = (input: any): ValidationResult => {
  const errors: string[] = [];

  if (!input?.title || String(input.title).trim().length < 1 || String(input.title).trim().length > 150) {
    errors.push('title is required and must be 1-150 characters');
  }

  if (!input?.description || String(input.description).trim().length < 20) {
    errors.push('description is required and must be at least 20 characters');
  }

  if (!input?.type || !['bug', 'feature_request'].includes(input.type)) {
    errors.push('type must be bug or feature_request');
  }

  return { isValid: errors.length === 0, errors };
};

export const validateUpdateIssueInput = (input: any): ValidationResult => {
  const errors: string[] = [];

  if (input?.title !== undefined && (String(input.title).trim().length < 1 || String(input.title).trim().length > 150)) {
    errors.push('title must be 1-150 characters');
  }

  if (input?.description !== undefined && String(input.description).trim().length < 20) {
    errors.push('description must be at least 20 characters');
  }

  if (input?.type !== undefined && !['bug', 'feature_request'].includes(input.type)) {
    errors.push('type must be bug or feature_request');
  }

  if (input?.status !== undefined && !['open', 'in_progress', 'resolved'].includes(input.status)) {
    errors.push('status must be open, in_progress, or resolved');
  }

  return { isValid: errors.length === 0, errors };
};
