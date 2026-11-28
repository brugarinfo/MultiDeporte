import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/app/context/ThemeContext';
import { MobileShell } from '@/app/layout/MobileShell';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { AnalyticsPage } from '@/features/analytics/pages/AnalyticsPage';
import { AuthProvider } from '@/features/auth/context/AuthContext';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { OAuthCallbackPage } from '@/features/auth/pages/OAuthCallbackPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { ExerciseCatalogPage } from '@/features/exercises/pages/ExerciseCatalogPage';
import { HomePage } from '@/features/home/pages/HomePage';
import { ProfileSettingsPage } from '@/features/profile/pages/ProfileSettingsPage';
import { RoutineEditorPage } from '@/features/routines/pages/RoutineEditorPage';
import { RoutinesPage } from '@/features/routines/pages/RoutinesPage';
import { ActiveWorkoutPage } from '@/features/workouts/pages/ActiveWorkoutPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/iniciar-sesion" element={<LoginPage />} />
              <Route path="/registro" element={<RegisterPage />} />
              <Route path="/auth/callback" element={<OAuthCallbackPage />} />
              <Route
                path="/recuperar-contrasena"
                element={<ForgotPasswordPage />}
              />
              <Route
                path="/restablecer-contrasena"
                element={<ResetPasswordPage />}
              />

              <Route
                element={
                  <ProtectedRoute>
                    <MobileShell />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<Navigate to="/inicio" replace />} />
                <Route path="/inicio" element={<HomePage />} />
                <Route path="/rutinas" element={<RoutinesPage />} />
                <Route path="/rutinas/nueva" element={<RoutineEditorPage />} />
                <Route
                  path="/rutinas/:id/editar"
                  element={<RoutineEditorPage />}
                />
                <Route path="/entrenar" element={<ActiveWorkoutPage />} />
                <Route path="/ejercicios" element={<ExerciseCatalogPage />} />
                <Route path="/progreso" element={<AnalyticsPage />} />
                <Route path="/perfil" element={<ProfileSettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/inicio" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
