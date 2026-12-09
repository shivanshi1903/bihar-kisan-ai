/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { Suspense, lazy } from 'react';
import { Layout } from './components/Layout';
import { AgriDataProvider, useAgriData } from './context/AgriDataContext';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const CropPlannerPage = lazy(() =>
  import('./pages/CropPlannerPage').then((m) => ({ default: m.CropPlannerPage }))
);
const FasalDoctorPage = lazy(() =>
  import('./pages/FasalDoctorPage').then((m) => ({ default: m.FasalDoctorPage }))
);
const JalRakshakPage = lazy(() =>
  import('./pages/JalRakshakPage').then((m) => ({ default: m.JalRakshakPage }))
);
const PestGuardPage = lazy(() =>
  import('./pages/PestGuardPage').then((m) => ({ default: m.PestGuardPage }))
);
const MausamAlertPage = lazy(() =>
  import('./pages/MausamAlertPage').then((m) => ({ default: m.MausamAlertPage }))
);
const MandiMitraPage = lazy(() =>
  import('./pages/MandiMitraPage').then((m) => ({ default: m.MandiMitraPage }))
);
const ProfitCalculatorPage = lazy(() =>
  import('./pages/ProfitCalculatorPage').then((m) => ({ default: m.ProfitCalculatorPage }))
);
const HarvestManagementPage = lazy(() =>
  import('./pages/HarvestManagementPage').then((m) => ({ default: m.HarvestManagementPage }))
);
const FarmingAssistantPage = lazy(() =>
  import('./pages/FarmingAssistantPage').then((m) => ({ default: m.FarmingAssistantPage }))
);
const BiharSchemesPage = lazy(() =>
  import('./pages/BiharSchemesPage').then((m) => ({ default: m.BiharSchemesPage }))
);
const DatasetAnalyticsPage = lazy(() =>
  import('./pages/DatasetAnalyticsPage').then((m) => ({ default: m.DatasetAnalyticsPage }))
);
const SavedReportsPage = lazy(() =>
  import('./pages/SavedReportsPage').then((m) => ({ default: m.SavedReportsPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);

const PageLoader: React.FC = () => (
  <div className="space-y-4 animate-pulse" aria-label="Loading module">
    <div className="h-8 bg-[#DFE6D5] rounded-lg w-1/3" />
    <div className="h-48 bg-white border border-[#DFE6D5] rounded-2xl" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="h-40 bg-white border border-[#DFE6D5] rounded-2xl" />
      <div className="h-40 bg-white border border-[#DFE6D5] rounded-2xl" />
    </div>
  </div>
);

const ActivePageRouter: React.FC = () => {
  const { currentRoute } = useAgriData();

  const renderPage = () => {
    switch (currentRoute) {
      case '/':
        return <DashboardPage />;
      case '/crop-planner':
        return <CropPlannerPage />;
      case '/disease-detection':
        return <FasalDoctorPage />;
      case '/smart-irrigation':
        return <JalRakshakPage />;
      case '/pest-management':
        return <PestGuardPage />;
      case '/weather-advisory':
        return <MausamAlertPage />;
      case '/mandi-prices':
        return <MandiMitraPage />;
      case '/profit-calculator':
        return <ProfitCalculatorPage />;
      case '/harvest-management':
        return <HarvestManagementPage />;
      case '/farming-assistant':
        return <FarmingAssistantPage />;
      case '/bihar-government-schemes':
        return <BiharSchemesPage />;
      case '/datasets':
        return <DatasetAnalyticsPage />;
      case '/reports':
        return <SavedReportsPage />;
      case '/about':
        return <AboutPage />;
      case '/contact':
        return <ContactPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <Suspense fallback={<PageLoader />}>{renderPage()}</Suspense>;
};

export default function App() {
  return (
    <AgriDataProvider>
      <Layout>
        <ActivePageRouter />
      </Layout>
    </AgriDataProvider>
  );
}
