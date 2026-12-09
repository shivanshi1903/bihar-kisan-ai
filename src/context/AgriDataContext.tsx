import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_BIHAR_DATASET,
  INITIAL_DATASET_CATALOGUE,
} from '../data/biharProductionDataset';
import { getDistrictInfo } from '../data/biharDistricts';
import type {
  AppRoute,
  BiharDistrictInfo,
  CropProductionRecord,
  DatasetCatalogueItem,
  HarvestStorageItem,
  MandiPriceRecord,
  SavedReport,
  WeatherDistrictResponse,
} from '../types/agri';

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

interface RouteMeta {
  title: string;
  description: string;
  indexable: boolean;
}

const ROUTE_SEO_META: Record<AppRoute, RouteMeta> = {
  '/': {
    title: 'Bihar KisanSathi AI – Smart Farming & 38-District Analytics',
    description:
      'Smart farming in Bihar with verified 38-district crop statistics, AI crop recommendation, FasalDoctor disease detection, live weather, and mandi prices.',
    indexable: true,
  },
  '/crop-planner': {
    title: 'AI Crop Recommendation & Planner – Bihar KisanSathi AI',
    description:
      'Data-driven crop planner for all 38 Bihar districts combining historical DES crop yields, soil types, and seasonal irrigation profiles.',
    indexable: true,
  },
  '/disease-detection': {
    title: 'FasalDoctor AI – Crop Disease Detection | Bihar KisanSathi AI',
    description:
      'Upload crop leaf images for vision-based symptom inspection, probable causes, prevention steps, and uncertainty guidance.',
    indexable: true,
  },
  '/smart-irrigation': {
    title: 'JalRakshak Smart Irrigation Advisory – Bihar KisanSathi AI',
    description:
      'Optimize irrigation schedules using crop growth stage, soil moisture, recent rainfall, and water availability.',
    indexable: true,
  },
  '/pest-management': {
    title: 'PestGuard Integrated Pest Management – Bihar KisanSathi AI',
    description:
      'Upload pest or crop damage images for IPM-first pest identification, symptoms, and safe field actions.',
    indexable: true,
  },
  '/weather-advisory': {
    title: 'MausamAlert Weather & Rainfall Trends – Bihar KisanSathi AI',
    description:
      'Live 7-day meteorological forecast paired with historical IMD normal rainfall baselines across all 38 Bihar districts.',
    indexable: true,
  },
  '/mandi-prices': {
    title: 'MandiMitra Agricultural Market Prices – Bihar KisanSathi AI',
    description:
      'Track Bihar mandi prices, modal spreads, and commodity trends with transparent source and date attribution.',
    indexable: true,
  },
  '/profit-calculator': {
    title: 'Farm Profit & Break-Even Calculator – Bihar KisanSathi AI',
    description:
      'Calculate cultivation costs, revenue estimates, cost per quintal, and break-even selling prices using Bihar district benchmarks.',
    indexable: true,
  },
  '/harvest-management': {
    title: 'Harvest Timeline & Storage Inventory – Bihar KisanSathi AI',
    description:
      'Manage post-harvest grain storage, moisture checks, dispatch reminders, and crop inventory volumes.',
    indexable: true,
  },
  '/farming-assistant': {
    title: 'AI Farming Assistant for Bihar – Bihar KisanSathi AI',
    description:
      'Interactive English-language AI farming assistant grounded in Bihar district agronomy with voice input and clear uncertainty notes.',
    indexable: true,
  },
  '/bihar-government-schemes': {
    title: 'Bihar Farmer Government Schemes – Bihar KisanSathi AI',
    description:
      'Official checklist and eligibility overview for Bihar Rajya Fasal Sahayata Yojana, Diesel Anudan, PM-KISAN, KCC, and Horticulture schemes.',
    indexable: true,
  },
  '/datasets': {
    title: 'Dataset Management & Analytics – Bihar KisanSathi AI',
    description: 'Import CSV, XLSX, and JSON agricultural datasets with automated validation and analytics.',
    indexable: false,
  },
  '/reports': {
    title: 'Saved Analytical Reports – Bihar KisanSathi AI',
    description: 'Reopen, inspect, and export saved agricultural analysis reports in PDF and CSV.',
    indexable: false,
  },
  '/about': {
    title: 'About Bihar KisanSathi AI – Data Sources & Methodology',
    description:
      'Learn how Bihar KisanSathi AI integrates official Bihar DES datasets, Open-Meteo weather, AGMARKNET prices, and transparent AI tooling.',
    indexable: true,
  },
  '/contact': {
    title: 'Contact & Data Feedback – Bihar KisanSathi AI',
    description: 'Contact the Bihar KisanSathi AI team or submit verified district dataset feedback.',
    indexable: true,
  },
};

