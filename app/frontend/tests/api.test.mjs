import test from "node:test";
import assert from "node:assert/strict";

import { buildUrl, apiClient, setUnauthorizedHandler } from "../src/api/apiClient.js";
import { ApiError, ERROR_CODES, getErrorMessage, splitFieldErrors, parseErrorResponse } from "../src/api/errors.js";
import * as users from "../src/api/users.js";
import * as residents from "../src/api/residents.js";
import * as reg from "../src/api/registrations.js";

// ---- fetch mock ----------------------------------------------------------
let calls = [];
const respond = (status, body, { headers = {}, raw } = {}) => {
  const text = raw ?? (body === undefined ? "" : JSON.stringify(body));
  return new Response(status === 204 ? null : text, { status, headers });
};
const mockFetch = (...queue) => {
  calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next instanceof Error) throw next;
    return typeof next === "function" ? next(url, init) : next;
  };
};
const envelope = (code, message, details = {}) => ({ error: { code, message, details } });

const USER = { id: 12, email: "maria@example.com", first_name: "Maria", last_name: "Santos", middle_initial: "L.", phone: "0917-123-4567", status: "active", is_active: true, roles: ["resident", "resident"] };

test("buildUrl adds trailing slash, keeps queries, skips empty values", () => {
  assert.equal(buildUrl("users/me"), "http://localhost:8000/api/users/me/");
  assert.equal(buildUrl("/users/"), "http://localhost:8000/api/users/");
  assert.equal(buildUrl("/users", { role: "resident", status: "", x: undefined }), "http://localhost:8000/api/users/?role=resident");
  assert.equal(buildUrl("/registrations/?status=pending"), "http://localhost:8000/api/registrations/?status=pending");
});

test("login: JSON body + content-type + credentials, maps user, drops token", async () => {
  mockFetch(respond(200, { user: USER, message: "Login successful", token: "SECRET" }));
  const res = await users.login({ email: " Maria@Example.com ", password: " pw with space " });
  const { init, url } = calls[0];
  assert.equal(url, "http://localhost:8000/api/users/login/");
  assert.equal(init.method, "POST");
  assert.equal(init.credentials, "include");
  assert.equal(init.headers["Content-Type"], "application/json");
  assert.equal(init.headers.Accept, "application/json");
  assert.deepEqual(JSON.parse(init.body), { email: "Maria@Example.com", password: " pw with space " }); // email trimmed, password untouched
  assert.deepEqual(res, { user: { id: 12, email: "maria@example.com", firstName: "Maria", middleInitial: "L.", lastName: "Santos", phone: "0917-123-4567", status: "active", roles: ["resident"] }, message: "Login successful" });
  assert.ok(!("token" in res));
});

test("login failure: non-field validation error carries the text in message", async () => {
  mockFetch(respond(400, envelope("validation_error", "Invalid email or password.", { fields: { non_field_errors: [{ code: "invalid", message: "Invalid email or password." }] } })));
  await assert.rejects(users.login({ email: "a@b.c", password: "x" }), (e) => {
    assert.ok(e instanceof ApiError);
    assert.equal(e.status, 400);
    assert.equal(e.code, "validation_error");
    assert.equal(e.hasFieldErrors, false);
    assert.deepEqual(e.nonFieldErrors, ["Invalid email or password."]);
    assert.equal(getErrorMessage(e), "Invalid email or password.");
    return true;
  });
});

test("validation fields: names mapped to app names, empty lists dropped, dotted paths flattened", async () => {
  const body = envelope("validation_error", "Some fields are invalid. Please review and try again.", {
    fields: {
      first_name: [{ code: "invalid_name", message: "Enter a valid name." }],
      middle_initial: [{ code: "invalid_middle_initial", message: "Use one letter." }],
      unit: [{ code: "does_not_exist", message: "Invalid unit." }],
      id_document: [{ code: "invalid_image", message: "Upload a valid image." }],
      password: [
        { code: "password_no_digit", message: "Password must contain at least one number." },
        { code: "password_no_uppercase", message: "Password must contain an uppercase letter." },
      ],
      "roles.0": [{ code: "invalid_choice", message: "Not a valid role." }],
      non_field_errors: [],
    },
  });
  mockFetch(respond(400, body));
  await assert.rejects(apiClient("/x/"), (e) => {
    assert.deepEqual(Object.keys(e.fields).sort(), ["firstName", "idFile", "middleInitial", "password", "roles", "unitId"]);
    assert.equal(e.fields.password.length, 2);
    assert.deepEqual(e.nonFieldErrors, []);
    assert.equal(e.hasFieldErrors, true);
    // toast text leads with the specific message, not the generic envelope text
    assert.match(getErrorMessage(e), /^Enter a valid name\. \(\+\d more\)$/);
    return true;
  });
});

