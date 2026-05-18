import { randWord, seed } from "@ngneat/falso";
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

    // Verify it's a TypeBox Object schema
    expect((result as unknown as Record<string, unknown>).type).toBe("object");
    const properties = (result as unknown as Record<string, unknown>).properties as Record<string, unknown>;
    expect(properties).toBeDefined();
    expect(properties.data).toBeDefined();
    expect(properties.total).toBeDefined();
    expect(properties.pageSize).toBeDefined();
    expect(properties.pageNumber).toBeDefined();
    expect(properties.totalPages).toBeDefined();

    // Verify data is an array of the item schema
    const dataProperty = properties.data as Record<string, unknown>;
    expect(dataProperty.type).toBe("array");
    expect(dataProperty.items).toBe(itemSchema);
  });

  it("should create pagination query schema without filters", () => {
    const result = PaginationService.createPaginationQuery(Type.Object({}), []);

    // When no filters, result is a plain object schema
    const schema = result as unknown as Record<string, unknown>;
    expect(schema.type).toBe("object");
    const properties = schema.properties as Record<string, unknown>;
    expect(properties).toBeDefined();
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
    const result = PaginationService.createPaginationQuery(filters, []);

    // When filters are provided, result is an Intersect schema
    const schema = result as unknown as Record<string, unknown>;
    expect(schema.allOf).toBeDefined();
    const allOf = schema.allOf as unknown[];
    expect(allOf).toHaveLength(2);
    expect(allOf[0]).toBe(filters);
  });

  it("should create pagination query schema with sortBy enum values", () => {
    const sortByValues = [randWord(), randWord()];
    const filters = Type.Object({
      id: Type.String(),
    });
    const result = PaginationService.createPaginationQuery(filters, sortByValues);

    const schema = result as unknown as Record<string, unknown>;
    expect(schema.allOf).toBeDefined();
    const allOf = schema.allOf as unknown[];
    expect(allOf).toHaveLength(2);

    // Check that sortBy is a union of the provided values
    const paginationSchema = allOf[1] as Record<string, Record<string, Record<string, unknown>>>;
    const sortBySchema = paginationSchema.properties.sortBy;
    expect(sortBySchema.anyOf).toBeDefined();
    const anyOf = sortBySchema.anyOf as Record<string, unknown>[];
    expect(anyOf).toHaveLength(sortByValues.length);

    // Verify each sortBy value is present as a literal
    sortByValues.forEach((value, index) => {
      expect(anyOf[index].const).toBe(value);
    });
  });

  it("should create pagination query schema with sortBy as string when no values provided", () => {
    const filters = Type.Object({
      id: Type.String(),
    });
    const result = PaginationService.createPaginationQuery(filters, []);

    const schema = result as unknown as Record<string, unknown>;
    expect(schema.allOf).toBeDefined();
    const allOf = schema.allOf as unknown[];
    const paginationSchema = allOf[1] as Record<string, Record<string, Record<string, unknown>>>;
    expect(paginationSchema.properties.sortBy.type).toBe("string");
  });
});
