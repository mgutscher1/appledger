import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppMonkeyProvider } from './context/AppMonkeyContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AppDossierPage } from './pages/AppDossierPage';
import { ComparePage } from './pages/ComparePage';
import { LiveChartsPage } from './pages/LiveChartsPage';
import { BillingPortalPage, PricingDeskPage } from './pages/BillingPages';
import {
  AdLibraryPage,
  EarlyBirdBoardPage,
  ExplodingCategoriesPage,
  MoversPage,
} from './pages/ExplorerPages';
import {
  AppXrayPage,
  AssistantPage,
  AuthPage,
  DashboardPage,
  HelpPage,
  McpPage,
  ScreensUxPage,
  StudioPage,
} from './pages/WorkspacePages';
import {
  BibleTeardownPage,
  LaunchAnalyticsPage,
} from './pages/TeardownAndAnalyticsPages';
import { OpportunityFinderPage } from './pages/OpportunityFinderPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppMonkeyProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/opportunities" element={<OpportunityFinderPage />} />
            <Route path="/apps/:platform/:id" element={<AppDossierPage />} />
            <Route path="/teardowns/scroll-the-bible-reviews" element={<BibleTeardownPage />} />
            <Route path="/teardowns" element={<BibleTeardownPage />} />
            <Route path="/analytics" element={<LaunchAnalyticsPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/charts" element={<LiveChartsPage />} />
            <Route path="/exploding" element={<ExplodingCategoriesPage />} />
            <Route path="/categories/:id" element={<ExplodingCategoriesPage />} />
            <Route path="/board" element={<EarlyBirdBoardPage />} />
            <Route path="/ads" element={<AdLibraryPage />} />
            <Route path="/ads/model/:platform/:id" element={<AdLibraryPage />} />
            <Route path="/movers" element={<MoversPage />} />
            <Route path="/screens/ux" element={<ScreensUxPage />} />
            <Route path="/studio" element={<StudioPage />} />
            <Route path="/mcp" element={<McpPage />} />
            <Route path="/local" element={<AppXrayPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/billing" element={<BillingPortalPage />} />
            <Route path="/upgrade" element={<PricingDeskPage />} />
            <Route path="/pricing" element={<PricingDeskPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/terms" element={<HelpPage />} />
            <Route path="/privacy" element={<HelpPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </AppMonkeyProvider>
    </BrowserRouter>
  );
};

export default App;
