import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import Dashboard from "../pages/dashboard/Dashboard";
import ProtectedRoute from "./ProtectedRoute";
import MainLayout from "../layouts/MainLayout";

import HouseholdList from "../pages/households/HouseholdList";
import HouseholdCreate from "../pages/households/HouseholdCreate";
import HouseholdView from "../pages/households/HouseholdView";
import HouseholdEdit from "../pages/households/HouseholdEdit";

import EventList from "../pages/events/EventList";
import EventCreate from "../pages/events/EventCreate";
import EventEdit from "../pages/events/EventEdit";
import EventView from "../pages/events/EventView";

import DonationList from "../pages/donations/DonationList";
import DonationCreate from "../pages/donations/DonationCreate";
import DonationReceipt from "../pages/donations/DonationReceipt";
import DonationEdit from "../pages/donations/DonationEdit";

import DailyCollection from "../pages/reports/DailyCollection";
import EventFinancialReport from "../pages/reports/EventFinancialReport";

import ExpenseList from "../pages/expenses/ExpenseList";
import ExpenseCreate from "../pages/expenses/ExpenseCreate";
import ExpenseEdit from "../pages/expenses/ExpenseEdit";

import UserList from "../pages/users/UserList";
import UserCreate from "../pages/users/UserCreate";
import PermissionsManagement from "../pages/permissions/PermissionsManagement";
import OrganizationList from "../pages/organizations/OrganizationList";

export default function AppRoutes() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}