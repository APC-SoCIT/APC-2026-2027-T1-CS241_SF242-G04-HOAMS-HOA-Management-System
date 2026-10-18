// Works with both API-shaped people (first_name / middle_initial / last_name)
// and the normalized shape used by the user-admin list (fname / mi / lname).
// Empty parts are skipped, so a missing middle initial never leaves a gap.
export function getFullName(person) {
  const first = person.first_name ?? person.fname;
  const middle = person.middle_initial ?? person.mi;
  const last = person.last_name ?? person.lname;

  return [first, middle, last].filter(Boolean).join(" ");
}

export function initials(person) {
  const first = person.first_name ?? person.fname;
  const last = person.last_name ?? person.lname;

  return `${first?.[0] || ""}${last?.[0] || ""}`.toUpperCase();
}
