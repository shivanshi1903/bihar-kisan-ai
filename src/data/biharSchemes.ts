import type { BiharScheme } from '../types/agri';

export const BIHAR_GOVERNMENT_SCHEMES: BiharScheme[] = [
  {
    id: 'brfsy',
    name: 'Bihar Rajya Fasal Sahayata Yojana (BRFSY)',
    department: 'Department of Co-operative, Government of Bihar',
    category: 'Crop Relief',
    summary:
      'State crop assistance scheme providing financial relief to eligible raiyat and non-raiyat farmers in Bihar when notified crop yields fall below threshold levels due to adverse weather or natural calamities.',
    eligibility: [
      'Resident farmer cultivating notified Kharif or Rabi crops in Bihar',
      'Registered on the Bihar DBT Agriculture Portal with valid 13-digit Farmer Registration ID',
      'Both land-owning (raiyat) and tenant/sharecropper (gair-raiyat) farmers can apply with required declaration',
    ],
    documents: [
      'Bihar DBT Farmer Registration ID',
      'Aadhaar Card linked with mobile number and bank account',
      'Land Possession Certificate (LPC) or updated revenue receipt (for raiyat) / Self-declaration form (for non-raiyat)',
      'Bank Passbook front page (DBT-enabled account)',
    ],
    officialUrl: 'https://cooperative.bih.nic.in/',
    applySteps: [
      'Complete farmer registration at dbtagriculture.bihar.gov.in if not already registered.',
      'Apply online via the Bihar Co-operative Department portal during the Kharif or Rabi application window.',
      'Upload sowing declaration and required land/tenant verification documents.',
    ],
    sourceNote: 'Verify active crop notifications, deadlines, and assistance slabs directly on cooperative.bih.nic.in before applying.',
  },
  {
    id: 'diesel-anudan',
    name: 'Bihar Diesel Anudan Yojana',
    department: 'Department of Agriculture, Government of Bihar',
    category: 'Irrigation & Input',
    summary:
      'Direct Benefit Transfer (DBT) diesel subsidy supporting farmers who rely on diesel pump sets for irrigating Kharif and Rabi crops during rainfall deficit periods.',
    eligibility: [
      'Farmers registered on the Bihar DBT Agriculture portal',
      'Irrigating paddy, maize, wheat, pulses, oilseeds, or vegetables using diesel pump sets',
      'Valid computerized diesel purchase receipt from an authorized petrol pump in Bihar',
    ],
    documents: [
      'Bihar DBT Farmer Registration Number',
      'Computerized diesel receipt bearing registration number / farmer name and date',
      'Land revenue receipt or self-certified cultivation declaration',
      'Aadhaar-seeded bank account',
    ],
    officialUrl: 'https://dbtagriculture.bihar.gov.in/',
    applySteps: [
      'Purchase diesel from an authorized fuel station and retain the computerized receipt.',
      'Submit online application on dbtagriculture.bihar.gov.in under Diesel Anudan when the seasonal window opens.',
      'Track verification by Block Agriculture Coordinator via DBT application status.',
    ],
    sourceNote: 'Per-litre subsidy cap and maximum irrigations per acre are announced seasonally by Agriculture Dept., Bihar.',
  },
  {
    id: 'krishi-input-anudan',
    name: 'Bihar Krishi Input Anudan Yojana',
    department: 'Department of Agriculture, Government of Bihar',
    category: 'Crop Relief',
    summary:
      'Input compensation grant for farmers in Bihar panchayats officially notified as affected by floods, excess rainfall, drought, or unseasonal hailstorms.',
    eligibility: [
      'Farmers cultivating land in government-notified affected blocks or panchayats of Bihar',
      'Minimum crop loss threshold as declared in the official state calamity notification',
    ],
    documents: [
      'DBT Farmer Registration ID',
      'Land ownership or actual cultivator verification record',
      'Aadhaar-linked bank account details',
    ],
    officialUrl: 'https://dbtagriculture.bihar.gov.in/',
    applySteps: [
      'Check if your block/panchayat is listed in the latest Bihar Agriculture Department notification.',
      'Log into dbtagriculture.bihar.gov.in with your 13-digit Registration ID and submit affected plot details.',
    ],
    sourceNote: 'Eligibility applies strictly to officially notified disaster-affected panchayats; check official portal notices.',
  },
  {
    id: 'pm-kisan',
    name: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    department: 'Ministry of Agriculture & Farmers Welfare, Government of India',
    category: 'Income Support',
    summary:
      'Central income support scheme providing direct bank transfers to eligible landholding farmer families to support agricultural input expenses.',
    eligibility: [
      'Landholding farmer families with cultivable land recorded in state land records',
      'Mandatory e-KYC and Aadhaar-bank seeding completed',
      'Subject to official exclusion criteria (institutional landholders, income tax payers, etc.)',
    ],
    documents: [
      'Aadhaar Card (with mobile OTP or biometric e-KYC)',
      'Updated land records (Jamabandi / LPC in Bihar)',
      'Bank account seeded with NPCI Aadhaar mapper',
    ],
    officialUrl: 'https://pmkisan.gov.in/',
    applySteps: [
      'Register through dbtagriculture.bihar.gov.in or pmkisan.gov.in Farmer Corner.',
      'Complete mandatory PM-KISAN e-KYC and verify land seeding status with your Block Agriculture Office.',
    ],
    sourceNote: 'Verify instalment status and e-KYC compliance solely on pmkisan.gov.in.',
  },
  {
    id: 'kcc-bihar',
    name: 'Kisan Credit Card (KCC) Crop Loan Facility',
    department: 'Department of Financial Services & NABARD / Bihar SLBC',
    category: 'Credit & Insurance',
    summary:
      'Institutional short-term working capital credit facility for seasonal crop cultivation, post-harvest expenses, and allied activities at regulated interest rates.',
    eligibility: [
      'Individual farmers, joint borrowers, tenant farmers, oral lessees, and sharecroppers',
      'SHGs or Joint Liability Groups (JLGs) of farmers engaged in agriculture or fisheries',
    ],
    documents: [
      'Completed KCC Application Form',
      'Identity & Address proof (Aadhaar / Voter ID / PAN)',
      'Land records / LPC or tenancy certificate',
      'Passport-size photographs',
    ],
    officialUrl: 'https://www.nabard.org/',
    applySteps: [
      'Apply at your nearest Rural Bank (Dakshin Bihar / Uttar Bihar Gramin Bank), Cooperative Bank, or Commercial Bank branch.',
      'PM-KISAN beneficiaries can also submit simplified KCC forms through bank camps or CSC centres.',
    ],
    sourceNote: 'Credit limit and interest subvention terms follow current RBI / NABARD and bank sanction rules.',
  },
  {
    id: 'bihar-horticulture-makhana',
    name: 'Bihar Horticulture & Makhana Development Schemes',
    department: 'Directorate of Horticulture, Department of Agriculture, Bihar',
    category: 'Horticulture',
    summary:
      'State horticulture assistance supporting high-value crops in Bihar including Makhana (fox nut), Litchi, Mango, Banana, vegetables, and micro-irrigation (drip/sprinkler).',
    eligibility: [
      'Farmers registered on the Bihar DBT Agriculture portal',
      'Cultivating horticulture crops in eligible Bihar districts (e.g., Makhana in Mithila/Kosi belt, Litchi in Tirhut belt)',
    ],
    documents: [
      'DBT Farmer Registration ID',
      'Land Possession Certificate (LPC) or lease agreement for pond/orchard area',
      'Aadhaar Card and bank account details',
    ],
    officialUrl: 'https://horticulture.bihar.gov.in/',
    applySteps: [
      'Visit horticulture.bihar.gov.in and select the active district target component.',
      'Submit plot details and bank passbook for District Horticulture Officer verification.',
    ],
    sourceNote: 'District-wise physical targets and assistance rates vary each financial year; verify on horticulture.bihar.gov.in.',
  },
];