test("204 resolves null; deleteUser returns undefined and uses DELETE on the slash path", async () => {
  mockFetch(respond(204));
  assert.equal(await users.deleteUser(5), undefined);
  assert.equal(calls[0].url, "http://localhost:8000/api/users/5/delete/");
  assert.equal(calls[0].init.method, "DELETE");
  assert.equal(calls[0].init.headers["Content-Type"], undefined);
});

test("429: retry_after from details or header, friendly message", async () => {
  mockFetch(respond(429, envelope("throttled", "Request was throttled.", { retry_after: 90 }), { headers: { "Retry-After": "90" } }));
  await assert.rejects(apiClient("/x/"), (e) => {
    assert.equal(e.retryAfter, 90);
    assert.equal(getErrorMessage(e), "Too many attempts. Try again in 2 minutes.");
    return true;
  });
  mockFetch(respond(429, envelope("throttled", "x", {}), { headers: { "Retry-After": "30" } }));
  await assert.rejects(apiClient("/x/"), (e) => e.retryAfter === 30 && /30 seconds/.test(getErrorMessage(e)));
  mockFetch(respond(429, envelope("throttled", "x", { retry_after: 3600 })));
  await assert.rejects(apiClient("/x/"), (e) => /1 hour\./.test(getErrorMessage(e)));
});

