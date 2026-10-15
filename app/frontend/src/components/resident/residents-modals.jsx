import DeleteResidentModal from "./delete-resident-modal.jsx";
import EditResidentModal from "./edit-resident-modal.jsx";
import ImageViewerModal from "./image-viewer-modal.jsx";
import RejectRemarkModal from "./reject-remark-modal.jsx";
import ReviewApplicationModal from "./review-application-modal.jsx";

// All overlays of the residents page. `admin` is the object returned by
// useResidentsAdmin().
export default function ResidentsModals({ admin }) {
  const {
    isSubmitting,
    reviewingResident,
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
    editingResident,
    setEditingResident,
    editForm,
    handleEditChange,
    saveEdit,
    deletingResident,
    setDeletingResident,
    confirmDelete,
  } = admin;

  return (
    <>
      {/* Review modal */}
      {reviewingResident && (
        <ReviewApplicationModal
          resident={reviewingResident}
          isSubmitting={isSubmitting}
          onClose={closeReview}
          onViewImage={() => setViewingImage(true)}
          onReject={openRejectModal}
          onAccept={acceptResident}
        />
      )}

      {/* Submitted image viewer */}
      {viewingImage && reviewingResident && (
        <ImageViewerModal
          resident={reviewingResident}
          onClose={() => setViewingImage(false)}
        />
      )}

      {/* Reject remark popup */}
      <RejectRemarkModal
        open={showRejectModal}
        resident={reviewingResident}
        remark={rejectRemark}
        error={rejectError}
        isSubmitting={isSubmitting}
        onRemarkChange={changeRejectRemark}
        onClose={closeRejectModal}
        onConfirm={rejectResident}
      />

      {/* Edit modal */}
      <EditResidentModal
        resident={editingResident}
        form={editForm}
        onFieldChange={handleEditChange}
        onSave={saveEdit}
        onClose={() => setEditingResident(null)}
      />

      {/* Delete modal */}
      <DeleteResidentModal
        resident={deletingResident}
        onClose={() => setDeletingResident(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
