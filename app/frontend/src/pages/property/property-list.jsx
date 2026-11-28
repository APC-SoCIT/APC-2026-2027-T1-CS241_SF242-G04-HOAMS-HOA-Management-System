
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Plus, ChevronDown, Trash2, X } from "lucide-react";

import Sidebar from "#layouts/sidebar";
import DashboardHeader from "#layouts/dashboard-header";
import DashboardShell from "#layouts/dashboard-shell";

import {
  PropertiesTable,
  PropertyFormModal,
  EditPropertyModal,
  usePropertiesAdmin,
} from "#features/properties";

import { ADMIN_NAV } from "#features/dashboard";
import Pagination from "#components/ui/pagination";
import { usePageTitle } from "#hooks/use-page-title";
import { useAuth } from "#contexts/AuthContext";

function DeletePropertyModal({
  property,
  onClose,
  onConfirm,
  isSubmitting,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl"
      >
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-500">
          <Trash2 size={19} />
        </div>

        <h2 className="text-lg font-bold text-[#1A1A2E]">
          Delete Property?
        </h2>

        <p className="mt-2 text-xs leading-relaxed text-gray-500">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-[#1A1A2E]">
            {property.address}
          </span>
          ? This action cannot be undone.
        </p>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-full bg-gray-100 px-5 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-200"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="rounded-full bg-red-500 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50"
          >
            {isSubmitting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function PropertiesPanel() {
  const {
    properties,
    isLoading,
    errorMessage,

    search,
    handleSearchChange,

    page,
    setPage,
    totalPages,
    paginatedData,

    editingProperty,
    setEditingProperty,
    deletingProperty,
    setDeletingProperty,

    saveProperty,
    removeProperty,

    isSaving,
    isDeleting,
  } = usePropertiesAdmin();

  const [showAddModal, setShowAddModal] = useState(false);

  return (
    <div className="rounded-3xl bg-[#EEF0F7] p-4 sm:p-6">
      {/* HEADER */}
      <div className="mb-5">
        <h2 className="text-lg font-bold text-[#1A1A2E]">
          Properties
        </h2>

        <p className="mt-1 text-xs text-gray-500">
          Manage registered properties, property owners, and occupancy records.
        </p>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key="properties-panel"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {/* SEARCH & ACTIONS */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search by address or owner"
                className="w-full rounded-full bg-white py-2 pl-9 pr-4 text-xs text-[#1A1A2E] outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-[#2E3192]/10 sm:w-64"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center justify-center gap-2 rounded-full bg-[#2E3192] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#242675]"
            >
              <Plus size={15} />
              Add Property
            </button>
          </div>

          {/* ERROR MESSAGE */}
          {errorMessage && (
            <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-600">
              {errorMessage}
            </div>
          )}

          {/* TABLE */}
          <PropertiesTable
            rows={paginatedData}
            isLoading={isLoading}
            onEdit={setEditingProperty}
            onDelete={setDeletingProperty}
          />

          {/* PAGINATION */}
          {!isLoading && properties.length > 0 && (
            <div className="mt-4">
              <Pagination
                page={page}
                totalPages={totalPages}
                setPage={setPage}
                disabledStyle="faded"
                pageSizeAs="button"
              />
            </div>
          )}

          {!isLoading && properties.length === 0 && !errorMessage && (
            <p className="mt-3 text-center text-[10px] text-gray-400">
              No registered properties yet.
            </p>
          )}
        </motion.div>
      </AnimatePresence>

      {/* ADD PROPERTY MODAL */}
      {showAddModal && (
        <PropertyFormModal
          property={null}
          onClose={() => setShowAddModal(false)}
          onSave={saveProperty}
          isSubmitting={isSaving}
        />
      )}

      {/* EDIT PROPERTY MODAL */}
      {editingProperty && (
        <EditPropertyModal
          property={editingProperty}
          onClose={() => setEditingProperty(null)}
          onSave={saveProperty}
          isSubmitting={isSaving}
        />
      )}

      {/* DELETE PROPERTY MODAL */}
      <AnimatePresence>
        {deletingProperty && (
          <DeletePropertyModal
            property={deletingProperty}
            onClose={() => setDeletingProperty(null)}
            onConfirm={() => removeProperty(deletingProperty.id)}
            isSubmitting={isDeleting}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default function PropertyListPage() {
  const { user } = useAuth();

  usePageTitle("Properties");

  return (
    <DashboardShell sidebar={<Sidebar items={ADMIN_NAV} />}>
      <DashboardHeader name={user.firstName} />
      <PropertiesPanel />
    </DashboardShell>
  );
}
