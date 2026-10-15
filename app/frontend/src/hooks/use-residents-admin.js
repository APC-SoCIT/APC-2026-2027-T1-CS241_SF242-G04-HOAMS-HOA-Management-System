import { useState, useEffect } from "react";
import { listResidents } from "../api/residents.js";
import {
  listApplications,
  approveApplication,
  rejectApplication,
} from "../api/registrations.js";
import { getNormalizedDate } from "../utils/date.js";
import { usePagination } from "./use-pagination.js";
import { useRowSelection } from "./use-row-selection.js";

export function useResidentsAdmin() {
  const [residents, setResidents] = useState([]);
  const [pendingResidents, setPendingResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    async function fetchData() {
      setLoading(true);
      try {
        const residentsData = await listResidents();
        setResidents(residentsData);

        const applications = await listApplications("pending");
        setPendingResidents(applications);
      } catch (error) {
        console.error("Failed to load resident data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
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

  const currentData = activeTab === "pending" ? pendingResidents : residents;
  const { page, setPage, totalPages, paginatedData } =
    usePagination(currentData);
  const { selected, setSelected, allSelected, toggleAll, toggleOne } =
    useRowSelection(paginatedData);

  const acceptResident = async () => {
    if (!reviewingResident) return;

    setIsSubmitting(true);
    try {
      await approveApplication(reviewingResident.id);

      setResidents((prev) => [
        ...prev,
        {
          ...reviewingResident,
          roles: reviewingResident.roles || ["resident"],
        },
      ]);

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

  const saveEdit = () => {
    if (!editingResident) return;

    setResidents((prev) =>
      prev.map((resident) =>
        resident.id === editingResident.id
          ? {
              ...resident,
              ...editForm,
            }
          : resident
      )
    );

    setEditingResident(null);
  };

  const confirmDelete = () => {
    if (!deletingResident) return;

    setResidents((prev) =>
      prev.filter((resident) => resident.id !== deletingResident.id)
    );

    setSelected((prev) => prev.filter((id) => id !== deletingResident.id));

    setDeletingResident(null);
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
    isSubmitting,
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
