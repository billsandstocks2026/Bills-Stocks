import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/features/auth/AuthContext';
import { CompanyProvider } from '@/features/companies/CompanyContext';
import { SubscriptionProvider } from '@/features/subscription/SubscriptionContext';
import { ToastProvider } from '@/components/ui/Toast';
import { InstallPromptProvider } from '@/components/InstallAppPrompt';
import { AppRoutes } from '@/routes';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CompanyProvider>
          <SubscriptionProvider>
            <ToastProvider>
              <InstallPromptProvider>
                <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                  <AppRoutes />
                </BrowserRouter>
              </InstallPromptProvider>
            </ToastProvider>
          </SubscriptionProvider>
        </CompanyProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
