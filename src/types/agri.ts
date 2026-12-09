export type AgroClimaticZone =
  | 'Zone I: North-West Alluvial Plains'
  | 'Zone II: North-East Alluvial Plains'
  | 'Zone III-A: South-East Alluvial Plains'
  | 'Zone III-B: South-West Alluvial Plains';

export type AgriculturalSeason = 'Kharif' | 'Rabi' | 'Zaid' | 'Whole Year';

export interface BiharDistrictInfo {
  name: string;
  division: string;
  zone: AgroClimaticZone;
  lat: number;
  lon: number;
  soilTypes: string[];
  normalAnnualRainfallMm: number;
  normalMonsoonRainfallMm: number;
  majorIrrigationSource: string;
  majorCrops: string[];
}

export interface CropProductionRecord {
  id: string;
  district: string;
  agroZone: string;
  crop: string;
  season: AgriculturalSeason;
  year: string;
  areaHectares: number;
  productionTonnes: number;
  yieldKgPerHa: number;
  irrigatedSharePct: number;
  source: string;
  publishedDate: string;
}

export interface DatasetCatalogueItem {
  id: string;
  name: string;
  source: string;
  downloadDate: string;
  geographicCoverage: string;
  agriculturalYear: string;
  recordCount: number;
  lastUpdated: string;
  license: string;
  isPrimary: boolean;
}

export interface DatasetValidationReport {
  fileName: string;
  fileType: 'CSV' | 'XLSX' | 'JSON';
  totalRows: number;
  validRows: number;
  missingValueCounts: Record<string, number>;
  duplicateCount: number;
  invalidDistricts: string[];
  invalidNumericRows: number;
  invalidYearRows: number;
  detectedColumns: string[];
  columnTypes: Record<string, string>;
  warnings: string[];
  passed: boolean;
}

export interface MandiPriceRecord {
  id: string;
  district: string;
  market: string;
  commodity: string;
  category: string;
  date: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  unit: string;
  source: string;
  isDemo: boolean;
}

export interface WeatherDayForecast {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  precipitationMm: number;
  precipitationProbPct: number;
  weatherCode: number;
  weatherLabel: string;
}

export interface WeatherDistrictResponse {
  district: string;
  agroZone: string;
  lat: number;
  lon: number;
  isLive: boolean;
  source: string;
  fetchedAt: string;
  current: {
    temperatureC: number;
    relativeHumidityPct: number;
    windSpeedKmh: number;
    precipitationMm: number;
    weatherCode: number;
    weatherLabel: string;
  };
  dailyForecast: WeatherDayForecast[];
  historicalReference: {
    normalAnnualRainfallMm: number;
    normalMonsoonRainfallMm: number;
    source: string;
    note: string;
  };
}

export interface DiseaseAnalysisResult {
  diseaseName: string;
  cropDetected: string;
  severity: 'Low' | 'Moderate' | 'High' | 'Uncertain';
  confidenceNote: string;
  visibleSymptoms: string[];
  possibleCauses: string[];
  alternativeExplanations: string[];
  preventionSteps: string[];
  safeNextSteps: string[];
  expertVerificationWarning: string;
  datasetDisclosure: string;
}

export interface PestAnalysisResult {
  pestName: string;
  cropContext: string;
  confidenceNote: string;
  visibleIndicators: string[];
  possibleSymptoms: string[];
  ipmPrevention: string[];
  safeActions: string[];
  uncertaintyWarning: string;
}

export interface SavedReport {
  id: string;
  title: string;
  module:
    | 'Crop Planner'
    | 'FasalDoctor AI'
    | 'PestGuard'
    | 'MausamAlert'
    | 'MandiMitra'
    | 'Profit Calculator'
    | 'District Analytics';
  district: string;
  crop: string;
  createdAt: string;
  datasetSource: string;
  agriculturalYear: string;
  inputs: Record<string, string | number>;
  findings: string[];
  recommendations: string[];
  limitations: string[];
  aiSummary?: string;
}

export interface HarvestStorageItem {
  id: string;
  crop: string;
  district: string;
  quantityQuintals: number;
  harvestDate: string;
  storageFacility: string;
  moisturePct: number;
  status: 'Stored' | 'Ready to Sell' | 'Sold';
  reminderDate: string;
  notes: string;
}

export interface BiharScheme {
  id: string;
  name: string;
  department: string;
  category: 'Crop Relief' | 'Irrigation & Input' | 'Income Support' | 'Credit & Insurance' | 'Horticulture';
  summary: string;
  eligibility: string[];
  documents: string[];
  officialUrl: string;
  applySteps: string[];
  sourceNote: string;
}

export type AppRoute =
  | '/'
  | '/crop-planner'
  | '/disease-detection'
  | '/smart-irrigation'
  | '/pest-management'
  | '/weather-advisory'
  | '/mandi-prices'
  | '/profit-calculator'
  | '/harvest-management'
  | '/farming-assistant'
  | '/bihar-government-schemes'
  | '/datasets'
  | '/reports'
  | '/about'
  | '/contact';
