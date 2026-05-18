import { Type } from "typebox";

export const LoginBody = Type.Object({
  email: Type.String({ format: "email", transform: ["trim", "toLowerCase"] }),
  password: Type.String({ transform: ["trim"] }),
});

export const LoginResponse = Type.Object({
  accessToken: Type.String(),
});

export const RefreshResponse = Type.Object({
  accessToken: Type.String(),
});

export const ForgotPasswordBody = Type.Object({
  email: Type.String({ format: "email", transform: ["trim"] }),
  isAdmin: Type.Boolean({ default: false }),
});

export const ForgotPasswordResponse = Type.Object({
  success: Type.Boolean(),
});

export const ResetPasswordBody = Type.Object({
  password: Type.String({ transform: ["trim"] }),
  token: Type.String({ transform: ["trim"] }),
});

export const ResetPasswordResponse = Type.Object({
  success: Type.Boolean(),
});

export const LogoutResponse = Type.Object({
  success: Type.Boolean(),
});

export const ChangeSelfPasswordBody = Type.Object({
  oldPassword: Type.String({ transform: ["trim"] }),
  newPassword: Type.String({ transform: ["trim"] }),
});

export const ChangeSelfPasswordResponse = Type.Object({
  success: Type.Boolean(),
});
