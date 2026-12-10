import { DESCRIPTION_MIN_LENGTH, ISSUE_STATUSES, ISSUE_TYPES, TITLE_MAX_LENGTH, USER_ROLES } from '../utils/validation';

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

const success = (description: string, dataSchema?: object) => ({
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          ...(dataSchema ? { data: dataSchema } : {}),
        },
      },
    },
  },
});

const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 },
};

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'DevPulse API',
    version: '1.0.0',
    description:
      'REST API for reporting bugs and feature requests, with JWT authentication and role-based access control.',
    license: { name: 'MIT' },
  },
  servers: [{ url: '/' }],
  tags: [
    { name: 'Auth', description: 'Registration and login' },
    { name: 'Issues', description: 'Bug reports and feature requests' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Jane Doe' },
          email: { type: 'string', format: 'email', example: 'jane@example.com' },
          role: { type: 'string', enum: USER_ROLES },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      Issue: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 45 },
          title: { type: 'string', maxLength: TITLE_MAX_LENGTH, example: 'Database connection timeout under load' },
          description: { type: 'string', minLength: DESCRIPTION_MIN_LENGTH },
          type: { type: 'string', enum: ISSUE_TYPES },
          status: { type: 'string', enum: ISSUE_STATUSES },
          reporter_id: { type: 'integer', example: 1 },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      IssueWithReporter: {
        allOf: [
          { $ref: '#/components/schemas/Issue' },
          {
            type: 'object',
            properties: {
              reporter: {
                type: 'object',
                nullable: true,
                properties: {
                  id: { type: 'integer' },
                  name: { type: 'string' },
                  role: { type: 'string', enum: USER_ROLES },
                },
              },
            },
          },
        ],
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          errors: { type: 'string', nullable: true },
        },
      },
    },
  },
  paths: {
    '/api/auth/signup': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', minLength: 2, example: 'Jane Doe' },
                  email: { type: 'string', format: 'email', example: 'jane@example.com' },
                  password: { type: 'string', minLength: 6, example: 'secret123' },
                  role: { type: 'string', enum: USER_ROLES, default: 'contributor' },
                },
              },
            },
          },
        },
        responses: {
          201: success('User registered', { $ref: '#/components/schemas/User' }),
          400: errorResponse('Validation failed'),
          409: errorResponse('Email already exists'),
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in and receive a JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'jane@example.com' },
                  password: { type: 'string', example: 'secret123' },
                },
              },
            },
          },
        },
        responses: {
          200: success('Login successful', {
            type: 'object',
            properties: { token: { type: 'string' }, user: { $ref: '#/components/schemas/User' } },
          }),
          400: errorResponse('Email and password are required'),
          401: errorResponse('Invalid email or password'),
        },
      },
    },
    '/api/issues': {
      get: {
        tags: ['Issues'],
        summary: 'List issues',
        parameters: [
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'oldest'], default: 'newest' } },
          { name: 'type', in: 'query', schema: { type: 'string', enum: ISSUE_TYPES } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ISSUE_STATUSES } },
        ],
        responses: {
          200: success('Issues fetched', { type: 'array', items: { $ref: '#/components/schemas/IssueWithReporter' } }),
          400: errorResponse('Invalid query parameter'),
        },
      },
      post: {
        tags: ['Issues'],
        summary: 'Create an issue',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'description', 'type'],
                properties: {
                  title: { type: 'string', maxLength: TITLE_MAX_LENGTH },
                  description: { type: 'string', minLength: DESCRIPTION_MIN_LENGTH },
                  type: { type: 'string', enum: ISSUE_TYPES },
                },
              },
            },
          },
        },
        responses: {
          201: success('Issue created', { $ref: '#/components/schemas/Issue' }),
          400: errorResponse('Validation failed'),
          401: errorResponse('Missing or invalid token'),
        },
      },
    },
    '/api/issues/{id}': {
      get: {
        tags: ['Issues'],
        summary: 'Get one issue',
        parameters: [idParam],
        responses: {
          200: success('Issue fetched', { $ref: '#/components/schemas/IssueWithReporter' }),
          400: errorResponse('Invalid id'),
          404: errorResponse('Issue not found'),
        },
      },
      patch: {
        tags: ['Issues'],
        summary: 'Update an issue',
        description:
          'Maintainers can update any issue. Contributors can update only their own issues, and only while the status is `open`.',
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string', maxLength: TITLE_MAX_LENGTH },
                  description: { type: 'string', minLength: DESCRIPTION_MIN_LENGTH },
                  type: { type: 'string', enum: ISSUE_TYPES },
                  status: { type: 'string', enum: ISSUE_STATUSES },
                },
              },
            },
          },
        },
        responses: {
          200: success('Issue updated', { $ref: '#/components/schemas/Issue' }),
          400: errorResponse('Validation failed'),
          401: errorResponse('Missing or invalid token'),
          403: errorResponse('Not allowed to update this issue'),
          404: errorResponse('Issue not found'),
        },
      },
      delete: {
        tags: ['Issues'],
        summary: 'Delete an issue (maintainers only)',
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          200: success('Issue deleted'),
          401: errorResponse('Missing or invalid token'),
          403: errorResponse('Only maintainers can delete issues'),
          404: errorResponse('Issue not found'),
        },
      },
    },
  },
};
