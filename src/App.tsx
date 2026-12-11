import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider, useStore } from './state/StoreContext';
import { LandingPage } from './pages/LandingPage';
import { AppWorkspace } from './pages/AppWorkspace';
import { AdminPage, AuditPage } from './pages/AdminAndAuditPages';
import {
  ArchitecturePage,
  DataPage,
  SecurityPage,
} from './pages/GovernancePages';
import { DocsPage, PromptPage } from './pages/DocsAndPromptPages';
import { PitchDeckPage, PresentationPage } from './pages/DeckPages';

function DemoUserRoute() {
  const { setRole } = useStore();
  useEffect(() => {
    setRole('seller');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <AppWorkspace startWithTour={true} />;
}

function DemoAdminRoute() {
  const { setRole } = useStore();
  useEffect(() => {
    setRole('admin');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <AdminPage sandboxBanner={true} />;
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/app" element={<AppWorkspace startWithTour={false} />} />
          <Route path="/demo-user" element={<DemoUserRoute />} />
          <Route path="/demo-admin" element={<DemoAdminRoute />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/audit" element={<AuditPage />} />
          <Route path="/data" element={<DataPage />} />
          <Route path="/security" element={<SecurityPage />} />
          <Route path="/architecture" element={<ArchitecturePage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="/prompt" element={<PromptPage />} />
          <Route path="/presentation" element={<PresentationPage />} />
          <Route path="/pitchdeck" element={<PitchDeckPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
