/**
 * Payload-First Security Test Suite for CineHub 4K Firestore Security Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads and expected rule invariants.
 *
 * Run against the Firebase Emulator Suite with @firebase/rules-unit-testing when testing locally.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: {
    uid: string;
    email: string;
    email_verified: boolean;
  } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Non-admin catalog create attempt',
    operation: 'create',
    path: '/titles/unauthorized-movie',
    auth: { uid: 'user-regular', email: 'viewer@example.com', email_verified: true },
    payload: {
      title: 'Unauthorized Movie',
      status: 'published',
      createdBy: 'user-regular',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified admin email spoof attempt',
    operation: 'create',
    path: '/titles/spoofed-movie',
    auth: { uid: 'spoof-uid', email: 'hjpagi@gmail.com', email_verified: false },
    payload: {
      title: 'Spoofed Movie',
      status: 'published',
      createdBy: 'spoof-uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Non-admin read of draft title',
    operation: 'get',
    path: '/titles/unreleased-draft',
    auth: { uid: 'user-regular', email: 'viewer@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unfiltered catalog list exposing drafts',
    operation: 'list',
    path: '/titles',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection on catalog create',
    operation: 'create',
    path: '/titles/shadow-field-test',
    auth: { uid: 'admin-uid', email: 'hjpagi@gmail.com', email_verified: true },
    payload: {
      title: 'Shadow Field Test',
      status: 'published',
      isVerified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Invalid document ID poisoning',
    operation: 'create',
    path: '/titles/invalid$id..injection',
    auth: { uid: 'admin-uid', email: 'hjpagi@gmail.com', email_verified: true },
    payload: { title: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Oversized synopsis payload (>2000 chars)',
    operation: 'update',
    path: '/titles/shadows-of-mumbai',
    auth: { uid: 'admin-uid', email: 'hjpagi@gmail.com', email_verified: true },
    payload: { synopsis: 'A'.repeat(2500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable createdBy modification on update',
    operation: 'update',
    path: '/titles/shadows-of-mumbai',
    auth: { uid: 'admin-uid', email: 'hjpagi@gmail.com', email_verified: true },
    payload: { createdBy: 'another-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: '/titles/forged-time',
    auth: { uid: 'admin-uid', email: 'hjpagi@gmail.com', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Self-assigned admin escalation',
    operation: 'create',
    path: '/admins/user-regular',
    auth: { uid: 'user-regular', email: 'viewer@example.com', email_verified: true },
    payload: {
      uid: 'user-regular',
      label: 'Self Admin',
      grantedBy: 'user-regular',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Cross-user watchlist read attempt',
    operation: 'get',
    path: '/users/victim-uid/watchlist/shadows-of-mumbai',
    auth: { uid: 'attacker-uid', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Out-of-bounds rating and orphaned title reference',
    operation: 'create',
    path: '/users/user-regular/ratings/non-existent-title',
    auth: { uid: 'user-regular', email: 'viewer@example.com', email_verified: true },
    payload: {
      userId: 'user-regular',
      titleId: 'non-existent-title',
      rating: 99,
    },
    expected: 'PERMISSION_DENIED',
  },
];
