/**
 * Security Rule Payload Verification Suite (Dirty Dozen)
 * Validates that every adversarial payload violates at least one invariant
 * enforced in firestore.rules and firebase-blueprint.json.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: 'tasks' | 'allowedUsers' | 'userSettings';
  operation: 'create' | 'update' | 'list';
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const dirtyDozenCases: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Task Create',
    collection: 'tasks',
    operation: 'create',
    payload: { userId: 'u1', title: 'Hack', quadrant: 'Q1' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() requires request.auth != null',
  },
  {
    id: 2,
    name: 'Email Spoofing Admin with email_verified=false',
    collection: 'allowedUsers',
    operation: 'create',
    payload: { email: 'best.candra@gmail.com', email_verified: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isSuperAdmin() requires request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'Unauthorized User Task Write',
    collection: 'tasks',
    operation: 'create',
    payload: { userId: 'stranger-uid', title: 'Unauthorized', quadrant: 'Q2' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAllowedUser() checks exists(/allowedUsers/$(emailDocId()))',
  },
  {
    id: 4,
    name: 'Identity Spoofing on Task Create',
    collection: 'tasks',
    operation: 'create',
    payload: { userId: 'victim-uid', title: 'Spoofed', quadrant: 'Q1' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidTask() enforces data.userId == request.auth.uid',
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Task Create',
    collection: 'tasks',
    operation: 'create',
    payload: { userId: 'u1', title: 'Valid', quadrant: 'Q1', isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidTask() enforces data.keys().hasOnly([...])',
  },
  {
    id: 6,
    name: 'ID Poisoning on Task Create',
    collection: 'tasks',
    operation: 'create',
    payload: { docId: 'bad$id..123', userId: 'u1', title: 'Poison' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(taskId) enforces ^[a-zA-Z0-9_\\-]+$',
  },
  {
    id: 7,
    name: 'Oversized Title Denial of Wallet',
    collection: 'tasks',
    operation: 'create',
    payload: { userId: 'u1', title: 'A'.repeat(500), quadrant: 'Q1' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidTask() enforces data.title.size() <= 120',
  },
  {
    id: 8,
    name: 'Invalid Quadrant Enum Value',
    collection: 'tasks',
    operation: 'create',
    payload: { userId: 'u1', title: 'Task', quadrant: 'Q5' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "isValidTask() enforces data.quadrant in ['Q1', 'Q2', 'Q3', 'Q4']",
  },
  {
    id: 9,
    name: 'Client-Forged Timestamp',
    collection: 'tasks',
    operation: 'create',
    payload: { userId: 'u1', title: 'Task', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow create enforces incoming().createdAt == request.time',
  },
  {
    id: 10,
    name: 'Immutable Owner Tampering on Update',
    collection: 'tasks',
    operation: 'update',
    payload: { userId: 'other-uid' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow update enforces incoming().userId == existing().userId and affectedKeys().hasOnly(...)',
  },
  {
    id: 11,
    name: 'PII Scraping on AllowedUsers List',
    collection: 'allowedUsers',
    operation: 'list',
    payload: { query: 'all documents without email filter' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list requires isSuperAdmin() or existing().email == request.auth.token.email.lower()',
  },
  {
    id: 12,
    name: 'Privilege Escalation on AllowedUsers Create',
    collection: 'allowedUsers',
    operation: 'create',
    payload: { email: 'friend@example.com', addedBy: 'non-admin-uid' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow create requires isSuperAdmin()',
  },
];
