export const generatePassword = (length = 12) => {
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";

  const values = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(values, (v) => characters[v % characters.length]).join("");
};
