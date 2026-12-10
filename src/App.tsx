import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { BusinessProvider } from '@/contexts/BusinessContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { AppRoutes } from '@/routes/AppRoutes';
import { AppToastHost } from '@/components/common/AppToastHost';

export function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <BusinessProvider>
            <LanguageProvider>
              <AppRoutes />
              <AppToastHost />
            </LanguageProvider>
          </BusinessProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
