const entraUS = 'https://www.microsoft.com/en-us/security/business/microsoft-entra-pricing'
const entraUK = 'https://www.microsoft.com/en-gb/security/microsoft-entra-pricing'
const defenderUS = 'https://www.microsoft.com/en-us/security/business/endpoint-security/microsoft-defender-business'
const defenderUK = 'https://www.microsoft.com/en-gb/security/business/endpoint-security/microsoft-defender-business'
const datadogPricing = 'https://www.datadoghq.com/pricing/'
const datadogNetwork = 'https://www.datadoghq.com/product/network-monitoring/'
const cloudflarePricing = 'https://www.cloudflare.com/plans/'
const cloudflareBilling = 'https://developers.cloudflare.com/billing/manage/change-plan/'
const cloudflareNetwork = 'https://www.cloudflare.com/products/ddos/'
const backupPricing = 'https://aws.amazon.com/backup/pricing/'
const backupProduct = 'https://aws.amazon.com/backup/'

export const pricedEvidence = [
  {
    id: 'microsoft-entra-id',
    vendor: 'Microsoft',
    offer: 'Microsoft Entra ID',
    group: 'platform',
    categories: ['Cybersecurity'],
    keywords: ['identity', 'iam', 'account takeover', 'stolen credentials', 'passkey', 'passkeys', 'mfa', 'multi-factor authentication', 'authentication', 'conditional access', 'sign-in', 'sign-ins', 'privileged access'],
    coverage: ['Phishing-resistant authentication', 'Conditional Access', 'Risk-based access controls in P2'],
    summary: 'Microsoft lists phishing-resistant authentication and Conditional Access in Entra ID P1. Its P2 plan adds adaptive risk detection and privileged access capabilities.',
    marketInsight: 'The published per-user rate sets a software reference for identity controls. Buyers may already have P1 or P2 in an eligible Microsoft 365 subscription, which changes the incremental cost of adopting the control.',
    compare: 'Test risky sign-in handling, recovery for legitimate users, and rollout effort across the identity systems in scope. Price the management and response service separately from licensing.',
    sources: [
      { label: 'Microsoft Entra UK features and list prices', url: entraUK },
      { label: 'Microsoft Entra US features and list prices', url: entraUS },
    ],
    pricing: {
      kind: 'published',
      note: 'Standalone identity software. Eligible Microsoft 365 subscriptions may already include P1 or P2. UK figures exclude VAT.',
      source: { label: 'Microsoft Entra pricing', url: entraUK },
      points: [
        { amount: 5.4, currency: 'GBP', unit: 'user/month', tier: 'Entra ID P1', region: 'UK', terms: 'Paid yearly. Annual subscription automatically renews. Excludes VAT.', url: entraUK },
        { amount: 7.7, currency: 'GBP', unit: 'user/month', tier: 'Entra ID P2', region: 'UK', terms: 'Paid yearly. Annual subscription automatically renews. Excludes VAT.', url: entraUK },
        { amount: 6, currency: 'USD', unit: 'user/month', tier: 'Entra ID P1', region: 'US', terms: 'Paid yearly with an annual commitment.', url: entraUS },
        { amount: 9, currency: 'USD', unit: 'user/month', tier: 'Entra ID P2', region: 'US', terms: 'Paid yearly with an annual commitment.', url: entraUS },
      ],
    },
  },
  {
    id: 'microsoft-defender-business',
    vendor: 'Microsoft',
    offer: 'Defender for Business',
    group: 'platform',
    categories: ['Cybersecurity'],
    keywords: ['endpoint', 'endpoints', 'malware', 'ransomware', 'device security', 'device compromise', 'endpoint protection', 'edr', 'quarantine', 'endpoint response'],
    coverage: ['Endpoint detection and response', 'Automated investigation and remediation', 'Cross-platform device protection'],
    summary: 'Microsoft lists endpoint detection and response with automatic disruption, automated investigation and remediation, and coverage across Windows, macOS, iOS and Android.',
    marketInsight: 'The standalone rate benchmarks a device protection product for smaller organisations. An international enterprise comparison needs an equivalent estate size, support model and endpoint scope.',
    compare: 'Compare time to triage and contain a device alert, time to return it to service, and coverage across the in-scope estate. Include any required servers and managed response separately.',
    sources: [
      { label: 'Defender for Business UK features and pricing', url: defenderUK },
      { label: 'Defender for Business US features and pricing', url: defenderUS },
    ],
    pricing: {
      kind: 'published',
      note: 'Standalone product for up to 300 users and up to five devices per user. Servers require a separate add-on.',
      source: { label: 'Defender for Business pricing', url: defenderUK },
      points: [
        { amount: 2.3, currency: 'GBP', unit: 'user/month', tier: 'Defender for Business', region: 'UK', terms: 'Paid yearly. Annual subscription automatically renews. Excludes VAT.', url: defenderUK },
        { amount: 3, currency: 'USD', unit: 'user/month', tier: 'Defender for Business', region: 'US', terms: 'Paid yearly. Annual subscription automatically renews.', url: defenderUS },
      ],
    },
  },
  {
    id: 'datadog-network-monitoring',
    vendor: 'Datadog',
    offer: 'Network Monitoring',
    group: 'platform',
    categories: ['Network Operations', 'Service Assurance', 'Service Delivery'],
    keywords: ['network telemetry', 'monitoring', 'observability', 'anomaly detection', 'predictive network', 'network assurance', 'packet loss', 'latency', 'degradation', 'network performance', 'fault isolation', 'device monitoring'],
    coverage: ['Hybrid network telemetry', 'Application and infrastructure correlation', 'Packet loss and latency visibility', 'Network alerting'],
    summary: 'Datadog describes cloud network and device monitoring across cloud, hybrid and on-premises environments, with traffic-to-infrastructure correlation and hop-level latency and packet loss visibility.',
    marketInsight: 'A per-host monitoring reference makes it possible to separate the cost of telemetry software from an operated assurance service. Published product features already cover traffic correlation, so customer impact evidence and response execution are useful points for the idea to test.',
    compare: 'Measure detection and diagnosis time, false alerts, monitored inventory and handoff into live operations. Include the polling or infrastructure hosts and support plan needed for the chosen deployment.',
    sources: [
      { label: 'Datadog Network Monitoring capabilities', url: datadogNetwork },
      { label: 'Datadog cloud and device monitoring pricing', url: datadogPricing },
    ],
    pricing: {
      kind: 'published',
      note: 'Cloud plans use monitored physical or virtual hosts. Device Monitoring uses monitored devices and may require infrastructure hosts for polling. Rates exclude other modules and managed service delivery.',
      source: { label: 'Datadog pricing · Network Monitoring section', url: datadogPricing },
      points: [
        { amount: 5, currency: 'USD', unit: 'host/month', tier: 'Cloud Network Monitoring', region: 'Published USD list', terms: 'Starting at the annual billing rate.', url: datadogPricing },
        { amount: 7.2, currency: 'USD', unit: 'host/month', tier: 'Cloud Network Monitoring on demand', region: 'Published USD list', terms: 'Published on-demand rate.', url: datadogPricing },
        { amount: 7, currency: 'USD', unit: 'device/month', tier: 'Network Device Monitoring', region: 'Published USD list', terms: 'Starting at the annual billing rate. Polling infrastructure is priced separately.', url: datadogPricing },
      ],
    },
  },
  {
    id: 'cloudflare-web-protection',
    vendor: 'Cloudflare',
    offer: 'Website application plans',
    group: 'platform',
    categories: ['Cybersecurity', 'Service Assurance'],
    keywords: ['ddos', 'denial of service', 'traffic flood', 'waf', 'web application firewall', 'website protection', 'web traffic', 'edge protection', 'website availability', 'application protection'],
    coverage: ['Web application delivery', 'Unmetered DDoS protection', 'Managed web security rules'],
    summary: 'Cloudflare lists unmetered DDoS protection, CDN and a free managed ruleset on its website plan comparison. The site lists a custom annual Contract option for mission-critical applications.',
    marketInsight: 'Published website plan rates are a useful entry price for a web application control. A managed network offer covers a different scope, including accountable incident handling and service commitments.',
    compare: 'Compare covered applications and network scope, response ownership, support terms, observed availability and impact on legitimate traffic.',
    sources: [
      { label: 'Cloudflare website plan comparison and rates', url: cloudflarePricing },
      { label: 'Cloudflare domain plan billing terms', url: cloudflareBilling },
      { label: 'Cloudflare web and network protection scopes', url: cloudflareNetwork },
    ],
    pricing: {
      kind: 'published',
      note: 'Website plan rates only. Mission-critical Contract pricing is custom. Enterprise IP-network protection and an operated response are separate commercial scopes.',
      source: { label: 'Cloudflare plans and pricing', url: cloudflarePricing },
      points: [
        { amount: 20, currency: 'USD', unit: 'domain/month', tier: 'Pro', region: 'Published USD list', terms: 'Billed annually. Cloudflare describes Pro as for professional websites that are not business-critical.', url: cloudflarePricing },
        { amount: 25, currency: 'USD', unit: 'domain/month', tier: 'Pro monthly', region: 'Published USD list', terms: 'Billed monthly.', url: cloudflarePricing },
        { amount: 200, currency: 'USD', unit: 'domain/month', tier: 'Business', region: 'Published USD list', terms: 'Billed annually. Website plan for small businesses operating online.', url: cloudflarePricing },
        { amount: 250, currency: 'USD', unit: 'domain/month', tier: 'Business monthly', region: 'Published USD list', terms: 'Billed monthly.', url: cloudflarePricing },
      ],
    },
  },
  {
    id: 'aws-backup',
    vendor: 'Amazon Web Services',
    offer: 'AWS Backup',
    group: 'platform',
    categories: ['Service Assurance', 'Service Delivery', 'Cybersecurity'],
    keywords: ['backup', 'disaster recovery', 'ransomware recovery', 'data recovery', 'restore', 'restore testing', 'resilience', 'recovery point', 'recovery time', 'air-gapped vault'],
    coverage: ['Policy-based backup', 'Recovery testing and restoration pricing', 'Logically air-gapped vault option'],
    summary: 'AWS describes centralised, automated data protection across AWS services and hybrid workloads. Its published pricing separates backup storage, transfers, restores, and evaluations.',
    marketInsight: 'A storage rate gives a low-level cloud cost input for an AWS recovery scenario. A BT International idea can test value in delivering verifiable service recovery across the agreed estate, including coordination and validation.',
    compare: 'Exercise restoration end to end and measure actual recovery time, recoverable data, workload coverage and total monthly cost, including transfer and any required recovery testing.',
    sources: [
      { label: 'AWS Backup product overview', url: backupProduct },
      { label: 'AWS Backup pricing and regional examples', url: backupPricing },
    ],
    pricing: {
      kind: 'published',
      note: 'Specific AWS EFS backup storage example in US East (N. Virginia). Pricing varies by workload, storage tier and region. Transfers, restoration and evaluations can incur separate charges.',
      source: { label: 'AWS Backup pricing · Example 1', url: backupPricing },
      points: [
        { amount: 0.05, currency: 'USD', unit: 'GB/month', tier: 'Amazon EFS backup storage', region: 'US East (N. Virginia)', terms: 'Usage-based AWS pricing example. No stated minimum or setup charge. Transfer, restoration and evaluation charges are separate.', url: backupPricing },
      ],
    },
  },
]
