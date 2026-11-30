import AnnouncementEditor from "./announcement-editor";
import ConfirmDeleteAnnouncement from "./confirm-delete-announcement";

// The dialogs of the staff tools: the editor (when FORM_STYLE is "popup") and the delete
// confirmation. `editing` is the result of useAnnouncementEditing().
export default function AnnouncementDialogs({ editing }) {
  const { deleting, cancelDelete, confirmDelete } = editing;

  return (
    <>
      <AnnouncementEditor editing={editing} variant="popup" />

      {deleting && (
        <ConfirmDeleteAnnouncement
          announcement={deleting}
          onCancel={cancelDelete}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}
