import { seed } from "@ngneat/falso";
import { Type } from "typebox";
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

  it("should create pagination response schema with TypeBox", () => {
    const itemSchema = Type.Object({
      id: Type.String(),
      value: Type.String(),
    });
    const result = PaginationService.createPaginationResponse(itemSchema);

    expect((result as unknown as Record<string, unknown>).type).toBe("object");
    const properties = (result as unknown as Record<string, unknown>).properties as Record<string, unknown>;
    expect(properties).toBeDefined();
    expect(properties.data).toBeDefined();
    expect(properties.total).toBeDefined();
    expect(properties.pageSize).toBeDefined();
    expect(properties.pageNumber).toBeDefined();
    expect(properties.totalPages).toBeDefined();

    const dataProperty = properties.data as Record<string, unknown>;
    expect(dataProperty.type).toBe("array");
    expect(dataProperty.items).toBe(itemSchema);
  });

  it("should create pagination query schema without filters", () => {
    const sortBySchema = Type.String();
    const result = PaginationService.createPaginationQuery(Type.Object({}), sortBySchema);

    const schema = result as unknown as Record<string, unknown>;
    expect(schema.allOf).toBeDefined();
    const allOf = schema.allOf as unknown[];
    expect(allOf).toHaveLength(2);

    const paginationSchema = allOf[1] as Record<string, Record<string, unknown>>;
    const properties = paginationSchema.properties as Record<string, unknown>;
    expect(properties.pageSize).toBeDefined();
    expect(properties.pageNumber).toBeDefined();
    expect(properties.sortBy).toBeDefined();
    expect(properties.sortOrder).toBeDefined();
  });

  it("should create pagination query schema with filters", () => {
    const filters = Type.Object({
      searchString: Type.Optional(Type.String()),
      status: Type.Optional(Type.String()),
    });
    const sortBySchema = Type.String();
    const result = PaginationService.createPaginationQuery(filters, sortBySchema);

    const schema = result as unknown as Record<string, unknown>;
    expect(schema.allOf).toBeDefined();
    const allOf = schema.allOf as unknown[];
    expect(allOf).toHaveLength(2);
    expect(allOf[0]).toBe(filters);
  });

  it("should create pagination query schema with sortBy enum values", () => {
    const sortBySchema = Type.Union([Type.Literal("firstName"), Type.Literal("lastName")]);
    const filters = Type.Object({
      id: Type.String(),
    });
    const result = PaginationService.createPaginationQuery(filters, sortBySchema);

    const schema = result as unknown as Record<string, unknown>;
    expect(schema.allOf).toBeDefined();
    const allOf = schema.allOf as unknown[];
    expect(allOf).toHaveLength(2);

    const paginationSchema = allOf[1] as Record<string, Record<string, unknown>>;
    const properties = paginationSchema.properties as Record<string, unknown>;
    const sortBy = properties.sortBy;
    expect(sortBy).toStrictEqual(sortBySchema);
  });

  it("should create pagination query schema with sortBy as string when no values provided", () => {
    const filters = Type.Object({
      id: Type.String(),
    });
    const sortBySchema = Type.String();
    const result = PaginationService.createPaginationQuery(filters, sortBySchema);

    const schema = result as unknown as Record<string, unknown>;
    expect(schema.allOf).toBeDefined();
    const allOf = schema.allOf as unknown[];
    const paginationSchema = allOf[1] as Record<string, Record<string, unknown>>;
    const properties = paginationSchema.properties as Record<string, unknown>;
    expect(properties.sortBy).toStrictEqual(sortBySchema);
  });
});
