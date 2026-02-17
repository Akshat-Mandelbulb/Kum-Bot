import axios from "axios";
import type { ScrapedFaq } from "@shared/schema";

const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY || "";
const FAQ_URL = "https://investkarnataka.co.in/faq";

interface FirecrawlResponse {
  success: boolean;
  data?: {
    markdown?: string;
    content?: string;
    html?: string;
  };
  error?: string;
}

export async function scrapeFaqs(): Promise<ScrapedFaq[]> {
  if (!FIRECRAWL_API_KEY) {
    console.log("FIRECRAWL_API_KEY not set, using default FAQs");
    return getDefaultFaqs();
  }

  try {
    const response = await axios.post<FirecrawlResponse>(
      "https://api.firecrawl.dev/v1/scrape",
      {
        url: FAQ_URL,
        formats: ["markdown"],
      },
      {
        headers: {
          Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.data.success || !response.data.data?.markdown) {
      console.error("Firecrawl scraping failed:", response.data.error);
      return getDefaultFaqs();
    }

    const markdown = response.data.data.markdown;
    const faqs = parseFaqsFromMarkdown(markdown);

    if (faqs.length === 0) {
      console.log("No FAQs parsed from scraped content, using defaults");
      return getDefaultFaqs();
    }

    console.log(`Successfully scraped ${faqs.length} FAQs`);
    return faqs;
  } catch (error) {
    console.error("Error scraping FAQs:", error);
    return getDefaultFaqs();
  }
}

function parseFaqsFromMarkdown(markdown: string): ScrapedFaq[] {
  const faqs: ScrapedFaq[] = [];
  
  const questionPatterns = [
    /(?:^|\n)(?:#{1,3}\s*)?(?:\d+\.\s*)?(?:Q[:\.]?\s*)?(.+\?)\s*\n+(?:A[:\.]?\s*)?([^#\n]+(?:\n(?![#\d])[^\n]+)*)/gi,
    /(?:^|\n)\*\*(.+\?)\*\*\s*\n+([^*\n]+(?:\n(?!\*\*)[^\n]+)*)/gi,
    /(?:^|\n)(?:Question[:\s]*)?(.+\?)\s*\n+(?:Answer[:\s]*)?([^\n]+(?:\n(?!Question)[^\n]+)*)/gi,
  ];

  for (const pattern of questionPatterns) {
    let match;
    while ((match = pattern.exec(markdown)) !== null) {
      const question = match[1].trim().replace(/\*\*/g, "");
      const answer = match[2].trim().replace(/\*\*/g, "");
      
      if (question.length > 10 && answer.length > 20) {
        const existingFaq = faqs.find(f => f.question.toLowerCase() === question.toLowerCase());
        if (!existingFaq) {
          faqs.push({
            question,
            answer,
            category: detectCategory(question),
          });
        }
      }
    }
  }

  return faqs;
}

function detectCategory(question: string): string {
  const q = question.toLowerCase();
  
  if (q.includes("incentive") || q.includes("subsidy") || q.includes("benefit")) {
    return "Incentives & Benefits";
  }
  if (q.includes("apply") || q.includes("application") || q.includes("process") || q.includes("procedure")) {
    return "Application Process";
  }
  if (q.includes("eligible") || q.includes("eligibility") || q.includes("criteria") || q.includes("qualify")) {
    return "Eligibility";
  }
  if (q.includes("policy") || q.includes("policies") || q.includes("law") || q.includes("regulation")) {
    return "Policies & Regulations";
  }
  if (q.includes("sector") || q.includes("industry") || q.includes("manufacturing") || q.includes("it")) {
    return "Sectors & Industries";
  }
  if (q.includes("land") || q.includes("zone") || q.includes("location") || q.includes("infrastructure")) {
    return "Land & Infrastructure";
  }
  if (q.includes("document") || q.includes("registration") || q.includes("clearance") || q.includes("approval")) {
    return "Documentation & Approvals";
  }
  
  return "General";
}

function getDefaultFaqs(): ScrapedFaq[] {
  return [
    // ===== GENERAL (6 questions) =====
    {
      question: "What is Karnataka's Single Window Clearance System (SWS)?",
      answer: "Karnataka's Single Window Clearance System (SWS) is a unified online platform that enables investors to obtain all necessary approvals, permits, licenses, and clearances from various government departments through a single portal. The SWS streamlines the investment process by eliminating the need to visit multiple offices, providing time-bound services with defined Service Level Agreements (SLAs), and offering end-to-end online processing of applications. The system is managed by Karnataka Udyog Mitra (KUM) and covers over 50 services across multiple departments including Industries, Labour, Environment, Fire Safety, BESCOM, and other regulatory bodies.",
      category: "General",
    },
    {
      question: "What are the key objectives of the Single Window Clearance System (SWS)?",
      answer: "The key objectives of Karnataka's Single Window Clearance System are: 1) Simplify and streamline the approval process for businesses, 2) Provide a single point of contact for all regulatory approvals, 3) Ensure transparency and accountability in government services, 4) Reduce processing time through time-bound clearances with defined SLAs, 5) Enable online tracking and monitoring of application status, 6) Minimize physical interaction with multiple government departments, 7) Facilitate ease of doing business in Karnataka, 8) Provide automated workflows and escalation mechanisms, and 9) Maintain a comprehensive database of all investment projects in the state.",
      category: "General",
    },
    {
      question: "How to avail services of Karnataka's SWS?",
      answer: "To avail services of Karnataka's Single Window System: 1) Visit the official portal at investkarnataka.co.in, 2) Register as a new user by providing business entity details and creating login credentials, 3) Complete the registration process with PAN verification, 4) Log in to your dashboard, 5) Use the Combined Application Form (CAF) to apply for project approval, 6) Select and apply for required departmental clearances, 7) Upload necessary documents and pay applicable fees online, 8) Track application status through the investor dashboard, 9) Receive approvals and certificates digitally. The portal also provides wizards and the UMA ChatBot for guidance.",
      category: "General",
    },
    {
      question: "What is the Invest Karnataka Forum?",
      answer: "The Invest Karnataka Forum is an apex-level platform that brings together key stakeholders in Karnataka's investment ecosystem. It serves as a collaborative space for government officials, industry leaders, investors, and policy makers to discuss investment opportunities, address challenges, and formulate strategies to attract investments to the state. The Forum organizes the Global Investors Meet (GIM), investor roundtables, sector-specific conclaves, and policy deliberations. It plays a crucial role in positioning Karnataka as a preferred investment destination and facilitating dialogue between the government and the business community.",
      category: "General",
    },
    {
      question: "What is Karnataka Udyog Mitra and what is its role?",
      answer: "Karnataka Udyog Mitra (KUM) is the nodal agency for investment promotion and facilitation in Karnataka, operating under the Department of Industries and Commerce. Its key roles include: 1) Operating the Single Window Clearance System for all investment approvals, 2) Facilitating investor handholding from project conceptualization to commissioning, 3) Organizing investor meets and roadshows, 4) Providing pre-investment advisory services, 5) Coordinating between various government departments for approvals, 6) Maintaining the land bank portal and facilitating land allotments through KIADB, 7) Processing incentive applications under state industrial policies, 8) Handling investor grievances and escalations, and 9) Publishing investment guides and policy documents.",
      category: "General",
    },
    {
      question: "Is the Single Window System only for new investors/investments into the state?",
      answer: "No, the Single Window System is not only for new investors. It caters to: 1) New investors setting up greenfield projects, 2) Existing businesses planning expansion or diversification, 3) Companies seeking to relocate or establish additional units, 4) Operating businesses requiring renewal of licenses and permits, 5) Enterprises applying for incentive claims under state policies, 6) MSMEs and startups seeking registrations and approvals, 7) Industries requiring change in land use or additional clearances. The SWS serves as a comprehensive platform for all business regulatory needs throughout the lifecycle of an enterprise in Karnataka.",
      category: "General",
    },
    
    // ===== REGISTRATION & DATA MIGRATION (12 questions) =====
    {
      question: "What is the Registration process for the Karnataka Single Window System?",
      answer: "The registration process for Karnataka SWS involves: 1) Visit investkarnataka.co.in and click 'Register', 2) Select entity type (Company/LLP/Partnership/Proprietorship/Others), 3) Enter business entity name and PAN details, 4) Provide authorized signatory information including name, designation, email, and mobile number, 5) Complete PAN validation through the integrated verification system, 6) Create a secure password meeting complexity requirements, 7) Verify email address through OTP, 8) Verify mobile number through OTP, 9) Accept terms and conditions, 10) Complete registration and receive confirmation. After registration, you can log in to access the investor dashboard and apply for services.",
      category: "Registration",
    },
    {
      question: "My PAN validation is giving an error during the registration process. Why is that and how to resolve the issue?",
      answer: "PAN validation errors during registration can occur due to: 1) Mismatch between entity name and PAN records - ensure the name exactly matches PAN card, 2) PAN already registered with another account - contact support if this is an error, 3) Invalid PAN format - verify 10-character alphanumeric format, 4) PAN not linked to entity type selected - ensure correct entity type, 5) Technical connectivity issues with PAN verification service - try again later, 6) Special characters in name causing mismatch - use exact name as per PAN. To resolve: Double-check all entries, ensure name matches PAN exactly including punctuation, try after some time if server issues, or contact KUM helpdesk at support for manual verification assistance.",
      category: "Registration",
    },
    {
      question: "How to login into the new Single Window portal after registration?",
      answer: "To login to the new Single Window portal after registration: 1) Visit investkarnataka.co.in, 2) Click on 'Login' button on the homepage, 3) Enter your registered email address or User ID, 4) Enter your password, 5) Complete the captcha verification if prompted, 6) Click 'Sign In' to access your dashboard. If you face login issues: Use 'Forgot Password' to reset credentials, ensure caps lock is off, clear browser cache, or try a different browser. For persistent issues, contact the helpdesk. The portal supports all major browsers and is accessible 24/7.",
      category: "Registration",
    },
    {
      question: "How can I update/change my personal information?",
      answer: "To update or change personal information in the SWS portal: 1) Log in to your account, 2) Navigate to 'My Profile' or 'Account Settings' section, 3) Click on 'Edit Profile', 4) Update the required fields such as contact number, email, address, or authorized signatory details, 5) For changes to entity name or PAN, submit a request with supporting documents, 6) Save changes and verify through OTP if required. Note: Some critical information like PAN or entity type may require document submission and admin approval. Changes to authorized signatory require board resolution or authorization letter upload.",
      category: "Registration",
    },
    {
      question: "What are the pre-requisites for new user registration on the Single Window System?",
      answer: "Pre-requisites for new user registration on Karnataka SWS include: 1) Valid PAN card of the business entity, 2) Valid email address for account verification, 3) Active mobile number for OTP verification, 4) Business entity registration details (CIN for companies, LLPIN for LLPs, registration number for partnerships), 5) Authorized signatory details with valid identification, 6) Digital signature certificate (DSC) for document signing (recommended), 7) Basic project information if applying immediately, 8) Scanned copies of incorporation documents. Ensure all documents are clear and information matches official records for smooth registration.",
      category: "Registration",
    },
    {
      question: "How can I change my password after registration?",
      answer: "To change your password after registration: 1) Log in to your SWS account, 2) Go to 'My Profile' or 'Account Settings', 3) Click on 'Change Password' option, 4) Enter your current password, 5) Enter new password meeting complexity requirements (minimum 8 characters, uppercase, lowercase, number, special character), 6) Confirm new password, 7) Click 'Update Password', 8) You may need to verify through OTP sent to registered email/mobile. For forgotten passwords: Use 'Forgot Password' on login page, enter registered email, receive reset link, and create new password. Password changes take effect immediately.",
      category: "Registration",
    },
    {
      question: "Can I have multiple accounts created for the same business entity?",
      answer: "Generally, one PAN can be associated with only one primary account in the SWS. However, the system allows: 1) Multiple authorized users under a single entity account through user management features, 2) Role-based access where different users can have different permissions (view, edit, submit), 3) Sub-user creation for different departments or units, 4) Each authorized user gets their own login credentials while working under the same entity. This ensures accountability while allowing multiple team members to work on applications. Contact KUM support if you need to transfer account ownership or resolve duplicate registration issues.",
      category: "Registration",
    },
    {
      question: "I am a registered business user in the existing eBiz site of KUM (http://ebiz.karnataka.gov.in/ebiz). Will I have to register again?",
      answer: "If you were registered on the existing eBiz portal, you may need to complete a one-time migration process or re-register on the new SWS portal (investkarnataka.co.in). The new portal has enhanced features and a different architecture. During this transition: 1) Your historical data and approved projects from eBiz are preserved and accessible, 2) You may need to create fresh login credentials on the new portal, 3) Your entity details can be pre-populated using your existing PAN, 4) Pending applications from eBiz continue to be processed. Check the migration notice on the portal or contact KUM helpdesk for specific guidance based on your account status.",
      category: "Registration",
    },
    {
      question: "Will I still be able to access the existing eBiz site after launch of the new SWS portal?",
      answer: "The existing eBiz site (ebiz.karnataka.gov.in) will remain accessible during the transition period for: 1) Viewing historical project approvals and certificates, 2) Downloading previously issued documents, 3) Tracking status of applications submitted before migration, 4) Accessing archived data and correspondence. However, all new applications must be submitted through the new SWS portal (investkarnataka.co.in). The eBiz portal will eventually be phased out, and users are encouraged to transition to the new system. Data from eBiz will be migrated to ensure continuity of records.",
      category: "Registration",
    },
    {
      question: "I had submitted my CAF in the existing eBiz system and my project has been approved. Where & how can I start applying for relevant department level approvals/clearances/NOCs for my project?",
      answer: "For projects approved in the eBiz system, you can apply for departmental approvals through the new SWS portal: 1) Register/login on investkarnataka.co.in, 2) Your approved project details should be migrated - check 'My Projects' section, 3) If not visible, raise a data migration request with your eBiz project ID, 4) Once project is linked, go to 'Apply for Approvals' section, 5) Select required departmental services (Labour, Pollution Control, Fire, Electricity, etc.), 6) Fill service-specific forms and upload documents, 7) Pay applicable fees online, 8) Submit and track through dashboard. The CAF approval serves as the basis for departmental applications.",
      category: "Registration",
    },
    {
      question: "I had submitted my CAF in the existing eBiz system and my project has been approved? Where will I find my project details on the new SWS?",
      answer: "To find your eBiz approved project on the new SWS: 1) Log in to investkarnataka.co.in with your new credentials, 2) Navigate to 'My Projects' or 'Project Dashboard' section, 3) Migrated projects should appear with their original project ID and approval details, 4) If not visible, go to 'Data Migration Request' section, 5) Provide your eBiz User ID, Project ID, and CAF number, 6) Upload CAF approval letter as supporting document, 7) Submit migration request - processing takes 3-5 working days, 8) Once migrated, all project details, approvals, and documents will be accessible. Contact helpdesk if you face issues with migration.",
      category: "Registration",
    },
    {
      question: "I had submitted my CAF in the existing eBiz system and my project is still under review? Can I start using the new SWS only after it gets approved?",
      answer: "For CAF applications pending review in eBiz: 1) These applications continue to be processed in the eBiz system until approval, 2) You can register on the new SWS portal meanwhile, 3) Once CAF is approved in eBiz, it will be migrated to new SWS, 4) You don't need to wait for approval to register on new portal, 5) You can explore new portal features, information wizards, and incentive calculators, 6) Post-approval departmental applications will be made through new SWS, 7) Track your pending CAF status on eBiz until decision. The transition is designed to ensure no disruption to ongoing applications.",
      category: "Registration",
    },
    {
      question: "I do not see the provision to apply for Affidavit Based Clearances (ABC) in the new SWS. Why is that and what do I need to do to avail this service?",
      answer: "Affidavit Based Clearances (ABC) in the new SWS: 1) ABC services are being phased in gradually as departments complete integration, 2) Currently available ABCs are listed under 'Quick Approvals' or 'Self-Certification' section, 3) Some ABCs may be consolidated into the main approval workflow, 4) For ABCs not yet available online, interim process: Download affidavit format from portal, Execute on stamp paper with notarization, Upload to relevant service application, 5) Check 'Services' section periodically for new ABC additions, 6) Some clearances previously under ABC may now require full application. Contact KUM helpdesk for specific ABC service availability and alternative procedures.",
      category: "Registration",
    },
    
    // ===== FEATURES OF SWS (9 questions) =====
    {
      question: "How can I ascertain approvals required for my project?",
      answer: "To ascertain approvals required for your project in Karnataka SWS: 1) Use the 'Know Your Approvals' wizard on the portal, 2) Enter your project details - sector, investment amount, land area, employment, 3) Specify location (district, taluk) and project activities, 4) The system analyzes requirements and generates a list of applicable approvals, 5) Each approval shows the concerned department, timeline, and documents required, 6) You can also use the UMA ChatBot for interactive guidance, 7) The Incentive Calculator shows eligible incentives based on project parameters, 8) Consult the sector-specific approval guides available on the portal, 9) For complex projects, request a pre-application meeting with KUM officials.",
      category: "Features",
    },
    {
      question: "What are the main features of the Karnataka SWS?",
      answer: "Main features of Karnataka SWS include: 1) Combined Application Form (CAF) for project-level approval, 2) 50+ departmental services integrated on single platform, 3) Online payment gateway for all fees, 4) Real-time application tracking and status updates, 5) Document repository with one-time upload, 6) Know Your Approvals wizard for requirement identification, 7) Incentive Calculator for benefit estimation, 8) Land Bank portal integration for site selection, 9) UMA ChatBot for 24/7 assistance, 10) Digital certificate issuance, 11) Third-party verification of approvals, 12) Grievance redressal mechanism, 13) Integration with National Single Window (NSWS), 14) Role-based multi-user access, 15) SMS and email notifications.",
      category: "Features",
    },
    {
      question: "Can the Invest Karnataka website help me in identifying suitable land parcels for my project?",
      answer: "Yes, the Invest Karnataka website provides comprehensive land identification support: 1) Integrated Land Bank Portal showing available industrial plots, 2) Search by district, taluk, area size, and connectivity, 3) Information on KIADB industrial areas with infrastructure details, 4) SEZ and sector-specific park listings, 5) GIS-based mapping of available parcels, 6) Details on land rates, lease terms, and amenities, 7) Private industrial park listings, 8) Connectivity information (roads, rail, airports, ports), 9) Utility availability (power, water, gas), 10) Apply for KIADB land allotment through the portal, 11) Virtual site visit options for select locations. Filter by your sector and investment size for suitable options.",
      category: "Features",
    },
    {
      question: "What is the investor's dashboard and how does it help?",
      answer: "The Investor's Dashboard is a personalized control center providing: 1) Overview of all your projects and their current status, 2) Pending actions and documents required, 3) Application-wise tracking across departments, 4) Approval timeline with SLA indicators (on-track, delayed), 5) Document repository of all uploaded and received documents, 6) Payment history and pending dues, 7) Correspondence and communication log, 8) Notification center for updates and alerts, 9) Quick links to apply for new services, 10) Incentive claim status tracking, 11) Renewal reminders for licenses, 12) Analytics on approval timelines. The dashboard provides complete visibility and control over your investment journey.",
      category: "Features",
    },
    {
      question: "Can the Single Window System help in applying for renewals?",
      answer: "Yes, the Single Window System supports license and permit renewals: 1) Dashboard shows upcoming renewal dates with advance alerts, 2) One-click renewal for eligible clearances, 3) Pre-filled forms using existing data reducing re-entry, 4) Document carry-forward from original application, 5) Online payment of renewal fees, 6) Expedited processing for compliant units, 7) Consolidated renewal option for multiple clearances, 8) Renewal tracking through investor dashboard, 9) Auto-renewal eligibility for certain low-risk clearances, 10) Renewal history maintained for audit purposes. Set up renewal reminders to avoid lapses and ensure business continuity.",
      category: "Features",
    },
    {
      question: "How is the Udyog Mitra Assistant (UMA) ChatBot beneficial to investors?",
      answer: "The UMA ChatBot provides significant benefits to investors: 1) 24/7 availability for instant query resolution, 2) Guidance on registration and application procedures, 3) Information on required documents for each service, 4) Details about incentives and eligibility criteria, 5) Help navigating portal features, 6) FAQ responses on common investor queries, 7) Status updates on pending applications, 8) Escalation to human support for complex issues, 9) Multi-language support for wider accessibility, 10) Contextual suggestions based on your queries, 11) Links to relevant policy documents and circulars, 12) Appointment scheduling with KUM officials. UMA reduces waiting time and provides consistent, accurate information.",
      category: "Features",
    },
    {
      question: "What Information Wizards does the Karnataka Single Window System provide?",
      answer: "Karnataka SWS provides several Information Wizards: 1) Know Your Approvals Wizard - identifies all clearances needed based on project profile, 2) Incentive Calculator - estimates benefits under various policies based on investment, location, sector, 3) Land Finder - helps identify suitable land parcels matching requirements, 4) Document Checklist Generator - creates comprehensive list of documents for each approval, 5) Timeline Estimator - provides expected duration for complete approval cycle, 6) Eligibility Checker - verifies qualification for specific schemes and incentives, 7) Fee Calculator - estimates total fees across all applicable services. These wizards help investors plan and prepare before starting the formal application process.",
      category: "Features",
    },
    {
      question: "What is the purpose of the Incentive calculator on the SWS?",
      answer: "The Incentive Calculator on SWS serves to: 1) Estimate potential incentive benefits before investing, 2) Calculate investment subsidies based on project category and location, 3) Determine interest subsidy amounts on term loans, 4) Show stamp duty exemption savings, 5) Identify special incentives for priority sectors, 6) Compare benefits across different zones/districts, 7) Factor in additional incentives for women entrepreneurs, SC/ST, green projects, 8) Generate a detailed incentive eligibility report, 9) Help in investment decision-making and financial planning, 10) Provide policy references for each incentive component. Enter your project parameters to get a customized incentive estimation instantly.",
      category: "Features",
    },
    {
      question: "What kind of dashboards does the Single Window System provide?",
      answer: "The Single Window System provides multiple dashboards: 1) Investor Dashboard - personal overview of all projects, applications, documents, 2) Project Dashboard - detailed view of specific project approvals and status, 3) Application Tracker - real-time status of each service application, 4) Payment Dashboard - fee history, pending payments, receipts, 5) Document Manager - centralized repository of all documents, 6) Notification Center - alerts, reminders, and communications, 7) Incentive Tracker - claim status and disbursement details, 8) Analytics Dashboard - approval timeline analysis and comparisons, 9) Compliance Dashboard - license validity and renewal schedule. Department officials have separate dashboards for processing and monitoring applications.",
      category: "Features",
    },
    
    // ===== APPLICATION & APPROVAL (17 questions) =====
    {
      question: "What is the process of obtaining regulatory approvals/clearances through the Karnataka Single Window System?",
      answer: "The process for obtaining approvals through Karnataka SWS: 1) Register and login to investkarnataka.co.in, 2) Submit Combined Application Form (CAF) with project details, 3) CAF is reviewed and approved by the competent authority, 4) Post-CAF approval, apply for individual departmental clearances, 5) Select required services from the service catalog, 6) Fill service-specific application forms, 7) Upload required documents (one-time upload, reusable across services), 8) Pay applicable fees through online payment gateway, 9) Submit application - it routes to concerned department, 10) Track status on dashboard with SLA timelines, 11) Respond to queries or inspection schedules, 12) Receive digital approval certificates, 13) Download and print certificates as needed.",
      category: "Application & Approval",
    },
    {
      question: "Are there changes in the existing process followed by Department/Agencies after the introduction of the KSWS?",
      answer: "Yes, significant changes in departmental processes after KSWS introduction: 1) Applications received only through portal - no physical submissions, 2) Defined SLAs with automatic escalation for delays, 3) Online fee payment replacing manual challans, 4) Digital document verification reducing physical handling, 5) Workflow-based routing ensuring proper approvals, 6) Online inspections scheduling and reporting, 7) Digital signature on certificates, 8) Integrated database across departments reducing redundancy, 9) Real-time MIS and analytics for monitoring, 10) Deemed approval provisions for timeline breaches, 11) Reduced discretion through standardized checklists, 12) Audit trail for all actions ensuring accountability. Departments now focus on processing rather than paper management.",
      category: "Application & Approval",
    },
    {
      question: "Which Departments/Agencies are currently integrated with Karnataka's SWS?",
      answer: "Departments and agencies integrated with Karnataka SWS include: 1) Department of Industries and Commerce, 2) Karnataka State Pollution Control Board (KSPCB), 3) Department of Labour, 4) Department of Factories and Boilers, 5) Fire and Emergency Services, 6) BESCOM/HESCOM/GESCOM/CESCOM (Electricity), 7) Town and Country Planning, 8) Revenue Department, 9) Commercial Taxes, 10) KIADB (Land allotment), 11) Legal Metrology, 12) Drug Control, 13) Food Safety (FSSAI state), 14) Excise, 15) Forest and Environment, 16) Transport, 17) KPTCL (Power transmission). Additional departments are being integrated progressively. Check the portal for the current list of 50+ services available.",
      category: "Application & Approval",
    },
    {
      question: "What should I do if the desired state-level service is not listed on the Karnataka Single Window System?",
      answer: "If a required service is not listed on Karnataka SWS: 1) Check 'All Services' section - it may be under a different category, 2) Use the search function with keywords related to your requirement, 3) Contact UMA ChatBot for guidance on service availability, 4) Submit a 'Service Request' through the feedback section, 5) Some services may have physical process pending integration, 6) For non-integrated services, the portal provides department contact details, 7) Raise a query through the helpdesk for clarification, 8) Check if the service is available on National Single Window (NSWS), 9) KUM can facilitate coordination with concerned department for unlisted services. New services are being added regularly - check portal updates.",
      category: "Application & Approval",
    },
    {
      question: "What are timelines defined for clearances and what are the documents required for each type of service?",
      answer: "Timelines and documents for clearances vary by service: 1) Each service on SWS displays its defined SLA timeline (typically 7-60 days), 2) Document requirements are listed in the service application form, 3) Use 'Know Your Approvals' wizard to get complete checklist, 4) Common timelines: Factory License 15-30 days, Pollution Consent 30-60 days, Fire NOC 15-21 days, Labour registrations 7-15 days, 5) Documents typically include: Company registration, Land documents, Building plans, DPR, Self-declarations, 6) Sector-specific documents for specialized industries, 7) The system auto-validates document completeness before submission, 8) Download document formats/templates from the portal, 9) Check 'Service Details' for each service's specific requirements.",
      category: "Application & Approval",
    },
    {
      question: "How can I track progress of my application made through the Karnataka SWS?",
      answer: "Track your application progress on Karnataka SWS through: 1) Investor Dashboard - shows all applications with current status, 2) Application ID-based search for specific applications, 3) Status indicators: Submitted, Under Review, Query Raised, Approved, Rejected, 4) Timeline view showing progression through approval stages, 5) SLA tracker showing days remaining vs elapsed, 6) Email notifications at each status change, 7) SMS alerts for critical updates, 8) Document/query status within each application, 9) Officer assignment details visible for accountability, 10) Escalation status if SLA breached, 11) Payment confirmation and certificate availability, 12) Mobile app access for tracking on-the-go. Real-time status ensures complete transparency.",
      category: "Application & Approval",
    },
    {
      question: "What is the Combined Application Form (CAF)?",
      answer: "The Combined Application Form (CAF) is the primary application for project-level approval in Karnataka: 1) Single comprehensive form capturing all project details, 2) Covers investment amount, land details, employment, technology, 3) Includes environmental aspects and compliance declarations, 4) Basis for determining applicable incentives, 5) Triggers assignment of dedicated relationship manager, 6) Required for large and mega projects seeking incentives, 7) CAF approval is prerequisite for departmental clearances, 8) Reviewed by State Level Single Window Clearance Committee for large projects, 9) Enables bundled processing of related approvals, 10) Creates unified project record across departments, 11) Valid for defined period within which clearances must be obtained, 12) Can be amended for scope changes with approval.",
      category: "Application & Approval",
    },
    {
      question: "Is there a processing fee for the Combined Application form (CAF)?",
      answer: "Yes, there is a processing fee for CAF based on project investment: 1) Fee structure is tiered based on proposed investment amount, 2) Micro and small enterprises have concessional rates, 3) Fee covers administrative processing and facilitation services, 4) Payment is made online through the SWS payment gateway, 5) Fee is non-refundable once application is submitted, 6) Receipt is generated immediately after payment, 7) Current fee structure is available on the portal under 'Fee Details', 8) Additional fees apply for individual departmental services separately, 9) Some categories may have fee exemptions - check eligibility, 10) GST applicable on processing fees as per regulations. Check the latest fee circular on the portal.",
      category: "Application & Approval",
    },
    {
      question: "Can I make changes to the data submitted for In-principle approval?",
      answer: "Changes to data submitted for In-principle approval: 1) Minor corrections possible before approval through 'Edit' option, 2) After query raised by officer, you can modify and resubmit, 3) Post-approval amendments require formal amendment application, 4) Amendment types: Change in investment amount, land area, product mix, capacity, 5) Some amendments may require fresh approval process, 6) Timeline extensions can be requested with justification, 7) Changes in promoter/ownership need documentary evidence, 8) Amendment fee may apply for significant changes, 9) Amendment history is maintained in project record, 10) Incentive eligibility reassessed based on amendments. Submit amendment request through the portal with supporting documents.",
      category: "Application & Approval",
    },
    {
      question: "How do I get information on applicable approvals/clearances I need for setting up/operating my business?",
      answer: "Get information on applicable approvals through: 1) 'Know Your Approvals' wizard on the SWS portal, 2) Enter sector, activities, investment, location, employment details, 3) System generates comprehensive list of required clearances, 4) Each clearance shows department, timeline, fees, documents, 5) Pre-establishment approvals (land, environment, building) listed separately, 6) Operational licenses and registrations identified, 7) Sector-specific guides available for download, 8) UMA ChatBot provides interactive guidance, 9) Consult Investment Facilitation section for complex queries, 10) Attend investor facilitation webinars for sectoral guidance, 11) Request pre-application meeting with KUM for large projects, 12) Industry association advisories for sector-specific requirements.",
      category: "Application & Approval",
    },
    {
      question: "Do I need to visit the departments for the approval certificates?",
      answer: "Physical visits to departments are largely eliminated in Karnataka SWS: 1) Applications submitted entirely online, 2) Documents uploaded digitally - no physical submission, 3) Queries raised and responded to through portal, 4) Approvals issued as digitally signed certificates, 5) Download certificates directly from dashboard, 6) QR code on certificates for authenticity verification, 7) Physical visits only required for: Mandatory site inspections, Complex cases requiring personal hearing, 8) Even inspections are scheduled through portal, 9) Video conferencing option for clarification meetings, 10) Certificate delivery optional through registered post, 11) Original certificates rarely required - digital versions legally valid, 12) Physical visits voluntary for relationship building with officials.",
      category: "Application & Approval",
    },
    {
      question: "Does the Single Window System provide a feature for third party verification of approvals?",
      answer: "Yes, Karnataka SWS provides third-party verification: 1) Each approval certificate has unique verification code/QR code, 2) Public verification portal accessible without login, 3) Enter certificate number to verify authenticity, 4) Displays key approval details for confirmation, 5) Banks, investors, and partners can verify approvals independently, 6) Helps prevent fraudulent certificate claims, 7) API integration available for institutional verification, 8) Verification log maintained for audit purposes, 9) Tampering detection through digital signature validation, 10) Covers all certificates issued through SWS, 11) Real-time status including any revocations, 12) Essential for due diligence during investments and financing.",
      category: "Application & Approval",
    },
    {
      question: "Does Karnataka's Single Window System provide Integration with the National Single Window System (NSWS)?",
      answer: "Yes, Karnataka SWS integrates with National Single Window System (NSWS): 1) Central government approvals accessible through state portal, 2) Single login for both state and central services, 3) Unified tracking of applications across governments, 4) Data sharing to avoid duplicate submissions, 5) Central approvals covered: Industrial License, IEM, Environmental Clearance (MoEF), Explosives license, FSSAI central registration, Drug licenses (CDSCO), 6) Investor can choose to apply via state or national portal, 7) Backend coordination between portals, 8) Harmonized document requirements where possible, 9) Joint facilitation for cross-jurisdictional issues, 10) Supports Ease of Doing Business initiatives nationally.",
      category: "Application & Approval",
    },
    {
      question: "What are the different payment options available to the investor for making payments for the various services being applied?",
      answer: "Payment options available on Karnataka SWS: 1) Net Banking - all major nationalized and private banks, 2) Debit Cards - Visa, MasterCard, RuPay, 3) Credit Cards - Visa, MasterCard, American Express, 4) UPI - Google Pay, PhonePe, BHIM, bank UPI apps, 5) NEFT/RTGS for large payments, 6) Corporate internet banking for business accounts, 7) Digital wallets where applicable, 8) Payment is processed through secure government payment gateway, 9) Instant receipt generation after successful payment, 10) Failed transaction auto-reversal within 3-5 days, 11) Payment history accessible on dashboard, 12) GST-compliant invoices for fee payments. All transactions are encrypted and PCI-DSS compliant.",
      category: "Application & Approval",
    },
    {
      question: "What happens if an investor makes a duplicate payment?",
      answer: "For duplicate payments on Karnataka SWS: 1) System attempts to prevent duplicates through transaction validation, 2) If duplicate occurs, raise a refund request through 'Payment Issues' section, 3) Provide transaction reference numbers for both payments, 4) Upload bank statement showing both debits, 5) Finance team verifies and initiates refund, 6) Refund processed to original payment source, 7) Timeline: 7-15 working days for refund processing, 8) Status trackable through dashboard, 9) Email confirmation sent on refund initiation and completion, 10) For urgent cases, contact helpdesk with details, 11) Duplicate payment doesn't delay application processing, 12) Only one payment is mapped to the application - excess auto-flagged.",
      category: "Application & Approval",
    },
    {
      question: "Is having a Digital Signature mandatory while submitting the Combined Application Form?",
      answer: "Digital Signature requirements for CAF on Karnataka SWS: 1) DSC is mandatory for companies and LLPs for CAF submission, 2) Class 3 DSC of authorized signatory required, 3) For proprietorships and partnerships, Aadhaar-based e-sign is acceptable, 4) DSC ensures legal validity and non-repudiation, 5) One-time DSC registration on the portal, 6) Multiple documents can be signed using registered DSC, 7) DSC should be valid and not expired during submission, 8) USB token-based DSC preferred for security, 9) Some documents within application may accept e-sign alternative, 10) DSC procurement from licensed Certifying Authorities, 11) KUM helpdesk can guide on DSC requirements, 12) Upcoming: Remote DSC and cloud-based signing options.",
      category: "Application & Approval",
    },
    {
      question: "I do not see the provision to apply for Affidavit Based Clearances (ABC) in the new SWS. Why is that and what do I need to do to avail this service?",
      answer: "Regarding Affidavit Based Clearances (ABC) in the new SWS: 1) ABC scheme is being restructured in the new system, 2) Many previously ABC-eligible clearances now have simplified online process, 3) Self-certification options available for low-risk activities, 4) Some ABCs integrated into main approval workflow, 5) For ABCs not yet online: Download affidavit format from resources section, Get affidavit executed on appropriate stamp paper, Notarize the affidavit, Upload in the relevant application, 6) Check 'Quick Approvals' section for self-certification options, 7) New ABC provisions being added based on risk categorization, 8) Contact helpdesk for specific ABC service guidance, 9) Some sectors have deemed approval reducing ABC need.",
      category: "Application & Approval",
    },
    
    // ===== INCENTIVES (5 questions) =====
    {
      question: "How can I access information about applicable incentives on the Single Window System?",
      answer: "Access incentive information on Karnataka SWS through: 1) 'Incentives' section in main menu with policy documents, 2) Incentive Calculator - enter project details for personalized estimation, 3) Policy documents: Karnataka Industrial Policy 2020-25, sector policies, 4) Zone-wise incentive comparison charts, 5) Eligibility criteria clearly documented for each incentive, 6) Case studies of projects that availed incentives, 7) FAQ section on incentive-related queries, 8) UMA ChatBot for quick incentive queries, 9) Downloadable incentive guides and presentations, 10) Webinars and workshops calendar for incentive orientation, 11) Contact details of incentive processing officers, 12) Status tracker for submitted incentive claims.",
      category: "Incentives",
    },
    {
      question: "Will I be allowed to apply for my Incentive claims on the Single Window System?",
      answer: "Yes, you can apply for incentive claims through Karnataka SWS: 1) Navigate to 'Incentive Claims' section after project approval, 2) Eligible incentives auto-displayed based on CAF approval, 3) Select incentive type: Investment subsidy, interest subsidy, stamp duty reimbursement, 4) Fill claim form with actual investment and employment details, 5) Upload supporting documents: CA certificates, purchase invoices, employment records, 6) Submit claim for verification, 7) Track claim status through dashboard, 8) Claim verification by inspection committee if required, 9) Disbursement approval by competent authority, 10) Direct bank transfer of sanctioned incentive amount, 11) Multiple claims can be submitted for eligible components, 12) Timeline: 60-90 days for claim processing typically.",
      category: "Incentives",
    },
    {
      question: "How many zones are there in Karnataka for claiming incentives?",
      answer: "Karnataka is divided into multiple zones for incentive purposes: 1) Zone 1: Bengaluru Urban, Bengaluru Rural (lowest incentives), 2) Zone 2: Mysuru, Mangaluru, Hubballi-Dharwad and surrounding developed areas, 3) Zone 3: Semi-developed districts with moderate incentives, 4) Zone 4: Aspirational/backward districts with highest incentives, 5) Hyderabad-Karnataka Region: Special incentives under Article 371(J), 6) Some policies have 3-zone or 4-zone classification, 7) Incentive rates vary significantly between zones, 8) Higher subsidies and longer tax holidays in less-developed zones, 9) Zone classification reviewed periodically, 10) Check specific policy document for applicable zone mapping, 11) Some sectors have zone-agnostic incentives, 12) Incentive Calculator factors in zone automatically.",
      category: "Incentives",
    },
    {
      question: "What are the industries/activities in Karnataka not eligible for incentives/concessions?",
      answer: "Industries and activities NOT eligible for incentives in Karnataka typically include: 1) Trading and retail activities (non-manufacturing), 2) Real estate development (except industrial parks), 3) Activities in the negative list of Industrial Policy, 4) Units merely relocating from one district to another within state, 5) Tobacco and tobacco products, 6) Liquor and alcoholic beverages manufacturing, 7) Gambling and betting activities, 8) Industries in restricted/prohibited lists, 9) Units violating environmental norms, 10) Projects not meeting minimum investment thresholds, 11) Second-hand machinery beyond permissible limits, 12) Units not completing investment within stipulated time, 13) Projects receiving similar incentives from Central schemes (for overlapping components). Check policy document for complete negative list.",
      category: "Incentives",
    },
    {
      question: "Will I be able to apply for incentives for multiple units through a single user id?",
      answer: "Yes, you can manage multiple units under a single user ID: 1) Same business entity can have multiple projects/units registered, 2) Each unit requires separate CAF and project approval, 3) Dashboard shows all units with individual status, 4) Incentive claims submitted separately for each eligible unit, 5) Each unit tracked independently with its own approval timeline, 6) User access can be shared with different team members per unit, 7) Consolidated view of all units available on dashboard, 8) Each unit must independently meet eligibility criteria, 9) Zone-based incentives calculated per unit location, 10) Combined document repository with unit-wise tagging, 11) Separate incentive calculations and disbursements per unit, 12) Easier management compared to multiple login credentials.",
      category: "Incentives",
    },
  ];
}
