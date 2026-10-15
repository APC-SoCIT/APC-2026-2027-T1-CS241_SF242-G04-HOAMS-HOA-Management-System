import { useState, useEffect } from "react";
import { listUsers, updateRole } from "../api/users";
import { usePagination } from "./use-pagination.js";
import { useRowSelection } from "./use-row-selection.js";

export function useUsersAdmin() {
  const [residents, setResidents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [search, setSearch] = useState("");
  const [editingRoleId, setEditingRoleId] = useState(null);
  const [updatingRoleId, setUpdatingRoleId] = useState(null);

  const [editingResident, setEditingResident] = useState(null);
  const [deletingResident, setDeletingResident] = useState(null);

  // Fetch users from backend
  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      setErrorMessage("");

      const params = {};
      if (search.trim()) {
        params.search = search.trim();
      }

      const response = await listUsers(params);

      const dataList = Array.isArray(response)
        ? response
        : response?.results || [];

      const normalized = dataList.map((user) => {
        const rawRoles = Array.isArray(user.roles)
          ? user.roles
          : user.role
          ? Array.isArray(user.role)
            ? user.role
            : [user.role]
          : ["resident"];

        return {
          id: user.id,
          fname: user.first_name || user.fname || "",
          mi: user.middle_initial || user.mi || "",
          lname: user.last_name || user.lname || "",
          email: user.email || "",
          phone: user.phone || user.phone_number || "N/A",
          roles: Array.from(new Set(rawRoles)),
        };
      });

      setResidents(normalized);
    } catch (err) {
      console.error("Failed to fetch users:", err);
      setErrorMessage(
        err.response?.data?.detail || err.message || "Failed to load users from server."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search]);

  const { page, setPage, totalPages, paginatedData } = usePagination(residents);
  const { selected, setSelected, allSelected, toggleAll, toggleOne } =
    useRowSelection(paginatedData);

  // Connected updateRoles function using the backend updateRole API helper
  const updateRoles = async (residentId, newRoles) => {
    try {
      setUpdatingRoleId(residentId);
      const updatedUser = await updateRole(residentId, newRoles);

      // Extract updated roles from backend response or fall back to requested newRoles
      const returnedRoles =
        updatedUser?.roles || updatedUser?.role || newRoles;
      const normalizedRoles = Array.isArray(returnedRoles)
        ? returnedRoles
        : [returnedRoles];

      setResidents((prev) =>
        prev.map((resident) =>
          resident.id === residentId
            ? { ...resident, roles: Array.from(new Set(normalizedRoles)) }
            : resident
        )
      );
      setEditingRoleId(null);
    } catch (err) {
      console.error("Failed to update user roles:", err);
      const apiError =
        err.response?.data?.roles?.[0] ||
        err.response?.data?.roles ||
        err.response?.data?.detail ||
        err.message ||
        "Failed to update user roles.";
      alert(typeof apiError === "string" ? apiError : JSON.stringify(apiError));
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const updateResident = (updatedResident) => {
    setResidents((prev) =>
      prev.map((resident) =>
        resident.id === updatedResident.id ? updatedResident : resident
      )
    );
    setEditingResident(null);
  };

  const deleteResident = (residentId) => {
    setResidents((prev) =>
      prev.filter((resident) => resident.id !== residentId)
    );
    setSelected((prev) => prev.filter((id) => id !== residentId));
    setDeletingResident(null);

    if (paginatedData.length === 1 && page > 1) {
      setPage((prev) => Math.max(1, prev - 1));
    }
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
    setSelected([]);
  };

  return {
    residents,
    isLoading,
    errorMessage,
    search,
    handleSearchChange,
    page,
    setPage,
    totalPages,
    paginatedData,
    selected,
    allSelected,
    toggleAll,
    toggleOne,
    editingRoleId,
    setEditingRoleId,
    updatingRoleId,
    updateRoles,
    editingResident,
    setEditingResident,
    updateResident,
    deletingResident,
    setDeletingResident,
    deleteResident,
  };
}
