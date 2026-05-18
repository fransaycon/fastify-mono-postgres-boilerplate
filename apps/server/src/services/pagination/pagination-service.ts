import { PaginationTotalExceededError } from "./pagination-error";
import type { PaginatedResult } from "./types";

function generatePaginatedResult<T>(
  data: T[],
  total: number,
  pageSize: number,
  pageNumber: number,
): PaginatedResult<T> {
  const totalPages = Math.ceil(total / pageSize);

  if (totalPages > 0 && pageNumber > totalPages) {
    throw new PaginationTotalExceededError();
  }

  return {
    data,
    total,
    pageSize,
    pageNumber,
    totalPages,
  };
}

function createPaginationResponseProperties(dataProperties: Record<string, unknown>) {
  return {
    data: {
      type: "array",
      items: {
        type: "object",
        properties: dataProperties,
      },
    },
    total: {
      type: "number",
    },
    pageSize: {
      type: "number",
    },
    pageNumber: {
      type: "number",
    },
    totalPages: {
      type: "number",
    },
  };
}

function createPaginationQueryProperties(dataProperties: Record<string, unknown> = {}, sortByValues: string[] = []) {
  return {
    ...dataProperties,
    sortBy: {
      type: "string",
      ...(sortByValues.length > 0 ? { enum: sortByValues } : {}),
    },
    pageSize: {
      type: "number",
      default: 20,
    },
    pageNumber: {
      type: "number",
      default: 1,
    },
    sortOrder: {
      type: "string",
      enum: ["asc", "desc"],
      default: "asc",
    },
  };
}

const PaginationService = {
  createPaginationQueryProperties,
  createPaginationResponseProperties,
  generatePaginatedResult,
};

export default PaginationService;
