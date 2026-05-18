import ApiError from "@/common/api-error";

export class PaginationTotalExceededError extends ApiError {
  constructor() {
    super(400, "Page number exceeds total pages");
  }
}
