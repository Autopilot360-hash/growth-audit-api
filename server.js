// server.js - Growth Audit API MVP
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const sqlite3 = require('sqlite3').verbose();
const { body, validationResult, param } = require('express-validator');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger-config');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';

// Database setup
const db = new sqlite3.Database('./growth_audit.db');

// Initialize database tables
db.serialize(() => {
  // Clients table
  db.run(`CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    domain TEXT UNIQUE NOT NULL,
    industry TEXT,
    ga_property_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    metadata TEXT DEFAULT '{}'
  )`);

  // Audits table
  db.run(`CREATE TABLE IF NOT EXISTS audits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER,
    status TEXT CHECK(status IN ('pending', 'running', 'completed', 'failed')) DEFAULT 'pending',
    results TEXT DEFAULT '{}',
    score INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    FOREIGN KEY(client_id) REFERENCES clients(id)
  )`);

  // Metrics table
  db.run(`CREATE TABLE IF NOT EXISTS metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    audit_id INTEGER,
    metric_type TEXT NOT NULL,
    value REAL NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    metadata TEXT DEFAULT '{}',
    FOREIGN KEY(audit_id) REFERENCES audits(id)
  )`);

  // API Keys table (simple auth for MVP)
  db.run(`CREATE TABLE IF NOT EXISTS api_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key_name TEXT NOT NULL,
    api_key TEXT UNIQUE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Insert demo API key
  const demoKey = 'demo-key-12345-abcde';
  db.run(`INSERT OR IGNORE INTO api_keys (key_name, api_key) VALUES (?, ?)`, 
    ['Demo Key', demoKey]);
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests, please try again later' }
});
app.use('/api/', limiter);

// Swagger documentation
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Authentication middleware
const authenticateApiKey = (req, res, next) => {
  const apiKey = req.header('X-API-Key');
  
  if (!apiKey) {
    return res.status(401).json({ error: 'API key required' });
  }

  db.get('SELECT * FROM api_keys WHERE api_key = ? AND is_active = TRUE', 
    [apiKey], (err, row) => {
      if (err || !row) {
        return res.status(401).json({ error: 'Invalid API key' });
      }
      req.apiKey = row;
      next();
    });
};

// Error handling
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }
  next();
};

// ================================
// CLIENTS ENDPOINTS
// ================================

// GET /api/v1/clients - List all clients
app.get('/api/v1/clients', authenticateApiKey, (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;
  
  db.all(`SELECT id, name, domain, industry, created_at FROM clients 
          LIMIT ? OFFSET ?`, [limit, offset], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    db.get('SELECT COUNT(*) as total FROM clients', (countErr, countRow) => {
      if (countErr) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      res.json({
        clients: rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countRow.total,
          pages: Math.ceil(countRow.total / limit)
        }
      });
    });
  });
});

// POST /api/v1/clients - Create new client
app.post('/api/v1/clients', 
  authenticateApiKey,
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('domain').isURL().withMessage('Valid domain URL is required'),
    body('industry').optional().isString(),
    body('ga_property_id').optional().isString()
  ],
  handleValidationErrors,
  (req, res) => {
    const { name, domain, industry, ga_property_id } = req.body;
    
    db.run(`INSERT INTO clients (name, domain, industry, ga_property_id) 
            VALUES (?, ?, ?, ?)`, 
      [name, domain, industry, ga_property_id], function(err) {
        if (err) {
          if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({ error: 'Domain already exists' });
          }
          return res.status(500).json({ error: 'Failed to create client' });
        }
        
        db.get('SELECT * FROM clients WHERE id = ?', [this.lastID], (getErr, row) => {
          if (getErr) {
            return res.status(500).json({ error: 'Failed to retrieve created client' });
          }
          res.status(201).json({ client: row });
        });
      });
  }
);

// GET /api/v1/clients/:id - Get specific client
app.get('/api/v1/clients/:id', 
  authenticateApiKey,
  [param('id').isInt().withMessage('Client ID must be an integer')],
  handleValidationErrors,
  (req, res) => {
    const { id } = req.params;
    
    db.get('SELECT * FROM clients WHERE id = ?', [id], (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!row) {
        return res.status(404).json({ error: 'Client not found' });
      }
      res.json({ client: row });
    });
  }
);

// ================================
// AUDITS ENDPOINTS
// ================================

// Simulated Google Analytics data fetcher
const fetchGoogleAnalyticsData = async (domain, gaPropertyId) => {
  // In real implementation, this would call Google Analytics 4 API
  // For MVP, we return simulated realistic data
  
  const baseData = {
    sessions: Math.floor(Math.random() * 50000) + 10000,
    users: Math.floor(Math.random() * 35000) + 7000,
    pageviews: Math.floor(Math.random() * 150000) + 30000,
    bounceRate: (Math.random() * 0.4 + 0.3), // 30-70%
    avgSessionDuration: Math.floor(Math.random() * 300) + 120, // 2-7 minutes
    conversionRate: (Math.random() * 0.05 + 0.01), // 1-6%
    channelData: {
      organic: Math.random() * 0.4 + 0.2, // 20-60%
      direct: Math.random() * 0.3 + 0.15, // 15-45%
      social: Math.random() * 0.2 + 0.05, // 5-25%
      paid: Math.random() * 0.15 + 0.05, // 5-20%
      referral: Math.random() * 0.1 + 0.05 // 5-15%
    }
  };
  
  return baseData;
};

// Calculate audit score based on metrics
const calculateAuditScore = (metrics) => {
  let score = 0;
  
  // Conversion rate scoring (0-30 points)
  const conversionRate = metrics.find(m => m.metric_type === 'conversion_rate')?.value || 0;
  score += Math.min(30, conversionRate * 600); // 5% = 30 points
  
  // Bounce rate scoring (0-25 points) - lower is better
  const bounceRate = metrics.find(m => m.metric_type === 'bounce_rate')?.value || 1;
  score += Math.max(0, 25 - (bounceRate * 50)); // 50% = 12.5 points
  
  // Session duration scoring (0-20 points)
  const avgDuration = metrics.find(m => m.metric_type === 'avg_session_duration')?.value || 0;
  score += Math.min(20, avgDuration / 15); // 300 seconds = 20 points
  
  // Traffic volume scoring (0-15 points)
  const sessions = metrics.find(m => m.metric_type === 'sessions')?.value || 0;
  score += Math.min(15, sessions / 3333); // 50k sessions = 15 points
  
  // Channel diversity scoring (0-10 points)
  const organicTraffic = metrics.find(m => m.metric_type === 'organic_traffic_ratio')?.value || 0;
  score += Math.min(10, organicTraffic * 25); // 40% organic = 10 points
  
  return Math.round(score);
};

// POST /api/v1/audits - Create new audit
app.post('/api/v1/audits',
  authenticateApiKey,
  [
    body('client_id').isInt().withMessage('Client ID must be an integer'),
    body('methodology').optional().isIn(['standard', 'estonian', 'comprehensive'])
  ],
  handleValidationErrors,
  async (req, res) => {
    const { client_id, methodology = 'standard' } = req.body;
    
    // Verify client exists
    db.get('SELECT * FROM clients WHERE id = ?', [client_id], async (err, client) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!client) {
        return res.status(404).json({ error: 'Client not found' });
      }
      
      // Create audit record
      db.run(`INSERT INTO audits (client_id, status) VALUES (?, 'running')`, 
        [client_id], function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to create audit' });
          }
          
          const auditId = this.lastID;
          
          // Start async audit process
          processAudit(auditId, client, methodology);
          
          res.status(201).json({
            audit: {
              id: auditId,
              client_id: client_id,
              status: 'running',
              methodology,
              created_at: new Date().toISOString()
            }
          });
        });
    });
  }
);

// Async audit processing
const processAudit = async (auditId, client, methodology) => {
  try {
    // Simulate processing delay
    setTimeout(async () => {
      // Fetch analytics data
      const analyticsData = await fetchGoogleAnalyticsData(
        client.domain, 
        client.ga_property_id
      );
      
      // Store metrics
      const metrics = [
        { type: 'sessions', value: analyticsData.sessions },
        { type: 'users', value: analyticsData.users },
        { type: 'pageviews', value: analyticsData.pageviews },
        { type: 'bounce_rate', value: analyticsData.bounceRate },
        { type: 'avg_session_duration', value: analyticsData.avgSessionDuration },
        { type: 'conversion_rate', value: analyticsData.conversionRate },
        { type: 'organic_traffic_ratio', value: analyticsData.channelData.organic }
      ];
      
      // Insert metrics
      for (const metric of metrics) {
        db.run(`INSERT INTO metrics (audit_id, metric_type, value) VALUES (?, ?, ?)`,
          [auditId, metric.type, metric.value]);
      }
      
      // Calculate score
      const score = calculateAuditScore(metrics.map(m => ({ 
        metric_type: m.type, 
        value: m.value 
      })));
      
      // Generate insights based on methodology
      const insights = generateInsights(metrics, methodology);
      
      // Update audit as completed
      db.run(`UPDATE audits SET status = 'completed', score = ?, results = ?, completed_at = ? 
              WHERE id = ?`, 
        [score, JSON.stringify(insights), new Date().toISOString(), auditId]);
        
    }, methodology === 'comprehensive' ? 5000 : 2000); // Simulate processing time
    
  } catch (error) {
    // Mark audit as failed
    db.run(`UPDATE audits SET status = 'failed' WHERE id = ?`, [auditId]);
  }
};

// Generate insights based on methodology
const generateInsights = (metrics, methodology) => {
  const conversionRate = metrics.find(m => m.type === 'conversion_rate')?.value || 0;
  const bounceRate = metrics.find(m => m.type === 'bounce_rate')?.value || 0;
  const sessions = metrics.find(m => m.type === 'sessions')?.value || 0;
  
  const insights = {
    summary: `Audit completed using ${methodology} methodology`,
    key_findings: [],
    recommendations: [],
    methodology_notes: []
  };
  
  // Standard insights
  if (conversionRate < 0.02) {
    insights.key_findings.push("Low conversion rate detected");
    insights.recommendations.push("Optimize landing pages and checkout flow");
  }
  
  if (bounceRate > 0.6) {
    insights.key_findings.push("High bounce rate indicates engagement issues");
    insights.recommendations.push("Improve page load speed and content relevance");
  }
  
  // Estonian methodology specific insights
  if (methodology === 'estonian') {
    insights.methodology_notes.push("Estonian Precision Analysis: Focus on scalability metrics");
    insights.recommendations.push("Implement data-driven growth loops like successful Estonian unicorns");
    
    if (sessions < 20000) {
      insights.key_findings.push("Traffic volume below Estonian startup benchmarks");
      insights.recommendations.push("Consider aggressive growth tactics used by Skype and Wise");
    }
  }
  
  return insights;
};

// GET /api/v1/audits/:id - Get audit details
app.get('/api/v1/audits/:id',
  authenticateApiKey,
  [param('id').isInt().withMessage('Audit ID must be an integer')],
  handleValidationErrors,
  (req, res) => {
    const { id } = req.params;
    
    db.get(`SELECT a.*, c.name as client_name, c.domain as client_domain 
            FROM audits a 
            JOIN clients c ON a.client_id = c.id 
            WHERE a.id = ?`, [id], (err, audit) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!audit) {
        return res.status(404).json({ error: 'Audit not found' });
      }
      
      // Get metrics for this audit
      db.all('SELECT * FROM metrics WHERE audit_id = ?', [id], (metricsErr, metrics) => {
        if (metricsErr) {
          return res.status(500).json({ error: 'Failed to fetch metrics' });
        }
        
        // Parse JSON fields
        try {
          audit.results = JSON.parse(audit.results || '{}');
        } catch (e) {
          audit.results = {};
        }
        
        res.json({
          audit: {
            ...audit,
            metrics
          }
        });
      });
    });
  }
);

// GET /api/v1/audits/:id/report - Generate audit report
app.get('/api/v1/audits/:id/report',
  authenticateApiKey,
  [param('id').isInt().withMessage('Audit ID must be an integer')],
  handleValidationErrors,
  (req, res) => {
    const { id } = req.params;
    const { format = 'json' } = req.query;
    
    db.get(`SELECT a.*, c.name as client_name, c.domain as client_domain, c.industry
            FROM audits a 
            JOIN clients c ON a.client_id = c.id 
            WHERE a.id = ? AND a.status = 'completed'`, [id], (err, audit) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!audit) {
        return res.status(404).json({ error: 'Audit not found or not completed' });
      }
      
      db.all('SELECT * FROM metrics WHERE audit_id = ?', [id], (metricsErr, metrics) => {
        if (metricsErr) {
          return res.status(500).json({ error: 'Failed to fetch metrics' });
        }
        
        // Generate report
        const report = generateAuditReport(audit, metrics);
        
        if (format === 'json') {
          res.json({ report });
        } else {
          res.status(400).json({ error: 'Only JSON format supported in MVP' });
        }
      });
    });
  }
);

// Generate comprehensive audit report
const generateAuditReport = (audit, metrics) => {
  try {
    const results = JSON.parse(audit.results || '{}');
    
    return {
      audit_info: {
        id: audit.id,
        client_name: audit.client_name,
        domain: audit.client_domain,
        industry: audit.industry,
        score: audit.score,
        grade: getScoreGrade(audit.score),
        completed_at: audit.completed_at
      },
      executive_summary: {
        overall_health: audit.score >= 70 ? 'Excellent' : audit.score >= 50 ? 'Good' : 'Needs Improvement',
        key_strengths: results.key_findings?.filter(f => f.includes('good') || f.includes('strong')) || [],
        critical_issues: results.key_findings?.filter(f => !f.includes('good') && !f.includes('strong')) || [],
        priority_actions: results.recommendations?.slice(0, 3) || []
      },
      detailed_metrics: metrics.map(m => ({
        metric: m.metric_type,
        value: m.value,
        benchmark: getMetricBenchmark(m.metric_type),
        status: getMetricStatus(m.metric_type, m.value)
      })),
      growth_opportunities: results.recommendations || [],
      methodology_notes: results.methodology_notes || [],
      next_steps: [
        "Implement priority actions within 30 days",
        "Monitor key metrics weekly",
        "Schedule follow-up audit in 90 days"
      ]
    };
  } catch (error) {
    return { error: 'Failed to generate report' };
  }
};

// Helper functions
const getScoreGrade = (score) => {
  if (score >= 80) return 'A';
  if (score >= 70) return 'B';
  if (score >= 60) return 'C';
  if (score >= 50) return 'D';
  return 'F';
};

const getMetricBenchmark = (metricType) => {
  const benchmarks = {
    conversion_rate: '2-5%',
    bounce_rate: '26-40%',
    avg_session_duration: '2-3 minutes',
    sessions: '10,000+ monthly',
    organic_traffic_ratio: '30-50%'
  };
  return benchmarks[metricType] || 'Industry average';
};

const getMetricStatus = (metricType, value) => {
  switch (metricType) {
    case 'conversion_rate':
      return value >= 0.03 ? 'excellent' : value >= 0.02 ? 'good' : 'needs_improvement';
    case 'bounce_rate':
      return value <= 0.4 ? 'excellent' : value <= 0.6 ? 'good' : 'needs_improvement';
    case 'avg_session_duration':
      return value >= 180 ? 'excellent' : value >= 120 ? 'good' : 'needs_improvement';
    default:
      return 'measured';
  }
};

// ================================
// HEALTH & INFO ENDPOINTS
// ================================

// GET /api/v1/health - Health check
app.get('/api/v1/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    version: '1.0.0-mvp' 
  });
});

// GET /api/v1/info - API information
app.get('/api/v1/info', (req, res) => {
  res.json({
    api_name: 'Growth Analytics & Audit Platform',
    version: '1.0.0-mvp',
    description: 'Automated SaaS growth audits with Estonian methodology',
    endpoints: [
      'GET /api/v1/clients',
      'POST /api/v1/clients',
      'GET /api/v1/clients/:id',
      'POST /api/v1/audits',
      'GET /api/v1/audits/:id',
      'GET /api/v1/audits/:id/report'
    ],
    documentation: '/docs'
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Growth Analytics & Audit Platform API',
    documentation: '/docs',
    health: '/api/v1/health',
    info: '/api/v1/info'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Growth Audit API running on port ${PORT}`);
  console.log(`📚 Documentation: http://localhost:${PORT}/docs`);
  console.log(`�� Demo API Key: demo-key-12345-abcde`);
});

module.exports = app;
