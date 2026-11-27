import React from "react";
import { Navigate, Outlet } from "react-router-dom";

const ProtectedTOARoute = ({ role }) => {
  const requestedRole = role || "ASSESSOR";
  const token = requestedRole === "ADMIN"
    ? localStorage.getItem("toa_admin_token")
    : localStorage.getItem("toa_assessor_token");
  if (!token) return <Navigate to="/toa" replace />;
  return <Outlet />;
};
export default ProtectedTOARoute;
