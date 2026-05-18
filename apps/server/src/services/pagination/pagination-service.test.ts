import { randWord, seed } from "@ngneat/falso";
import { describe, expect, it } from "vitest";
import { PaginationTotalExceededError } from "./pagination-error";
import PaginationService from "./pagination-service";

seed("pagination-service-test");

describe("PaginationService", () => {
  it("should generate paginated result with correct totals", () => {
    const result = PaginationService.generatePaginatedResult(["one", "two"], 2, 10, 1);

    expect(result).toEqual({
      data: ["one", "two"],
      total: 2,
      pageSize: 10,
      pageNumber: 1,
      totalPages: 1,
    });
  });

  it("should throw PaginationTotalExceededError when requested page exceeds total pages", () => {
    expect(() => PaginationService.generatePaginatedResult(["one"], 1, 10, 2)).toThrow(PaginationTotalExceededError);
  });

  it("should create pagination response properties schema", () => {
    const dataProperties = {
      id: { type: "string" },
      value: { type: "string" },
    };
    const result = PaginationService.createPaginationResponseProperties(dataProperties);

    expect(result).toEqual({
      data: {
        type: "array",
        items: {
          type: "object",
          properties: dataProperties,
        },
      },
      total: { type: "number" },
      pageSize: { type: "number" },
      pageNumber: { type: "number" },
      totalPages: { type: "number" },
    });
  });

  it("should create pagination query properties including sortBy enum values", () => {
    const sortByValues = [randWord(), randWord()];
    const result = PaginationService.createPaginationQueryProperties({ id: { type: "string" } }, sortByValues);

    expect(result).toEqual({
      id: { type: "string" },
      sortBy: {
        type: "string",
        enum: sortByValues,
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
    });
  });
});
