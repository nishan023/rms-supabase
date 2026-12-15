import type { OpenAPIV3 } from 'openapi-types';
import { ref, text, uuid, type Schema } from './schemas.js';

export const errorDescriptions = {
    400: 'Invalid input or an operation that is not allowed in the current state.',
    401: 'A valid staff bearer token is required.',
    403: 'The role, table state or group code does not allow this request.',
    404: 'The requested record was not found.',
    409: 'A conflicting update, unavailable dish or group code in use. Refresh before retrying.',
    429: 'Too many incorrect group codes. Wait for the period indicated in the message.',
    500: 'The server could not complete the request.',
};

export function jsonResponse(description: string, schema: Schema): OpenAPIV3.ResponseObject {
    return { description, content: { 'application/json': { schema } } };
}

type Options = {
    access?: 'public' | 'admin' | 'staff';
    description?: string;
    parameters?: OpenAPIV3.ParameterObject[];
    body?: Schema;
    examples?: Record<string, OpenAPIV3.ExampleObject>;
    response?: Schema;
    created?: boolean;
    errors?: (keyof typeof errorDescriptions)[];
};

// Protected operations inherit the document's bearer scheme. Explicitly clear
// it on public operations so Swagger never attaches a staff JWT to guest calls.
export function operation(tag: string, operationId: string, summary: string, options: Options = {}): OpenAPIV3.OperationObject {
    const { access = 'staff', parameters, body, examples, created, response = ref('Message') } = options;
    const errors = new Set<keyof typeof errorDescriptions>([500, ...(options.errors ?? [])]);
    if (access !== 'public') errors.add(401);
    if (access === 'admin') errors.add(403);
    const description = [access === 'admin' && '**Admin only.**', options.description].filter(Boolean).join(' ');
    return {
        tags: [tag], operationId, summary,
        ...(description && { description }),
        ...(access === 'public' && { security: [] }),
        ...(parameters && { parameters }),
        ...(body && { requestBody: {
            required: true, content: { 'application/json': { schema: body, ...(examples && { examples }) } },
        } }),
        responses: {
            [created ? 201 : 200]: jsonResponse(created ? 'Created' : 'Success', response),
            ...Object.fromEntries([...errors].map(code => [code, { $ref: '#/components/responses/Error' + code }])),
        },
    };
}

export function id(name: string, description: string): OpenAPIV3.ParameterObject {
    return { in: 'path', name, description, required: true, schema: uuid };
}

export function query(name: string, description: string, example: string): OpenAPIV3.ParameterObject {
    return { in: 'query', name, description, required: true, schema: text, example };
}
