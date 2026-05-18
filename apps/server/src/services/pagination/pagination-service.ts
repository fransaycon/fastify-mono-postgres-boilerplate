import Type, { type TObject, type TProperties, type TSchema } from "typebox";
import { PaginationTotalExceededError } from "./pagination-error";
import type { PaginatedResult } from "./types";

const SortOrderSchema = Type.Union([Type.Literal("asc"), Type.Literal("desc")]);

export const BasePaginationQuerySchema = Type.Object({
  pageSize: Type.Number({ default: 20, minimum: 1, maximum: 100 }),
  pageNumber: Type.Number({ default: 1, minimum: 1 }),
  sortOrder: Type.Optional(SortOrderSchema),
});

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

function createPaginationResponse<T extends TSchema>(itemSchema: T) {
  return Type.Object({
    data: Type.Array(itemSchema),
    total: Type.Number(),
    pageSize: Type.Number(),
    pageNumber: Type.Number(),
    totalPages: Type.Number(),
  });
}

export function createPaginationQuery<TFilters extends TProperties, TSortBy extends TSchema>(
  filters: TObject<TFilters>,
  sortBySchema: TSortBy,
) {
  const baseSchema = Type.Object({
    pageSize: Type.Number({ default: 20, minimum: 1, maximum: 100 }),
    pageNumber: Type.Number({ default: 1, minimum: 1 }),
    sortBy: Type.Optional(sortBySchema),
    sortOrder: Type.Union([Type.Literal("asc"), Type.Literal("desc")], { default: "asc" }),
  });

  return Type.Intersect([filters, baseSchema]);
}

const PaginationService = {
  createPaginationQuery,
  createPaginationResponse,
  generatePaginatedResult,
};

export default PaginationService;
