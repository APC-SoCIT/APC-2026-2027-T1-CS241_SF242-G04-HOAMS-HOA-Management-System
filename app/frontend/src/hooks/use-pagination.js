import { useState } from "react";

export function usePagination(items, rowsPerPage = 10) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(items.length / rowsPerPage));
  const paginatedData = items.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage
  );

  return { page, setPage, totalPages, paginatedData };
}
