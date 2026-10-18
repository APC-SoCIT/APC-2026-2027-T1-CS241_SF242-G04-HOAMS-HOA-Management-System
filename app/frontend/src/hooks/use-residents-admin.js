import { useState, useEffect, useMemo } from "react";
import { listResidents } from "../api/residents.js";
import {
  listApplications,
  approveApplication,
  rejectApplication,
} from "../api/registrations.js";
import { getNormalizedDate } from "../utils/date.js";
import { getFullName } from "../utils/person.js";
import { usePagination } from "./use-pagination.js";
import { useRowSelection } from "./use-row-selection.js";

const matchesSearch = (resident, q) => [getFullName(resident), resident.unit?.block_and_lot].some((v) => v?.toLowerCase().includes(q));

export function useResidentsAdmin() {
  const [residents, setResidents] = useState([]);
  const [pendingResidents, setPendingResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  const [activeTab, setActiveTab] = useState("residents");
  const [reviewingResident, setReviewingResident] = useState(null);
  const [viewingImage, setViewingImage] = useState(false);

  const [editingResident, setEditingResident] = useState(null);
  const [deletingResident, setDeletingResident] = useState(null);

  // Reject remark popup
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectRemark, setRejectRemark] = useState("");
  const [rejectError, setRejectError] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function fetchData() {
      setLoading(true);
      setError("");

      const [residentsRes, applicationsRes] = await Promise.allSettled([
        listResidents(),
        listApplications("pending"),
      ]);
      if (ignore) return;

      if (residentsRes.status === "fulfilled") setResidents(residentsRes.value);
      if (applicationsRes.status === "fulfilled")
        setPendingResidents(applicationsRes.value);

      const failed = [
        ["residents", residentsRes],
        ["pending applications", applicationsRes],
      ].filter(([, r]) => r.status === "rejected");
      failed.forEach(([name, r]) =>
        console.error(`Failed to load ${name}:`, r.reason)
      );
      if (failed.length)
        setError(`Failed to load ${failed.map(([n]) => n).join(" and ")}.`);

      setLoading(false);
    }

    fetchData();
    return () => {
      ignore = true;
    };
  }, []);

  const [editForm, setEditForm] = useState({
    first_name: "",
    middle_initial: "",
    last_name: "",
    email: "",
    block_and_lot: "",
    address: "",
    registered: "",
    phone: "",
  });

  const source = activeTab === "pending" ? pendingResidents : residents;
  const currentData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? source.filter((r) => matchesSearch(r, q)) : source;
  }, [source, search]);
  const { page, setPage, totalPages, paginatedData } = usePagination(currentData);
  const { selected, setSelected, allSelected, toggleAll, toggleOne } = useRowSelection(paginatedData);

  const refreshResidents = async () => {
    try {
      setResidents(await listResidents());
    } catch (err) {
      console.error("Failed to refresh residents:", err);
      setError("Application approved, but the residents list could not be refreshed.");
    }
  };

  const acceptResident = async () => {
    if (!reviewingResident) return;

    setIsSubmitting(true);
    try {
      await approveApplication(reviewingResident.id);
      await refreshResidents();

      setPendingResidents((prev) =>
        prev.filter((resident) => resident.id !== reviewingResident.id)
      );

      setSelected((prev) => prev.filter((id) => id !== reviewingResident.id));

      setReviewingResident(null);
      setViewingImage(false);
    } catch (error) {
      console.error("Failed to approve application:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openRejectModal = () => {
    setRejectRemark("");
    setRejectError(false);
    setShowRejectModal(true);
  };

  const closeRejectModal = () => {
    setShowRejectModal(false);
    setRejectRemark("");
    setRejectError(false);
  };

  const rejectResident = async () => {
    if (!reviewingResident) return;

    const remark = rejectRemark.trim();

    if (!remark) {
      setRejectError(true);
      return;
    }

    setIsSubmitting(true);
    try {
      await rejectApplication(reviewingResident.id, remark);

      setPendingResidents((prev) =>
        prev.filter((resident) => resident.id !== reviewingResident.id)
      );

      setSelected((prev) => prev.filter((id) => id !== reviewingResident.id));

      closeRejectModal();
      setReviewingResident(null);
      setViewingImage(false);
    } catch (error) {
      console.error("Failed to reject application:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTabChange = (tab) => {
    if (tab === activeTab) return;

    setActiveTab(tab);
    setSelected([]);
    setPage(1);
  };

  const openEdit = (resident) => {
    setEditingResident(resident);

    setEditForm({
      first_name: resident.first_name,
      middle_initial: resident.middle_initial,
      last_name: resident.last_name,
      email: resident.email,
      block_and_lot: resident.unit?.block_and_lot || "",
      address: resident.unit?.address || "",
      registered: getNormalizedDate(resident.created_at),
      phone: resident.phone,
    });
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // TODO: API - edit is local-only (no update endpoint wired); lost on reload.
  const saveEdit = () => {
    if (!editingResident) return;
    const {
      first_name,
      middle_initial,
      last_name,
      email,
      phone,
      block_and_lot,
      address,
    } = editForm;

    setResidents((prev) =>
      prev.map((resident) =>
        resident.id === editingResident.id
          ? {
              ...resident,
              first_name,
              middle_initial,
              last_name,
              email,
              phone,
              unit: { ...resident.unit, block_and_lot, address },
            }
          : resident
      )
    );

    setEditingResident(null);
  };

  // TODO: API — delete is local-only; row returns on reload.
  const confirmDelete = () => {
    if (!deletingResident) return;

    setResidents((prev) =>
      prev.filter((resident) => resident.id !== deletingResident.id)
    );

    setSelected((prev) => prev.filter((id) => id !== deletingResident.id));

    setDeletingResident(null);
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    setSelected([]);
    setPage(1);
  };

  // Shared by the table's Review button and the review modal's close/cancel.
  const openReview = (resident) => {
    setReviewingResident(resident);
    setViewingImage(false);
  };

  const closeReview = () => {
    setReviewingResident(null);
    setViewingImage(false);
  };

  const changeRejectRemark = (value) => {
    setRejectRemark(value);
    if (rejectError) setRejectError(false);
  };

  return {
    // data
    pendingResidents,
    currentData,
    loading,
    error,
    isSubmitting,
    search,
    handleSearchChange,
    // tabs / pagination / selection
    activeTab,
    handleTabChange,
    page,
    setPage,
    totalPages,
    paginatedData,
    selected,
    allSelected,
    toggleAll,
    toggleOne,
    // review / reject
    reviewingResident,
    openReview,
    closeReview,
    acceptResident,
    viewingImage,
    setViewingImage,
    showRejectModal,
    rejectRemark,
    rejectError,
    changeRejectRemark,
    openRejectModal,
    closeRejectModal,
    rejectResident,
    // edit / delete
    editingResident,
    setEditingResident,
    editForm,
    openEdit,
    handleEditChange,
    saveEdit,
    deletingResident,
    setDeletingResident,
    confirmDelete,
  };
}
