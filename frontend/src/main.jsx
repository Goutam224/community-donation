import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";

import AuthProvider from "./context/AuthContext";
import ThemeProviderWrapper from "./context/ThemeContext";
import LanguageProvider from "./context/LanguageContext";

import "@fontsource/inter";

import {
  CssBaseline,
  GlobalStyles,
} from "@mui/material";

const globalStyles = (
  <GlobalStyles
    styles={{
      "html, body": {
        width: "100%",
        maxWidth: "100vw",
        overflowX: "hidden",
        position: "relative",
        margin: 0,
        padding: 0,
        WebkitOverflowScrolling: "touch",
        overscrollBehaviorX: "none",
        touchAction: "pan-y",
      },
      "#root": {
        width: "100%",
        maxWidth: "100vw",
        overflowX: "hidden",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        position: "relative",
      },
      "*, *::before, *::after": {
        boxSizing: "border-box",
      },
    }}
  />
);

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <ThemeProviderWrapper>
      <CssBaseline />
      {globalStyles}

      <AuthProvider>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </AuthProvider>
    </ThemeProviderWrapper>
  </React.StrictMode>
);