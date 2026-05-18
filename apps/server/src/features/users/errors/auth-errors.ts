import ApiError from "@/common/api-error";

export class UserLoginFailed extends ApiError {
  constructor() {
    super(401, "Invalid email or password.");
  }
}

export class UserNotFound extends ApiError {
  constructor() {
    super(404, "User not found.");
  }
}

export class UserAccessDenied extends ApiError {
  constructor() {
    super(403, "Access denied.");
  }
}

export class UserUnexpectedRole extends ApiError {
  constructor() {
    super(403, "Unexpected user role.");
  }
}

export class UserNotLive extends ApiError {
  constructor() {
    super(403, "User is not live.");
  }
}

export class UserNotActivated extends ApiError {
  constructor() {
    super(403, "User is not activated.");
  }
}

export class UserAlreadyActivated extends ApiError {
  constructor() {
    super(403, "User is already activated.");
  }
}

export class UserPasswordResetRequestNotFound extends ApiError {
  constructor() {
    super(404, "Password reset request not found.");
  }
}

export class UserPasswordResetRequestExpired extends ApiError {
  constructor() {
    super(403, "Password reset request expired.");
  }
}

export class UserPasswordResetAttemptsExceeded extends ApiError {
  constructor() {
    super(429, "Too many password reset attempts. Please try again later.");
  }
}

export class UserPasswordResetRequestAlreadyClaimed extends ApiError {
  constructor() {
    super(403, "Password reset request already claimed.");
  }
}

export class UserOldPasswordDidNotMatch extends ApiError {
  constructor() {
    super(403, "Old password did not match.");
  }
}

export class UserEmailAlreadyExists extends ApiError {
  constructor() {
    super(409, "User with this email already exists.");
  }
}
