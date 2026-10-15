export const MAX_ID_FILE_BYTES = 5 * 1024 * 1024;
export const APPLICATION_STATUSES = ["pending", "approved", "rejected"];

export const isBasicInfoValid = (d) =>
  Boolean(d.firstName && d.lastName && d.unitId && d.email);

export const isPasswordValid = (d) =>
  Boolean(d.password && d.password === d.confirmPassword);

export const isIdValid = (d) => Boolean(d.idFile);

export const isKnownStatus = (s) => APPLICATION_STATUSES.includes(s);

export function validateIdFile(file) {
  if (!file.type.startsWith("image/")) return "Please upload an image file (JPG, PNG, etc.).";
  if (file.size > MAX_ID_FILE_BYTES) return "Image must be 5 MB or smaller.";
  return "";
}
