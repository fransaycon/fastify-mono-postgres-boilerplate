import { randEmail, randWord, seed } from "@ngneat/falso";
import sg from "@sendgrid/mail";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EmailService from "./email-service";

process.env.SENDGRID_API_KEY = "sendgrid-key";
process.env.MAIL_SENDER_FROM = "sender@example.com";

vi.mock("@sendgrid/mail");

seed("email-service-test");

describe("EmailService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should send a forgot password email with the configured template and URL", async () => {
    const recipient = randEmail();
    const resetUrl = `https://example.com/reset?token=${randWord()}`;

    await EmailService.sendForgotPassword(recipient, resetUrl);

    expect(sg.sendMultiple).toHaveBeenCalledWith(
      expect.objectContaining({
        to: recipient,
        from: process.env.MAIL_SENDER_FROM,
        templateId: expect.any(String),
        dynamicTemplateData: {
          url: resetUrl,
        },
      }),
    );
  });
});
