import { z } from 'zod';
import { containsDangerousMarkup } from './urlSafety';

const safeText = (label: string) =>
  z.string().refine((val) => !containsDangerousMarkup(val), {
    message: `${label} cannot contain HTML tags or script code.`,
  });

export const enquirySchema = z.object({
  name: safeText('Name')
    .pipe(
      z
        .string()
        .trim()
        .min(2, 'Please enter at least 2 characters for your name.')
        .max(120, 'Name must be 120 characters or fewer.')
    ),
  email: safeText('Email address')
    .pipe(
      z
        .string()
        .trim()
        .min(1, 'Email address is required.')
        .email('Please enter a valid email address (e.g. alex@company.com).')
        .max(160, 'Email address must be 160 characters or fewer.')
    ),
  projectType: safeText('Project type')
    .pipe(
      z
        .string()
        .trim()
        .min(1, 'Please select a project type.')
        .max(120, 'Project type must be 120 characters or fewer.')
    ),
  budgetRange: safeText('Budget range')
    .pipe(
      z
        .string()
        .trim()
        .min(1, 'Please select an estimated budget range.')
        .max(120, 'Budget range must be 120 characters or fewer.')
    ),
  description: safeText('Project description')
    .pipe(
      z
        .string()
        .trim()
        .min(10, 'Please share at least 10 characters about your project scope and timeline.')
        .max(3000, 'Description must be 3,000 characters or fewer.')
    ),
});

export type EnquiryFormValues = z.infer<typeof enquirySchema>;
export type EnquiryFieldName = keyof EnquiryFormValues;
