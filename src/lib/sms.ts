import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import {
  generateArkeselOtp,
  sendArkeselSms,
  verifyArkeselOtp,
} from '@/lib/arkesel-api';

const sendSmsSchema = z.object({
  phone: z.string().min(9, 'Enter a valid phone number.'),
  message: z.string().min(1, 'Enter a message to send.').max(480),
});

const sendOtpSchema = z.object({
  phone: z.string().min(9, 'Enter a valid phone number.'),
});

const verifyOtpSchema = z.object({
  phone: z.string().min(9),
  code: z.string().length(6, 'Enter the 6-digit code.'),
});

function serverConfig() {
  const apiKey = process.env['ARKESEL_API_KEY'];
  const senderId = process.env['ARKESEL_SENDER_ID'] ?? 'NDC Ghana';
  return {
    ...(apiKey !== undefined ? { apiKey } : {}),
    senderId,
  };
}

/** Server function to send an SMS receipt, payment link, or supporter message via Arkesel. */
export const sendSmsFn = createServerFn({ method: 'POST' })
  .validator(sendSmsSchema)
  .handler(async ({ data }) => sendArkeselSms({ ...data, ...serverConfig() }));

/** Server function to generate and send a 6-digit SMS OTP via Arkesel. */
export const sendOtpFn = createServerFn({ method: 'POST' })
  .validator(sendOtpSchema)
  .handler(async ({ data }) => generateArkeselOtp({ ...data, ...serverConfig() }));

/** Server function to verify a 6-digit SMS OTP via Arkesel. */
export const verifyOtpFn = createServerFn({ method: 'POST' })
  .validator(verifyOtpSchema)
  .handler(async ({ data }) => verifyArkeselOtp({ ...data, ...serverConfig() }));
