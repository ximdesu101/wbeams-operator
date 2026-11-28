import { z } from "zod";

const nameField = z
    .string()
    .trim()
    .min(2, "Must be at least 2 characters.")
    .max(50, "Must not exceed 50 characters.")
    .regex(
        /^[A-Za-zÀ-ÿ\s'-]+$/,
        "Use letters, spaces, apostrophes, and hyphens only.",
    );

export const operatorProfileSchema = z.object({
    first_name: nameField,
    last_name: nameField,
    email: z
        .string()
        .trim()
        .min(1, "Email is required.")
        .email("Enter a valid email address."),
    contact_number: z
        .string()
        .trim()
        .regex(
            /^09\d{9}$/,
            "Contact number must be 11 digits (e.g. 09171234567).",
        ),
});
