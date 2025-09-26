// swagger-config.js - OpenAPI Documentation
const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Growth Analytics & Audit Platform API',
    version: '1.0.0-mvp',
    description: `
# Growth Analytics & Audit Platform API

L'API la plus avancée pour automatiser les audits SaaS avec la méthodologie estonienne.

## Authentification
Toutes les requêtes nécessitent une clé API dans le header:
\`\`\`
X-API-Key: your-api-key
\`\`\`

## Clé de démonstration
Pour tester l'API, utilisez: \`demo-key-12345-abcde\`

## Flux typique
1. Créer un client avec \`POST /clients\`
2. Lancer un audit avec \`POST /audits\`
3. Surveiller le statut avec \`GET /audits/{id}\`
4. Récupérer le rapport avec \`GET /audits/{id}/report\`

## Méthodologies disponibles
- **standard**: Audit classique (2-3 minutes)
- **estonian**: Méthodologie estonienne precision-focused (3-4 minutes)
- **comprehensive**: Analyse complète (5-7 minutes)
    `,
    contact: {
      name: 'API Support',
      email: 'api@your-agency.com',
      url: 'https://your-agency.com/support'
    },
    license: {
      name: 'Proprietary',
      url: 'https://your-agency.com/license'
    }
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Development server'
    },
    {
      url: 'https://api.your-agency.com',
      description: 'Production server'
    }
  ],
  components: {
    securitySchemes: {
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
        description: 'API key for authentication'
      }
    },
    schemas: {
      Client: {
        type: 'object',
        required: ['name', 'domain'],
        properties: {
          id: {
            type: 'integer',
            description: 'Unique client identifier',
            example: 1
          },
          name: {
            type: 'string',
            description: 'Client company name',
            example: 'TechStartup SaaS'
          },
          domain: {
            type: 'string',
            format: 'uri',
            description: 'Client website domain',
            example: 'https://techstartup.com'
          },
          industry: {
            type: 'string',
            description: 'Client industry sector',
            example: 'SaaS'
          },
          ga_property_id: {
            type: 'string',
            description: 'Google Analytics 4 Property ID',
            example: 'GA4-123456789'
          },
          created_at: {
            type: 'string',
            format: 'date-time',
            description: 'Client creation timestamp'
          }
        }
      },
      Audit: {
        type: 'object',
        properties: {
          id: {
            type: 'integer',
            description: 'Unique audit identifier',
            example: 1
          },
          client_id: {
            type: 'integer',
            description: 'Associated client ID',
            example: 1
          },
          status: {
            type: 'string',
            enum: ['pending', 'running', 'completed', 'failed'],
            description: 'Current audit status',
            example: 'completed'
          },
          score: {
            type: 'integer',
            minimum: 0,
            maximum: 100,
            description: 'Overall audit score (0-100)',
            example: 75
          },
          results: {
            type: 'object',
            description: 'Detailed audit results and insights'
          },
          created_at: {
            type: 'string',
            format: 'date-time',
            description: 'Audit creation timestamp'
          },
          completed_at: {
            type: 'string',
            format: 'date-time',
            description: 'Audit completion timestamp'
          }
        }
      },
      Metric: {
        type: 'object',
        properties: {
          id: {
            type: 'integer',
            description: 'Unique metric identifier'
          },
          audit_id: {
            type: 'integer',
            description: 'Associated audit ID'
          },
          metric_type: {
            type: 'string',
            description: 'Type of metric measured',
            enum: ['sessions', 'users', 'pageviews', 'bounce_rate', 'avg_session_duration', 'conversion_rate', 'organic_traffic_ratio']
          },
          value: {
            type: 'number',
            description: 'Metric value'
          },
          timestamp: {
            type: 'string',
            format: 'date-time',
            description: 'Metric measurement timestamp'
          }
        }
      },
      AuditReport: {
        type: 'object',
        properties: {
          audit_info: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              client_name: { type: 'string' },
              domain: { type: 'string' },
              industry: { type: 'string' },
              score: { type: 'integer' },
              grade: { type: 'string', enum: ['A', 'B', 'C', 'D', 'F'] },
              completed_at: { type: 'string', format: 'date-time' }
            }
          },
          executive_summary: {
            type: 'object',
            properties: {
              overall_health: { type: 'string' },
              key_strengths: { 
                type: 'array',
                items: { type: 'string' }
              },
              critical_issues: {
                type: 'array', 
                items: { type: 'string' }
              },
              priority_actions: {
                type: 'array',
                items: { type: 'string' }
              }
            }
          },
          detailed_metrics: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                metric: { type: 'string' },
                value: { type: 'number' },
                benchmark: { type: 'string' },
                status: { type: 'string', enum: ['excellent', 'good', 'needs_improvement', 'measured'] }
              }
            }
          }
        }
      },
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'string',
            description: 'Error message'
          },
          details: {
            type: 'array',
            items: {
              type: 'object'
            },
            description: 'Detailed error information'
          }
        }
      }
    }
  },
  security: [
    {
      ApiKeyAuth: []
    }
  ],
  paths: {
    '/api/v1/health': {
      get: {
        summary: 'Health Check',
        description: 'Check API health status',
        security: [],
        responses: {
          '200': {
            description: 'API is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'healthy' },
                    timestamp: { type: 'string', format: 'date-time' },
                    version: { type: 'string', example: '1.0.0-mvp' }
                  }
                }
              }
            }
          }
        }
      }
    },
    '/api/v1/clients': {
      get: {
        summary: 'List Clients',
        description: 'Retrieve paginated list of clients',
        parameters: [
          {
            name: 'page',
            in: 'query',
            description: 'Page number',
            schema: { type: 'integer', default: 1 }
          },
          {
            name: 'limit',
            in: 'query',
            description: 'Items per page',
            schema: { type: 'integer', default: 10 }
          }
        ],
        responses: {
          '200': {
            description: 'List of clients',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    clients: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Client' }
                    },
                    pagination: {
                      type: 'object',
                      properties: {
                        page: { type: 'integer' },
                        limit: { type: 'integer' },
                        total: { type: 'integer' },
                        pages: { type: 'integer' }
                      }
                    }
                  }
                }
              }
            }
          },
          '401': {
            description: 'Unauthorized',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' }
              }
            }
          }
        }
      },
      post: {
        summary: 'Create Client',
        description: 'Create a new client',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'domain'],
                properties: {
                  name: { type: 'string', example: 'TechStartup SaaS' },
                  domain: { type: 'string', format: 'uri', example: 'https://techstartup.com' },
                  industry: { type: 'string', example: 'SaaS' },
                  ga_property_id: { type: 'string', example: 'GA4-123456789' }
                }
              }
            }
          }
        },
        responses: {
          '201': {
            description: 'Client created successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    client: { $ref: '#/components/schemas/Client' }
                  }
                }
              }
            }
          },
          '400': {
            description: 'Validation error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' }
              }
            }
          },
          '409': {
            description: 'Domain already exists',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' }
              }
            }
          }
        }
      }
    },
    '/api/v1/clients/{id}': {
      get: {
        summary: 'Get Client',
        description: 'Retrieve a specific client by ID',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'Client ID',
            schema: { type: 'integer' }
          }
        ],
        responses: {
          '200': {
            description: 'Client details',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    client: { $ref: '#/components/schemas/Client' }
                  }
                }
              }
            }
          },
          '404': {
            description: 'Client not found',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' }
              }
            }
          }
        }
      }
    },
    '/api/v1/audits': {
      post: {
        summary: 'Create Audit',
        description: 'Start a new audit for a client',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['client_id'],
                properties: {
                  client_id: { type: 'integer', example: 1 },
                  methodology: { 
                    type: 'string', 
                    enum: ['standard', 'estonian', 'comprehensive'],
                    default: 'standard',
                    example: 'estonian'
                  }
                }
              }
            }
          }
        },
        responses: {
          '201': {
            description: 'Audit started successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    audit: { $ref: '#/components/schemas/Audit' }
                  }
                }
              }
            }
          },
          '404': {
            description: 'Client not found',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' }
              }
            }
          }
        }
      }
    },
    '/api/v1/audits/{id}': {
      get: {
        summary: 'Get Audit',
        description: 'Retrieve audit details including metrics',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'Audit ID',
            schema: { type: 'integer' }
          }
        ],
        responses: {
          '200': {
            description: 'Audit details with metrics',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    audit: {
                      allOf: [
                        { $ref: '#/components/schemas/Audit' },
                        {
                          type: 'object',
                          properties: {
                            client_name: { type: 'string' },
                            client_domain: { type: 'string' },
                            metrics: {
                              type: 'array',
                              items: { $ref: '#/components/schemas/Metric' }
                            }
                          }
                        }
                      ]
                    }
                  }
                }
              }
            }
          },
          '404': {
            description: 'Audit not found',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' }
              }
            }
          }
        }
      }
    },
    '/api/v1/audits/{id}/report': {
      get: {
        summary: 'Generate Audit Report',
        description: 'Generate comprehensive audit report',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'Audit ID',
            schema: { type: 'integer' }
          },
          {
            name: 'format',
            in: 'query',
            description: 'Report format',
            schema: { type: 'string', enum: ['json'], default: 'json' }
          }
        ],
        responses: {
          '200': {
            description: 'Comprehensive audit report',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    report: { $ref: '#/components/schemas/AuditReport' }
                  }
                }
              }
            }
          },
          '404': {
            description: 'Audit not found or not completed',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' }
              }
            }
          }
        }
      }
    }
  }
};

module.exports = swaggerSpec;