const VALID_ROUTES = new Set<string>(Object.keys(ROUTE_SEO_META));

function resolveRouteFromPath(pathname: string): AppRoute {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (VALID_ROUTES.has(normalized)) {
    return normalized as AppRoute;
  }
  return '/';
}

const DEFAULT_HARVEST_ITEMS: HarvestStorageItem[] = [
  {
    id: 'harv-1',
    crop: 'Wheat',
    district: 'Patna',
    quantityQuintals: 42,
    harvestDate: '2025-04-04',
    storageFacility: 'Home Pusa Bin / Dry Godown',
    moisturePct: 11.4,
    status: 'Stored',
    reminderDate: '2025-05-10',
    notes: 'Sun-dried for 3 days prior to bagging; inspect for weevil every 14 days.',
  },
  {
    id: 'harv-2',
    crop: 'Lentil',
    district: 'Patna',
    quantityQuintals: 14,
    harvestDate: '2025-03-22',
    storageFacility: 'Hermetic Grain Bags',
    moisturePct: 10.2,
    status: 'Ready to Sell',
    reminderDate: '2025-04-28',
    notes: 'Compare Musallahpur and Ara mandi modal rates before dispatch.',
  },
];

interface AgriDataContextValue {
  currentRoute: AppRoute;
  navigate: (route: AppRoute) => void;
  selectedDistrict: string;
  setSelectedDistrict: (district: string) => void;
  districtInfo: BiharDistrictInfo;
  dataset: CropProductionRecord[];
  replaceDataset: (records: CropProductionRecord[], meta: DatasetCatalogueItem) => void;
  appendDataset: (records: CropProductionRecord[], meta: DatasetCatalogueItem) => void;
  resetDatasetToDefault: () => void;
  catalogue: DatasetCatalogueItem[];
  weather: WeatherDistrictResponse | null;
  weatherLoading: boolean;
  weatherError: string | null;
  refreshWeather: () => void;
  mandiRecords: MandiPriceRecord[];
  mandiIsDemo: boolean;
  mandiSource: string;
  mandiLoading: boolean;
  savedReports: SavedReport[];
  saveReport: (report: Omit<SavedReport, 'id' | 'createdAt'>) => SavedReport;
  deleteReport: (id: string) => void;
  harvestItems: HarvestStorageItem[];
  addHarvestItem: (item: Omit<HarvestStorageItem, 'id'>) => void;
  updateHarvestStatus: (id: string, status: HarvestStorageItem['status']) => void;
  deleteHarvestItem: (id: string) => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AgriDataContext = createContext<AgriDataContextValue | null>(null);

export const AgriDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    resolveRouteFromPath(window.location.pathname)
  );
  const [selectedDistrict, setSelectedDistrictState] = useState<string>(() => {
    return localStorage.getItem('bks_district') || 'Patna';
  });

  const [dataset, setDataset] = useState<CropProductionRecord[]>(INITIAL_BIHAR_DATASET);
  const [catalogue, setCatalogue] = useState<DatasetCatalogueItem[]>(INITIAL_DATASET_CATALOGUE);

  const [weather, setWeather] = useState<WeatherDistrictResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const [mandiRecords, setMandiRecords] = useState<MandiPriceRecord[]>([]);
  const [mandiIsDemo, setMandiIsDemo] = useState<boolean>(true);
  const [mandiSource, setMandiSource] = useState<string>('Loading market source...');
  const [mandiLoading, setMandiLoading] = useState<boolean>(false);

  const [savedReports, setSavedReports] = useState<SavedReport[]>(() => {
    try {
      const raw = localStorage.getItem('bks_saved_reports');
      return raw ? (JSON.parse(raw) as SavedReport[]) : [];
    } catch {
      return [];
    }
  });

  const [harvestItems, setHarvestItems] = useState<HarvestStorageItem[]>(() => {
    try {
      const raw = localStorage.getItem('bks_harvest_items');
      return raw ? (JSON.parse(raw) as HarvestStorageItem[]) : DEFAULT_HARVEST_ITEMS;
    } catch {
      return DEFAULT_HARVEST_ITEMS;
    }
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const applySeoTags = useCallback((route: AppRoute) => {
    const meta = ROUTE_SEO_META[route];
    document.title = meta.title;

    const updateMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    updateMeta('meta[name="description"]', 'name', 'description', meta.description);
    updateMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    updateMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
    updateMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    updateMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
    updateMeta(
      'meta[name="robots"]',
      'name',
      'robots',
      meta.indexable ? 'index, follow' : 'noindex, nofollow'
    );

    const canonicalUrl = `${window.location.origin}${route}`;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, []);

  useEffect(() => {
    applySeoTags(currentRoute);
  }, [currentRoute, applySeoTags]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentRoute(resolveRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((route: AppRoute) => {
    if (window.location.pathname !== route) {
      window.history.pushState({}, '', route);
    }
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setSelectedDistrict = useCallback((district: string) => {
    setSelectedDistrictState(district);
    localStorage.setItem('bks_district', district);
  }, []);

  const districtInfo = useMemo(() => getDistrictInfo(selectedDistrict), [selectedDistrict]);

  const fetchWeather = useCallback(async (districtName: string) => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const res = await fetch(`/api/weather?district=${encodeURIComponent(districtName)}`);
      const data = await res.json();
      if (!res.ok) {
        setWeather(null);
        setWeatherError(data.error || 'Weather feed unavailable');
      } else {
        setWeather(data as WeatherDistrictResponse);
      }
    } catch {
      setWeather(null);
      setWeatherError('Network error while connecting to weather service.');
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather(selectedDistrict);
  }, [selectedDistrict, fetchWeather]);

  useEffect(() => {
    let active = true;
    const loadMandi = async () => {
      setMandiLoading(true);
      try {
        const res = await fetch('/api/mandi');
        const data = await res.json();
        if (active && res.ok) {
          setMandiRecords(data.records || []);
          setMandiIsDemo(Boolean(data.isDemo));
          setMandiSource(data.source || 'AGMARKNET');
        }
      } catch {
        if (active) {
          setMandiRecords([]);
          setMandiIsDemo(true);
          setMandiSource('Unavailable');
        }
      } finally {
        if (active) setMandiLoading(false);
      }
    };
    loadMandi();
    return () => {
      active = false;
    };
  }, []);

  const replaceDataset = useCallback(
    (records: CropProductionRecord[], meta: DatasetCatalogueItem) => {
      setDataset(records);
      setCatalogue((prev) => [
        { ...meta, isPrimary: true },
        ...prev.map((c) => ({ ...c, isPrimary: false })),
      ]);
      addToast({
        title: 'Primary Dataset Updated',
        detail: `${records.length.toLocaleString()} validated records loaded from ${meta.name}.`,
        tone: 'success',
      });
    },
    [addToast]
  );

  const appendDataset = useCallback(
    (records: CropProductionRecord[], meta: DatasetCatalogueItem) => {
      setDataset((prev) => {
        const existingIds = new Set(prev.map((r) => `${r.district}|${r.crop}|${r.season}|${r.year}`.toLowerCase()));
        const fresh = records.filter(
          (r) => !existingIds.has(`${r.district}|${r.crop}|${r.season}|${r.year}`.toLowerCase())
        );
        return [...prev, ...fresh];
      });
      setCatalogue((prev) => [{ ...meta, isPrimary: false }, ...prev]);
      addToast({
        title: 'Dataset Merged',
        detail: `Added ${records.length.toLocaleString()} records into active analytics.`,
        tone: 'success',
      });
    },
    [addToast]
  );

  const resetDatasetToDefault = useCallback(() => {
    setDataset(INITIAL_BIHAR_DATASET);
    setCatalogue(INITIAL_DATASET_CATALOGUE);
    addToast({
      title: 'Restored Bihar Reference Dataset',
      detail: `${INITIAL_BIHAR_DATASET.length.toLocaleString()} 38-district benchmark records active.`,
      tone: 'info',
    });
  }, [addToast]);

  const saveReport = useCallback(
    (report: Omit<SavedReport, 'id' | 'createdAt'>): SavedReport => {
      const full: SavedReport = {
        ...report,
        id: `rep-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setSavedReports((prev) => {
        const next = [full, ...prev];
        localStorage.setItem('bks_saved_reports', JSON.stringify(next));
        return next;
      });
      addToast({
        title: 'Report Saved',
        detail: `"${full.title}" is available in Saved Reports for PDF/CSV download.`,
        tone: 'success',
      });
      return full;
    },
    [addToast]
  );

  const deleteReport = useCallback((id: string) => {
    setSavedReports((prev) => {
      const next = prev.filter((r) => r.id !== id);
      localStorage.setItem('bks_saved_reports', JSON.stringify(next));
      return next;
    });
  }, []);

  const addHarvestItem = useCallback(
    (item: Omit<HarvestStorageItem, 'id'>) => {
      const created: HarvestStorageItem = { ...item, id: `harv-${Date.now()}` };
      setHarvestItems((prev) => {
        const next = [created, ...prev];
        localStorage.setItem('bks_harvest_items', JSON.stringify(next));
        return next;
      });
      addToast({
        title: 'Harvest Record Added',
        detail: `${item.quantityQuintals} quintals of ${item.crop} logged.`,
        tone: 'success',
      });
    },
    [addToast]
  );

  const updateHarvestStatus = useCallback((id: string, status: HarvestStorageItem['status']) => {
    setHarvestItems((prev) => {
      const next = prev.map((item) => (item.id === id ? { ...item, status } : item));
      localStorage.setItem('bks_harvest_items', JSON.stringify(next));
      return next;
    });
  }, []);

  const deleteHarvestItem = useCallback((id: string) => {
    setHarvestItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      localStorage.setItem('bks_harvest_items', JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <AgriDataContext.Provider
      value={{
        currentRoute,
        navigate,
        selectedDistrict,
        setSelectedDistrict,
        districtInfo,
        dataset,
        replaceDataset,
        appendDataset,
        resetDatasetToDefault,
        catalogue,
        weather,
        weatherLoading,
        weatherError,
        refreshWeather: () => fetchWeather(selectedDistrict),
        mandiRecords,
        mandiIsDemo,
        mandiSource,
        mandiLoading,
        savedReports,
        saveReport,
        deleteReport,
        harvestItems,
        addHarvestItem,
        updateHarvestStatus,
        deleteHarvestItem,
        toasts,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </AgriDataContext.Provider>
  );
};

export function useAgriData(): AgriDataContextValue {
  const ctx = useContext(AgriDataContext);
  if (!ctx) {
    throw new Error('useAgriData must be used inside AgriDataProvider');
  }
  return ctx;
}
