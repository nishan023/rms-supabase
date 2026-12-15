import type { OpenAPIV3 } from 'openapi-types';
import swaggerUi from 'swagger-ui-express';
import { adminPaths } from './management.js';
import { errorDescriptions, jsonResponse } from './operation.js';
import { restaurantPaths } from './restaurant.js';
import { ref, schemas } from './schemas.js';

export const openapi: OpenAPIV3.Document = {
    openapi: '3.0.3',
    info: {
        title: 'Aaradhya Restaurant API',
        version: '1.0.0',
        description: [
            '**Staff** — Sign in with POST /auth/login. Copy the returned token into **Authorize** without the Bearer prefix.',
            '**Guests** — Browse GET /menu. For dine-in orders, call GET /tables/lookup before POST /orders.',
            '**Try it out** sends requests to this server. Use test data for writes. All amounts are in Nepalese rupees.',
        ].join('\n\n'),
    },
    servers: [{ url: '/', description: 'Current API server' }],
    tags: [
        { name: 'Authentication' },
        { name: 'Menu' },
        { name: 'Tables', description: 'QR codes, checkout status and group access' },
        { name: 'Guest orders' },
        { name: 'Staff orders' },
        { name: 'Payments', description: 'Successful payments close the bill and end guest access' },
        { name: 'Credit accounts' },
        { name: 'Inventory' },
        { name: 'Reports' },
        { name: 'Service' },
    ],
    security: [{ staffToken: [] }],
    paths: { ...restaurantPaths, ...adminPaths },
    components: {
        securitySchemes: {
            staffToken: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Paste the token returned by POST /auth/login.' },
        },
        schemas,
        responses: Object.fromEntries(Object.entries(errorDescriptions).map(([code, description]) =>
            ['Error' + code, jsonResponse(description, ref('Error'))])),
    },
};

const options: swaggerUi.SwaggerUiOptions = {
    swaggerUrl: '/openapi.json',
    customSiteTitle: 'API reference | Aaradhya Restaurant',
    swaggerOptions: {
        validatorUrl: null,
        persistAuthorization: false,
        displayRequestDuration: true,
        filter: true,
        docExpansion: 'list',
        defaultModelsExpandDepth: -1,
        layout: 'BaseLayout',
    },
    customCss: `
        .swagger-ui .info { margin: 30px 0 20px }
        .swagger-ui .info .title { color: #11425c; font-size: clamp(24px, 4vw, 34px) }
        .swagger-ui .scheme-container { padding: 16px 0; box-shadow: none; border-block: 1px solid #e2e8f0 }
        .swagger-ui .btn.authorize { color: #16516f; border-color: #16516f }
        .swagger-ui .btn.authorize svg { fill: #16516f }
        .swagger-ui .opblock-tag { font-size: 20px; color: #1e293b }
        .swagger-ui .opblock-tag small { font-size: 13px }
    `,
};

export const swaggerHandlers = [
    ...swaggerUi.serveFiles(undefined, options),
    swaggerUi.setup(undefined, options),
];
