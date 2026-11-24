import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Loader2 } from "lucide-react";

import Card from "#components/ui/card";
import FieldError, {
  FIELD_ERROR_INPUT_CLASS,
  fieldErrorProps,
  hasErrors,
} from "#components/ui/field-error";
import { useFormErrors } from "#hooks/use-form-errors";
import { useToast } from "#contexts/ToastContext";
import { submitTicket } from "./services/tickets-api";

// Limits the tickets API documents for attachments: JPG or PNG, 5 MB each, 5 per request.
const MAX_ATTACHMENTS = 5;

const FIELDS = ["description"];

const EMPTY_FORM = { description: "" };

const inputClass =
  "w-full rounded-xl border bg-gray-50 py-2.5 px-4 text-sm text-[#1A1A2E] outline-none transition focus:bg-white focus:ring-2 focus:border-[#2E3192] focus:ring-[#2E3192]/10";

const uploadButtonClass =
  "self-center rounded-xl border border-gray-200 bg-white px-6 py-2 text-sm font-semibold text-[#1A1A2E] transition hover:bg-[#F4F5FA]";

export default function SubmitTicketForm() {
  const toast = useToast();
  const { errors, clearError, clearErrors, handleError } = useFormErrors(FIELDS);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [attachments, setAttachments] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const attachmentUrls = useMemo(
    () => attachments.map((file) => URL.createObjectURL(file)),
    [attachments]
  );

  useEffect(
    () => () => attachmentUrls.forEach((url) => URL.revokeObjectURL(url)),
    [attachmentUrls]
  );

  const handleChange = (event) => {
    clearError("description");
    setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  };

  const handleFilesChange = (event) => {
    setAttachments((previous) =>
      event.target.files ? Array.from(event.target.files).slice(0, MAX_ATTACHMENTS) : previous
    );
  };

  const openUpload = () => fileInputRef.current?.click();

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    clearErrors();
    setIsSubmitting(true);

    try {
      await submitTicket({
        description: form.description,
        attachments,
      });

      toast.success("Your concern ticket was submitted.");
      setForm(EMPTY_FORM);
      setAttachments([]);
    } catch (error) {
      handleError(error, { fallback: "Couldn't submit the concern. Try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <Card>
        <form
          onSubmit={handleSubmit}
          className="grid items-stretch gap-6 lg:grid-cols-2"
        >
          {/* Left: image + upload button */}
          <div className="flex flex-col gap-4">
            <div className="relative h-72 w-full overflow-hidden rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 lg:h-[30rem]">
              {attachmentUrls.length > 0 ? (
                <img
                  src={attachmentUrls[0]}
                  alt="Selected image"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400">
                  <Image size={32} strokeWidth={1.5} />
                  <span className="text-sm">Add an image</span>
                </div>
              )}
            </div>

            <button type="button" onClick={openUpload} className={uploadButtonClass}>
              Upload image
            </button>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg, image/png"
              onChange={handleFilesChange}
              className="hidden"
            />

            {attachments.length > 0 && (
              <p className="text-center text-xs text-gray-500">
                {attachments.length} of {MAX_ATTACHMENTS} attached
              </p>
            )}
          </div>

          {/* Right: textarea fills the height, submit sits on the bottom row */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-1 flex-col">
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-semibold text-[#1A1A2E]"
              >
                Describe your concern
              </label>
              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="What happened and what do you need?"
                required
                {...fieldErrorProps("description-error", errors.description)}
                className={`${inputClass} min-h-[200px] flex-1 resize-none ${
                  hasErrors(errors.description)
                    ? FIELD_ERROR_INPUT_CLASS
                    : "border-gray-200"
                }`}
              />
              <FieldError id="description-error" errors={errors.description} />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="self-end rounded-xl bg-[#2E3192] px-6 py-2 text-sm font-semibold text-white transition hover:bg-[#251f7d] disabled:cursor-wait disabled:opacity-70"
            >
              {isSubmitting ? (
                <Loader2 size={16} className="mr-2 inline animate-spin" />
              ) : null}
              Submit concern
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}