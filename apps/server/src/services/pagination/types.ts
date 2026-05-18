export interface PaginationQuery<S> {
  pageSize: number;
  pageNumber: number;
  sortBy: S;
  sortOrder?: "asc" | "desc"; // Optional, defaults to "asc"
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  pageSize: number;
  pageNumber: number;
  totalPages: number;
}
