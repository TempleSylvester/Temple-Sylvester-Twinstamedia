/**
 * Security Rule Verification Matrix (Dirty Dozen Adversarial Payloads)
 * Intended for execution with @firebase/rules-unit-testing against Firestore Emulator.
 */
export interface RuleTestCase {
  id: number;
  name: string;
  actor: 'anon' | 'viewer' | 'unverified_admin_email' | 'verified_admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: RuleTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated user attempts to create project',
    actor: 'anon',
    operation: 'create',
    path: 'projects/evil-1',
    payload: { title: 'Hacked', status: 'published' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-admin viewer attempts to publish a project',
    actor: 'viewer',
    operation: 'update',
    path: 'projects/existing-draft',
    payload: { status: 'published' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Public visitor queries /projects without status=published filter',
    actor: 'anon',
    operation: 'list',
    path: 'projects',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Public visitor reads a draft project directly',
    actor: 'anon',
    operation: 'get',
    path: 'projects/draft-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Public visitor attempts to list /enquiries (PII leak)',
    actor: 'anon',
    operation: 'list',
    path: 'enquiries',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Visitor submits enquiry with forged status=reviewed',
    actor: 'anon',
    operation: 'create',
    path: 'enquiries/enq-1',
    payload: {
      name: 'Client',
      email: 'client@example.com',
      projectType: 'Brand Identity',
      budgetRange: '$10k-$25k',
      description: 'Need a full brand identity overhaul.',
      status: 'reviewed',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Visitor submits enquiry with shadow field isAdmin=true',
    actor: 'anon',
    operation: 'create',
    path: 'enquiries/enq-2',
    payload: {
      name: 'Client',
      email: 'client@example.com',
      projectType: 'Brand Identity',
      budgetRange: '$10k-$25k',
      description: 'Need a full brand identity overhaul.',
      status: 'new',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Spoofed email with email_verified=false attempts admin write',
    actor: 'unverified_admin_email',
    operation: 'create',
    path: 'categories/cat-spoof',
    payload: { name: 'Spoof', slug: 'spoof', sortOrder: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Viewer or backup admin attempts privilege escalation by writing to /backupAdmins/{emailKey}',
    actor: 'viewer',
    operation: 'create',
    path: 'backupAdmins/rogue@example.com',
    payload: { email: 'rogue@example.com', addedBy: 'rogue@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-admin attempts to read /media private library',
    actor: 'viewer',
    operation: 'list',
    path: 'media',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Attacker attempts ID poisoning with invalid characters in document ID',
    actor: 'verified_admin',
    operation: 'create',
    path: 'projects/bad$id/../../../etc',
    payload: { title: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Payload exceeds field size boundary or injects shadow key',
    actor: 'verified_admin',
    operation: 'create',
    path: 'projects/valid-id-1',
    payload: {
      title: 'Valid Title',
      slug: 'valid-title',
      shadowFlag: true,
    },
    expected: 'PERMISSION_DENIED',
  },
];
