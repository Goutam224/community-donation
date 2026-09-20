import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";

import ProtectedRoute from "./ProtectedRoute";
import MainLayout from "../layouts/MainLayout";

// Lazy-loaded pages for high-performance route code splitting
const Login = lazy(() => import("../pages/auth/Login"));
const Register = lazy(() => import("../pages/auth/Register"));
const Dashboard = lazy(() => import("../pages/dashboard/Dashboard"));

const HouseholdList = lazy(() => import("../pages/households/HouseholdList"));
const HouseholdCreate = lazy(() => import("../pages/households/HouseholdCreate"));
const HouseholdView = lazy(() => import("../pages/households/HouseholdView"));
const HouseholdEdit = lazy(() => import("../pages/households/HouseholdEdit"));

const EventList = lazy(() => import("../pages/events/EventList"));
const EventCreate = lazy(() => import("../pages/events/EventCreate"));
const EventEdit = lazy(() => import("../pages/events/EventEdit"));
const EventView = lazy(() => import("../pages/events/EventView"));

const DonationList = lazy(() => import("../pages/donations/DonationList"));
const DonationCreate = lazy(() => import("../pages/donations/DonationCreate"));
const DonationReceipt = lazy(() => import("../pages/donations/DonationReceipt"));
const DonationEdit = lazy(() => import("../pages/donations/DonationEdit"));

const DailyCollection = lazy(() => import("../pages/reports/DailyCollection"));
const EventFinancialReport = lazy(() => import("../pages/reports/EventFinancialReport"));

const ExpenseList = lazy(() => import("../pages/expenses/ExpenseList"));
const ExpenseCreate = lazy(() => import("../pages/expenses/ExpenseCreate"));
const ExpenseEdit = lazy(() => import("../pages/expenses/ExpenseEdit"));

const UserList = lazy(() => import("../pages/users/UserList"));
const UserCreate = lazy(() => import("../pages/users/UserCreate"));
const PermissionsManagement = lazy(() => import("../pages/permissions/PermissionsManagement"));
const OrganizationList = lazy(() => import("../pages/organizations/OrganizationList"));

function RouteLoadingFallback() {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "60vh",
        width: "100%",
      }}
    >
      <CircularProgress size={36} thickness={4} />
    </Box>
  );
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
        {/* Public Auth & Receipt Routes */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/receipt/:id" element={<DonationReceipt isPublic />} />
        <Route path="/receipts/:id" element={<DonationReceipt isPublic />} />

        {/* Protected Application Routes */}
        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />

          {/* Households */}
          <Route path="/households" element={<HouseholdList />} />
          <Route path="/households/create" element={<HouseholdCreate />} />
          <Route path="/households/:id" element={<HouseholdView />} />
          <Route path="/households/:id/edit" element={<HouseholdEdit />} />

          {/* Events */}
          <Route path="/events" element={<EventList />} />
          <Route path="/events/create" element={<EventCreate />} />
          <Route path="/events/:id" element={<EventView />} />
          <Route path="/events/:id/edit" element={<EventEdit />} />

          {/* Donations */}
          <Route path="/donations" element={<DonationList />} />
          <Route path="/donations/create" element={<DonationCreate />} />
          <Route path="/donations/:id" element={<DonationReceipt />} />
          <Route path="/donations/:id/receipt" element={<DonationReceipt />} />
          <Route path="/donations/:id/edit" element={<DonationEdit />} />

          {/* Daily Collection & Settlement */}
          <Route path="/daily-collection" element={<DailyCollection />} />
          <Route path="/reports/daily-collection" element={<DailyCollection />} />

          {/* Event Financial Statement & Audit Reports */}
          <Route path="/reports/event-financials" element={<EventFinancialReport />} />
          <Route path="/reports" element={<EventFinancialReport />} />

          {/* Expenses */}
          <Route path="/expenses" element={<ExpenseList />} />
          <Route path="/reports/expenses" element={<ExpenseList />} />
          <Route path="/expenses/create" element={<ExpenseCreate />} />
          <Route path="/expenses/:id/edit" element={<ExpenseEdit />} />

          {/* Organizations (Super Admin Multi-Tenant) */}
          <Route path="/organizations" element={<OrganizationList />} />

          {/* Users & Permissions */}
          <Route path="/users" element={<UserList />} />
          <Route path="/users/create" element={<UserCreate />} />
          <Route path="/permissions" element={<PermissionsManagement />} />
        </Route>
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}