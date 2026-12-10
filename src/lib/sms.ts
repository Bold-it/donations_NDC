import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import {
  checkArkeselBalance,
  generateArkeselOtp,
  sendArkeselSms,
  subscribeArkeselContact,
  verifyArkeselOtp,
} from '@/lib/arkesel-api';

const sendSmsSchema = z.object({
  phone: z.string().min(9, 'Enter a valid phone number.'),
  message: z.string().min(1, 'Enter a message to send.').max(480),
  schedule: z.string().optional(),
});

const sendOtpSchema = z.object({
  phone: z.string().min(9, 'Enter a valid phone number.'),
});

const verifyOtpSchema = z.object({
  phone: z.string().min(9),
  code: z.string().length(6, 'Enter the 6-digit code.'),
  challengeToken: z.string().optional(),
});

const subscribeContactSchema = z.object({
  phone: z.string().min(9, 'Enter a valid phone number.'),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().optional(),
  phoneBook: z.string().optional(),
});

function serverConfig() {
  const apiKey = process.env['ARKESEL_API_KEY'];
  const senderId = process.env['ARKESEL_SENDER_ID'] ?? 'NDC Ghana';
  const defaultPhoneBook = process.env['ARKESEL_PHONE_BOOK'] ?? 'NDC Supporters';
  return {
    ...(apiKey !== undefined ? { apiKey } : {}),
    senderId,
    defaultPhoneBook,
  };
}

/** Server function to send (or schedule) an SMS via Arkesel. */
export const sendSmsFn = createServerFn({ method: 'POST' })
  .validator(sendSmsSchema)
  .handler(async ({ data }) => {
    const cfg = serverConfig();
    return sendArkeselSms({
      phone: data.phone,
      message: data.message,
      ...(data.schedule !== undefined ? { schedule: data.schedule } : {}),
      ...(cfg.apiKey !== undefined ? { apiKey: cfg.apiKey } : {}),
      senderId: cfg.senderId,
    });
  });

/** Server function to check the configured Arkesel account SMS balance. */
export const checkSmsBalanceFn = createServerFn({ method: 'GET' }).handler(async () => {
  const cfg = serverConfig();
  return checkArkeselBalance(cfg.apiKey !== undefined ? { apiKey: cfg.apiKey } : {});
});

/** Server function to subscribe a consenting supporter into an Arkesel contact list. */
export const subscribeContactFn = createServerFn({ method: 'POST' })
  .validator(subscribeContactSchema)
  .handler(async ({ data }) => {
    const cfg = serverConfig();
    return subscribeArkeselContact({
      phone: data.phone,
      ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
      ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
      ...(data.email !== undefined ? { email: data.email } : {}),
      phoneBook: data.phoneBook ?? cfg.defaultPhoneBook,
      ...(cfg.apiKey !== undefined ? { apiKey: cfg.apiKey } : {}),
    });
  });

/** Server function to generate and send a 6-digit SMS OTP via Arkesel. */
export const sendOtpFn = createServerFn({ method: 'POST' })
  .validator(sendOtpSchema)
  .handler(async ({ data }) => {
    const cfg = serverConfig();
    return generateArkeselOtp({
      phone: data.phone,
      ...(cfg.apiKey !== undefined ? { apiKey: cfg.apiKey } : {}),
      senderId: cfg.senderId,
    });
  });

/** Server function to verify a 6-digit SMS OTP against the signed challenge token. */
export const verifyOtpFn = createServerFn({ method: 'POST' })
  .validator(verifyOtpSchema)
  .handler(async ({ data }) => {
    const cfg = serverConfig();
    return verifyArkeselOtp({
      phone: data.phone,
      code: data.code,
      ...(data.challengeToken !== undefined ? { challengeToken: data.challengeToken } : {}),
      ...(cfg.apiKey !== undefined ? { apiKey: cfg.apiKey } : {}),
    });
  });