test("network failure -> ApiError(network_error, status 0)", async () => {
  mockFetch(new TypeError("Failed to fetch"));
  await assert.rejects(apiClient("/x/"), (e) => {
    assert.equal(e.code, ERROR_CODES.NETWORK);
    assert.equal(e.status, 0);
    assert.match(getErrorMessage(e), /Can't reach the server/);
    return true;
  });
});

test("non-envelope error bodies fall back by status", async () => {
  mockFetch(respond(502, null, { raw: "<html>Bad gateway</html>" }));
  await assert.rejects(apiClient("/x/"), (e) => e.code === "server_error" && /on our end/.test(getErrorMessage(e)));
  mockFetch(respond(404, null, { raw: "<html>nope</html>" }));
  await assert.rejects(apiClient("/x/"), (e) => e.code === "not_found");
  mockFetch(respond(500, envelope("server_error", "Unexpected failure")));
  await assert.rejects(apiClient("/x/"), (e) => /on our end/.test(getErrorMessage(e)));
});

test("invalid JSON on a 200 -> invalid_response", async () => {
  mockFetch(respond(200, null, { raw: "<html>" }));
  await assert.rejects(apiClient("/x/"), (e) => e.code === ERROR_CODES.INVALID_RESPONSE);
});

test("getErrorMessage: server text for not_found / permission_denied / conflict; fallback for non-ApiError", () => {
  assert.equal(getErrorMessage(parseErrorResponse(404, envelope("not_found", "Application not found."))), "Application not found.");
  assert.equal(getErrorMessage(parseErrorResponse(403, envelope("permission_denied", "You do not have permission."))), "You do not have permission.");
  assert.equal(getErrorMessage(parseErrorResponse(409, envelope("application_conflict", "This application was already reviewed."))), "This application was already reviewed.");
  assert.equal(getErrorMessage(parseErrorResponse(401, envelope("authentication_failed", "Token expired."))), "Your session has ended. Sign in again to continue.");
  assert.equal(getErrorMessage(new TypeError("x is undefined"), "Couldn't load users."), "Couldn't load users.");
  assert.equal(getErrorMessage("plain string"), "plain string");
});

test("list endpoints map to app models and drop unused fields", async () => {
  mockFetch(respond(200, [USER]));
  const list = await users.listUsers({ role: "resident" });
  assert.equal(calls[0].url, "http://localhost:8000/api/users/?role=resident");
  assert.deepEqual(Object.keys(list[0]).sort(), ["email", "firstName", "id", "lastName", "middleInitial", "phone", "roles", "status"]);

  mockFetch(respond(200, [{ id: 4, first_name: "Maria", middle_initial: "", last_name: "Santos", email: "m@x.com", phone: "", unit: null, roles: ["resident"], created_at: "2026-10-19T02:00:00Z", updated_at: "x" }]));
  const [r] = await residents.listResidents();
  assert.deepEqual(r, { id: 4, firstName: "Maria", middleInitial: "", lastName: "Santos", email: "m@x.com", phone: "", unit: null, roles: ["resident"], createdAt: "2026-10-19T02:00:00Z" });

  mockFetch(respond(200, { results: [USER] })); // tolerated pagination shape
  assert.equal((await users.listUsers()).length, 1);
  mockFetch(respond(200, { oops: true }));
  await assert.rejects(users.listUsers(), /list/);
});

test("applications: staff view + receipt + claimable units", async () => {
  mockFetch(respond(200, [{ id: 7, first_name: "Maria", last_name: "Santos", middle_initial: null, email: "m@x.com", phone: "", unit: { id: 3, block_and_lot: "B5 L12", address: "12 Sampaguita St." }, status: "Pending", submitted_at: "T", reviewed_by: null, reviewed_at: null, rejection_reason: "", reference_no: "MVA-2026-A1B2C3D4" }]));
  const [a] = await reg.listApplications("pending");
  assert.equal(calls[0].url, "http://localhost:8000/api/registrations/?status=pending");
  assert.equal(a.status, "pending");
  assert.equal(a.middleInitial, "");
  assert.deepEqual(a.unit, { id: 3, blockAndLot: "B5 L12", address: "12 Sampaguita St." });
  mockFetch(respond(200, [{ id: 1, first_name: "A", last_name: "B", email: "e", unit: null, status: "approved" }]));
  assert.equal((await reg.listApplications()).length, 1);
  assert.equal(calls[0].url, "http://localhost:8000/api/registrations/");

  mockFetch(respond(200, [{ id: 3, block_and_lot: "B5 L12" }]));
  assert.deepEqual(await reg.getClaimableUnits(), [{ id: 3, blockAndLot: "B5 L12", address: "" }]);
});

test("submitApplication: multipart FormData with spec field names, no manual Content-Type", async () => {
  mockFetch(respond(201, { id: 7, status: "pending", submitted_at: "T", reference_no: "MVA-2026-A1B2C3D4", rejection_reason: "" }));
  const file = new File(["x"], "id.jpg", { type: "image/jpeg" });
  const receipt = await reg.submitApplication({ firstName: " Maria ", middleInitial: "L.", lastName: "Santos", email: "m@x.com", phone: "0917-123-4567", password: "Str0ngPass", confirmPassword: "ignored", blockLot: "ignored", unitId: 3, idFile: file });
  const { init } = calls[0];
  assert.equal(init.method, "POST");
  assert.ok(init.body instanceof FormData);
  assert.equal(init.headers["Content-Type"], undefined);
  const entries = Object.fromEntries(init.body.entries());
  assert.deepEqual(Object.keys(entries).sort(), ["email", "first_name", "id_document", "last_name", "middle_initial", "password", "phone", "unit"]);
  assert.equal(entries.first_name, "Maria");
  assert.equal(entries.unit, "3");
  assert.deepEqual(receipt, { id: 7, status: "pending", submittedAt: "T", referenceNo: "MVA-2026-A1B2C3D4", rejectionReason: "" });
});

test("submitApplication omits unit/id_document when absent so the server reports them", async () => {
  mockFetch(respond(201, { id: 1, status: "pending" }));
  await reg.submitApplication({ firstName: "A", lastName: "B", email: "e@x.com", password: "p", unitId: null, idFile: null });
  const keys = [...calls[0].init.body.keys()];
  assert.ok(!keys.includes("unit") && !keys.includes("id_document"));
});

test("checkApplicationStatus: encodes reference, rejects bare numbers without a request", async () => {
  mockFetch(respond(200, { id: 7, status: "rejected", reference_no: "MVA-2026-A1B2C3D4", rejection_reason: "ID photo is unreadable." }));
  const r = await reg.checkApplicationStatus("  MVA-2026-A1B2C3D4 ");
  assert.equal(calls[0].url, "http://localhost:8000/api/registrations/MVA-2026-A1B2C3D4/");
  assert.equal(r.rejectionReason, "ID photo is unreadable.");

  mockFetch(respond(200, {}));
  await assert.rejects(reg.checkApplicationStatus("7"), (e) => e.code === "not_found" && e.message === "Application not found.");
  assert.equal(calls.length, 0);
});

test("approve / reject: correct verbs, reject sends trimmed reason as JSON", async () => {
  const app = { id: 7, first_name: "A", last_name: "B", email: "e", unit: null, status: "approved" };
  mockFetch(respond(200, app));
  await reg.approveApplication(7);
  assert.equal(calls[0].url, "http://localhost:8000/api/registrations/7/approve/");
  assert.equal(calls[0].init.method, "POST");
  mockFetch(respond(200, { ...app, status: "rejected" }));
  await reg.rejectApplication(7, "  ID photo is unreadable. ");
  assert.equal(calls[0].init.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(calls[0].init.body), { reason: "ID photo is unreadable." });
});

test("ID document: URL helper + blob download", async () => {
  assert.equal(reg.getApplicationIdImage(7), "http://localhost:8000/api/registrations/7/id-document/");
  mockFetch(new Response(new Blob(["bytes"], { type: "image/png" }), { status: 200, headers: { "Content-Type": "image/png" } }));
  const blob = await reg.downloadIdDocument(7);
  assert.ok(blob instanceof Blob);
  assert.equal(calls[0].init.headers.Accept, "*/*");
});

test("updateUser: partial payload, '' clears, email/status never sent", async () => {
  mockFetch(respond(200, USER));
  await users.updateUser(12, { firstName: " Maria ", middleInitial: "", email: "hack@x.com", status: "suspended" });
  assert.equal(calls[0].url, "http://localhost:8000/api/users/12/edit/");
  assert.equal(calls[0].init.method, "PATCH");
  assert.deepEqual(JSON.parse(calls[0].init.body), { first_name: "Maria", middle_initial: "" });
});

test("createStaffAccount + updateRole payloads", async () => {
  mockFetch(respond(201, { ...USER, roles: ["administrative_staff"] }));
  const u = await users.createStaffAccount({ email: " a@b.com ", password: "Abc12345", firstName: "A", middleInitial: "", lastName: "B", phone: "" });
  assert.deepEqual(JSON.parse(calls[0].init.body), { email: "a@b.com", password: "Abc12345", first_name: "A", middle_initial: "", last_name: "B", phone: "" });
  assert.deepEqual(u.roles, ["administrative_staff"]);
  mockFetch(respond(200, USER));
  await users.updateRole(12, ["resident", "board_member"]);
  assert.equal(calls[0].url, "http://localhost:8000/api/users/12/role/");
  assert.deepEqual(JSON.parse(calls[0].init.body), { roles: ["resident", "board_member"] });
});

test("unauthorized handler runs on 401 except for probes that opt out", async () => {
  const seen = [];
  const off = setUnauthorizedHandler((e) => seen.push(e.code));
  mockFetch(respond(401, envelope("authentication_failed", "Token expired.")));
  await assert.rejects(users.listUsers());
  await assert.rejects(users.getAuthenticatedUser());   // skipAuthHandler
  await assert.rejects(users.logout());                  // skipAuthHandler
  assert.deepEqual(seen, ["authentication_failed"]);
  off();
  await assert.rejects(users.listUsers());
  assert.equal(seen.length, 1);
});

test("splitFieldErrors: known fields inline, everything else kept for the toast", () => {
  const e = parseErrorResponse(400, envelope("validation_error", "Some fields are invalid.", {
    fields: { email: [{ message: "An account with this email already exists." }], idFile: [], id_document: [{ message: "Bad image." }], brandNewField: [{ message: "Required." }], non_field_errors: [{ message: "Try later." }] },
  }));
  const { inline, leftover } = splitFieldErrors(e, ["email", "firstName"]);
  assert.deepEqual(inline, { email: ["An account with this email already exists."] });
  assert.deepEqual(leftover, ["Try later.", "Id file: Bad image.", "Brand new field: Required."]);
});
