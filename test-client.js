// test-client.js - Exemple d'utilisation de l'API Growth Audit
const axios = require('axios');

class GrowthAuditClient {
  constructor(apiKey, baseURL = 'http://localhost:3000') {
    this.apiKey = apiKey;
    this.baseURL = baseURL;
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      headers: {
        'X-API-Key': this.apiKey,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });
  }

  // ================================
  // CLIENT METHODS
  // ================================

  async createClient(clientData) {
    try {
      const response = await this.axiosInstance.post('/api/v1/clients', clientData);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getClients(page = 1, limit = 10) {
    try {
      const response = await this.axiosInstance.get('/api/v1/clients', {
        params: { page, limit }
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getClient(clientId) {
    try {
      const response = await this.axiosInstance.get(`/api/v1/clients/${clientId}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // ================================
  // AUDIT METHODS
  // ================================

  async createAudit(clientId, methodology = 'standard') {
    try {
      const response = await this.axiosInstance.post('/api/v1/audits', {
        client_id: clientId,
        methodology
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getAudit(auditId) {
    try {
      const response = await this.axiosInstance.get(`/api/v1/audits/${auditId}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getAuditReport(auditId, format = 'json') {
    try {
      const response = await this.axiosInstance.get(`/api/v1/audits/${auditId}/report`, {
        params: { format }
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async waitForAuditCompletion(auditId, maxRetries = 30, intervalMs = 2000) {
    let retries = 0;
    
    while (retries < maxRetries) {
      try {
        const auditData = await this.getAudit(auditId);
        const status = auditData.audit.status;
        
        console.log(`⏳ Audit ${auditId} status: ${status}`);
        
        if (status === 'completed') {
          console.log(`✅ Audit ${auditId} completed successfully!`);
          return auditData;
        } else if (status === 'failed') {
          throw new Error(`Audit ${auditId} failed`);
        }
        
        // Wait before next check
        await new Promise(resolve => setTimeout(resolve, intervalMs));
        retries++;
        
      } catch (error) {
        console.error(`Error checking audit status: ${error.message}`);
        retries++;
      }
    }
    
    throw new Error(`Audit ${auditId} did not complete within expected time`);
  }

  // ================================
  // UTILITY METHODS
  // ================================

  async healthCheck() {
    try {
      const response = await axios.get(`${this.baseURL}/api/v1/health`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  handleError(error) {
    if (error.response) {
      // API responded with error status
      return new Error(`API Error ${error.response.status}: ${error.response.data.error}`);
    } else if (error.request) {
      // Request was made but no response received
      return new Error('No response from API server');
    } else {
      // Something else happened
      return new Error(`Request Error: ${error.message}`);
    }
  }
}

// ================================
// DEMONSTRATION SCRIPT
// ================================

async function demonstrateAPI() {
  console.log('🚀 Growth Audit API - Demonstration Script\n');
  
  // Initialize client with demo API key
  const client = new GrowthAuditClient('demo-key-12345-abcde');
  
  try {
    // 1. Health Check
    console.log('1. 🏥 Checking API health...');
    const health = await client.healthCheck();
    console.log(`   ✅ API Status: ${health.status} (v${health.version})\n`);

    // 2. Create a demo client
    console.log('2. 👤 Creating demo client...');
    const clientData = {
      name: 'TechStartup SaaS',
      domain: 'https://techstartup-demo.com',
      industry: 'SaaS',
      ga_property_id: 'GA4-DEMO-123456'
    };
    
    const newClient = await client.createClient(clientData);
    const clientId = newClient.client.id;
    console.log(`   ✅ Client created with ID: ${clientId}`);
    console.log(`   📄 Client: ${newClient.client.name} (${newClient.client.domain})\n`);

    // 3. List clients
    console.log('3. 📋 Listing all clients...');
    const clientsList = await client.getClients();
    console.log(`   ✅ Found ${clientsList.clients.length} clients`);
    clientsList.clients.forEach(c => {
      console.log(`   - ${c.name} (ID: ${c.id})`);
    });
    console.log('');

    // 4. Start Estonian methodology audit
    console.log('4. 🔍 Starting Estonian methodology audit...');
    const auditData = await client.createAudit(clientId, 'estonian');
    const auditId = auditData.audit.id;
    console.log(`   ✅ Audit started with ID: ${auditId}`);
    console.log(`   ⚡ Methodology: ${auditData.audit.methodology}\n`);

    // 5. Wait for audit completion
    console.log('5. ⏳ Waiting for audit completion...');
    const completedAudit = await client.waitForAuditCompletion(auditId);
    console.log(`   ✅ Audit completed with score: ${completedAudit.audit.score}/100`);
    console.log(`   📊 Metrics collected: ${completedAudit.audit.metrics.length}\n`);

    // 6. Get detailed audit results
    console.log('6. 📊 Analyzing audit metrics...');
    completedAudit.audit.metrics.forEach(metric => {
      let displayValue = metric.value;
      
      // Format display values
      if (metric.metric_type === 'bounce_rate' || metric.metric_type === 'conversion_rate') {
        displayValue = `${(metric.value * 100).toFixed(2)}%`;
      } else if (metric.metric_type === 'avg_session_duration') {
        displayValue = `${Math.floor(metric.value / 60)}:${(metric.value % 60).toString().padStart(2, '0')}`;
      } else if (metric.metric_type.includes('traffic') || metric.metric_type === 'organic_traffic_ratio') {
        displayValue = `${(metric.value * 100).toFixed(1)}%`;
      } else if (Number.isInteger(metric.value) && metric.value > 1000) {
        displayValue = metric.value.toLocaleString();
      }
      
      console.log(`   📈 ${metric.metric_type}: ${displayValue}`);
    });
    console.log('');

    // 7. Generate comprehensive report
    console.log('7. 📋 Generating comprehensive report...');
    const report = await client.getAuditReport(auditId);
    console.log(`   ✅ Report generated for ${report.report.audit_info.client_name}`);
    console.log(`   🎯 Overall Grade: ${report.report.audit_info.grade} (${report.report.audit_info.score}/100)`);
    console.log(`   📊 Health Status: ${report.report.executive_summary.overall_health}`);
    
    if (report.report.executive_summary.critical_issues.length > 0) {
      console.log(`   🚨 Critical Issues:`);
      report.report.executive_summary.critical_issues.forEach(issue => {
        console.log(`     - ${issue}`);
      });
    }
    
    if (report.report.executive_summary.priority_actions.length > 0) {
      console.log(`   🎯 Priority Actions:`);
      report.report.executive_summary.priority_actions.forEach(action => {
        console.log(`     - ${action}`);
      });
    }
    console.log('');

    // 8. Show Estonian methodology insights
    if (report.report.methodology_notes && report.report.methodology_notes.length > 0) {
      console.log('8. 🇪🇪 Estonian Methodology Insights:');
      report.report.methodology_notes.forEach(note => {
        console.log(`   💡 ${note}`);
      });
      console.log('');
    }

    console.log('🎉 Demonstration completed successfully!\n');
    console.log('🔗 Next Steps:');
    console.log('   - Check the full report JSON for detailed insights');
    console.log('   - Integrate this API into your agency workflow');
    console.log('   - Scale from manual audits to automated diagnostics');
    console.log('   - Start charging clients for real-time monitoring\n');

  } catch (error) {
    console.error('❌ Demonstration failed:', error.message);
    
    // Show available endpoints if API is running
    try {
      const infoResponse = await axios.get('http://localhost:3000/api/v1/info');
      console.log('\n📚 Available API endpoints:');
      infoResponse.data.endpoints.forEach(endpoint => {
        console.log(`   - ${endpoint}`);
      });
    } catch (infoError) {
      console.log('\n💡 Make sure the API server is running: npm start');
    }
  }
}

// ================================
// ADVANCED USAGE EXAMPLES
// ================================

async function advancedExamples() {
  const client = new GrowthAuditClient('demo-key-12345-abcde');
  
  console.log('🔬 Advanced Usage Examples\n');
  
  try {
    // Batch processing multiple clients
    console.log('1. 🔄 Batch processing example...');
    const clientsData = [
      { name: 'E-commerce Startup', domain: 'https://ecom-demo.com', industry: 'E-commerce' },
      { name: 'B2B SaaS', domain: 'https://b2b-demo.com', industry: 'SaaS' },
      { name: 'Fintech App', domain: 'https://fintech-demo.com', industry: 'Fintech' }
    ];
    
    const batchResults = [];
    for (const clientData of clientsData) {
      try {
        const newClient = await client.createClient(clientData);
        const audit = await client.createAudit(newClient.client.id, 'comprehensive');
        batchResults.push({
          client: newClient.client,
          audit: audit.audit
        });
        console.log(`   ✅ Started audit for ${clientData.name}`);
      } catch (error) {
        console.log(`   ❌ Failed to process ${clientData.name}: ${error.message}`);
      }
    }
    
    console.log(`\n   📊 Batch processing completed: ${batchResults.length} audits started\n`);
    
  } catch (error) {
    console.error('❌ Advanced examples failed:', error.message);
  }
}

// Export for use as module
module.exports = GrowthAuditClient;

// Run demonstration if called directly
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--advanced')) {
    advancedExamples();
  } else {
    demonstrateAPI();
  }
}
