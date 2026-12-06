"use client";

import { Toaster } from "sonner";
import { ThemeProvider } from "@/contexts/theme.context";
import { LanguageProvider } from "@/contexts/language.context";
import { AuthProvider } from "@/contexts/auth.context";

export function Providers({ children }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          {children}
          <Toaster position="bottom-right" richColors closeButton />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
