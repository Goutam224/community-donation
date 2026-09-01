import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";

import AuthProvider from "./context/AuthContext";
import ThemeProviderWrapper from "./context/ThemeContext";
import LanguageProvider from "./context/LanguageContext";

import "@fontsource/inter";

import {
  CssBaseline,
} from "@mui/material";

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <ThemeProviderWrapper>
      <CssBaseline />

      <AuthProvider>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </AuthProvider>
    </ThemeProviderWrapper>
  </React.StrictMode>
);