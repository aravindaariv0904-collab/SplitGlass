// Mock Database for local development and preview without Supabase
export interface MockUser {
  id: string;
  name: string;
  email: string;
  share_id: string;
  created_at: string;
}

export interface MockGroup {
  id: string;
  name: string;
  description: string;
  share_id: string;
  owner_id: string;
  created_at: string;
}

export interface MockGroupMember {
  group_id: string;
  user_id: string;
  joined_at: string;
}

export interface MockExpense {
  id: string;
  group_id: string;
  title: string;
  description: string;
  amount: number;
  paid_by: string;
  split_type: 'equal' | 'percentage' | 'custom';
  receipt_url: string | null;
  created_at: string;
}

export interface MockExpenseSplit {
  id: string;
  expense_id: string;
  user_id: string;
  amount: number;
  percentage?: number;
  created_at: string;
}

export interface MockSettlement {
  id: string;
  group_id: string;
  payer_id: string;
  payee_id: string;
  amount: number;
  created_at: string;
}

export interface MockActivity {
  id: string;
  group_id: string;
  user_id: string;
  type: 'group_created' | 'user_joined' | 'expense_added' | 'receipt_uploaded';
  metadata: {
    group_name?: string;
    user_name?: string;
    expense_id?: string;
    expense_title?: string;
    amount?: number;
    receipt_url?: string;
  };
  created_at: string;
}

const STORAGE_KEY = 'splitglass_db';

interface DBState {
  users: MockUser[];
  groups: MockGroup[];
  groupMembers: MockGroupMember[];
  expenses: MockExpense[];
  expenseSplits: MockExpenseSplit[];
  settlements: MockSettlement[];
  activities: MockActivity[];
  currentUser: MockUser | null;
}

// Initial mockup data to match the UI perfectly
const getInitialState = (): DBState => {
  const users: MockUser[] = [
    { id: 'user-alex', name: 'Alex Morgan', email: 'alex.morgan@premium.io', share_id: 'SID-A7F4K2', created_at: new Date('2026-01-01').toISOString() },
    { id: 'user-sarah', name: 'Sarah Jenkins', email: 'sarah.j@premium.io', share_id: 'SID-S8J2K1', created_at: new Date('2026-01-02').toISOString() },
    { id: 'user-marcus', name: 'Marcus Vance', email: 'marcus.v@premium.io', share_id: 'SID-M3V9B4', created_at: new Date('2026-01-03').toISOString() },
    { id: 'user-elena', name: 'Elena Rostova', email: 'elena.r@premium.io', share_id: 'SID-E5R7T8', created_at: new Date('2026-01-04').toISOString() }
  ];

  const groups: MockGroup[] = [
    { id: 'group-nyc', name: 'NYC Penthouse Squad', description: 'Splits for the luxury penthouse crew', share_id: 'nyc.pent', owner_id: 'user-alex', created_at: new Date('2026-06-01T12:00:00Z').toISOString() },
    { id: 'group-design', name: 'Design System Summit', description: 'Design assets, dinners, and workspace splits', share_id: 'ds.summit', owner_id: 'user-sarah', created_at: new Date('2026-06-02T12:00:00Z').toISOString() },
    { id: 'group-room', name: 'Roommates 402', description: 'Shared utility bills and internet splits', share_id: 'room.402', owner_id: 'user-alex', created_at: new Date('2026-06-03T12:00:00Z').toISOString() }
  ];

  const groupMembers: MockGroupMember[] = [
    // NYC Penthouse Members
    { group_id: 'group-nyc', user_id: 'user-alex', joined_at: new Date('2026-06-01T12:05:00Z').toISOString() },
    { group_id: 'group-nyc', user_id: 'user-sarah', joined_at: new Date('2026-06-01T12:10:00Z').toISOString() },
    { group_id: 'group-nyc', user_id: 'user-marcus', joined_at: new Date('2026-06-01T12:15:00Z').toISOString() },
    // Design System Members
    { group_id: 'group-design', user_id: 'user-alex', joined_at: new Date('2026-06-02T12:05:00Z').toISOString() },
    { group_id: 'group-design', user_id: 'user-elena', joined_at: new Date('2026-06-02T12:10:00Z').toISOString() },
    // Roommates Members
    { group_id: 'group-room', user_id: 'user-alex', joined_at: new Date('2026-06-03T12:05:00Z').toISOString() },
    { group_id: 'group-room', user_id: 'user-sarah', joined_at: new Date('2026-06-03T12:10:00Z').toISOString() },
    { group_id: 'group-room', user_id: 'user-marcus', joined_at: new Date('2026-06-03T12:15:00Z').toISOString() }
  ];

  const expenses: MockExpense[] = [
    // NYC Penthouse Squad
    { id: 'exp-1', group_id: 'group-nyc', title: 'Whole Foods Groceries', description: 'Organic ingredients for group dinners', amount: 252.00, paid_by: 'user-alex', split_type: 'equal', receipt_url: null, created_at: new Date('2026-06-07T14:40:00Z').toISOString() },
    { id: 'exp-2', group_id: 'group-nyc', title: 'Penthouse Monthly Rent', description: 'Base penthouse rental fee', amount: 1428.00, paid_by: 'user-alex', split_type: 'equal', receipt_url: null, created_at: new Date('2026-06-01T10:00:00Z').toISOString() },
    // Design System Summit
    { id: 'exp-3', group_id: 'group-design', title: 'Blue Bottle Coffee Meetup', description: 'Design system alignment coffee', amount: 25.00, paid_by: 'user-sarah', split_type: 'equal', receipt_url: null, created_at: new Date('2026-06-06T15:30:00Z').toISOString() },
    { id: 'exp-4', group_id: 'group-design', title: 'Figma Premium Workspace', description: 'Annual organization seats', amount: 899.00, paid_by: 'user-elena', split_type: 'equal', receipt_url: null, created_at: new Date('2026-06-02T09:00:00Z').toISOString() },
    // Roommates 402
    { id: 'exp-5', group_id: 'group-room', title: 'Streaming Subscriptions', description: 'Netflix and Disney Plus shared accounts', amount: 45.00, paid_by: 'user-alex', split_type: 'equal', receipt_url: 'https://example.com/receipt.pdf', created_at: new Date('2026-06-04T18:20:00Z').toISOString() },
    { id: 'exp-6', group_id: 'group-room', title: 'High Speed Fiber Internet', description: 'Gigabit fiber monthly bill', amount: 90.00, paid_by: 'user-alex', split_type: 'equal', receipt_url: null, created_at: new Date('2026-06-03T11:00:00Z').toISOString() },
    { id: 'exp-7', group_id: 'group-room', title: 'Living Room Smart TV', description: 'LG C3 OLED TV setup', amount: 810.00, paid_by: 'user-alex', split_type: 'equal', receipt_url: null, created_at: new Date('2026-06-03T14:00:00Z').toISOString() }
  ];

  const expenseSplits: MockExpenseSplit[] = [
    // Whole Foods: Split equally ($84 each)
    { id: 'split-1', expense_id: 'exp-1', user_id: 'user-alex', amount: 84.00, percentage: 33.33, created_at: new Date('2026-06-07T14:40:00Z').toISOString() },
    { id: 'split-2', expense_id: 'exp-1', user_id: 'user-sarah', amount: 84.00, percentage: 33.33, created_at: new Date('2026-06-07T14:40:00Z').toISOString() },
    { id: 'split-3', expense_id: 'exp-1', user_id: 'user-marcus', amount: 84.00, percentage: 33.33, created_at: new Date('2026-06-07T14:40:00Z').toISOString() },
    // Penthouse Rent: Split equally ($476 each)
    { id: 'split-4', expense_id: 'exp-2', user_id: 'user-alex', amount: 476.00, percentage: 33.33, created_at: new Date('2026-06-01T10:00:00Z').toISOString() },
    { id: 'split-5', expense_id: 'exp-2', user_id: 'user-sarah', amount: 476.00, percentage: 33.33, created_at: new Date('2026-06-01T10:00:00Z').toISOString() },
    { id: 'split-6', expense_id: 'exp-2', user_id: 'user-marcus', amount: 476.00, percentage: 33.33, created_at: new Date('2026-06-01T10:00:00Z').toISOString() },
    // Blue Bottle Coffee: Split equally ($12.50 each)
    { id: 'split-7', expense_id: 'exp-3', user_id: 'user-alex', amount: 12.50, percentage: 50.00, created_at: new Date('2026-06-06T15:30:00Z').toISOString() },
    { id: 'split-8', expense_id: 'exp-3', user_id: 'user-sarah', amount: 12.50, percentage: 50.00, created_at: new Date('2026-06-06T15:30:00Z').toISOString() },
    // Figma Premium: Split equally ($449.50 each)
    { id: 'split-9', expense_id: 'exp-4', user_id: 'user-alex', amount: 449.50, percentage: 50.00, created_at: new Date('2026-06-02T09:00:00Z').toISOString() },
    { id: 'split-10', expense_id: 'exp-4', user_id: 'user-elena', amount: 449.50, percentage: 50.00, created_at: new Date('2026-06-02T09:00:00Z').toISOString() },
    // Streaming: Split equally ($15 each)
    { id: 'split-11', expense_id: 'exp-5', user_id: 'user-alex', amount: 15.00, percentage: 33.33, created_at: new Date('2026-06-04T18:20:00Z').toISOString() },
    { id: 'split-12', expense_id: 'exp-5', user_id: 'user-sarah', amount: 15.00, percentage: 33.33, created_at: new Date('2026-06-04T18:20:00Z').toISOString() },
    { id: 'split-13', expense_id: 'exp-5', user_id: 'user-marcus', amount: 15.00, percentage: 33.33, created_at: new Date('2026-06-04T18:20:00Z').toISOString() },
    // Fiber Internet: Split equally ($30 each)
    { id: 'split-14', expense_id: 'exp-6', user_id: 'user-alex', amount: 30.00, percentage: 33.33, created_at: new Date('2026-06-03T11:00:00Z').toISOString() },
    { id: 'split-15', expense_id: 'exp-6', user_id: 'user-sarah', amount: 30.00, percentage: 33.33, created_at: new Date('2026-06-03T11:00:00Z').toISOString() },
    { id: 'split-16', expense_id: 'exp-6', user_id: 'user-marcus', amount: 30.00, percentage: 33.33, created_at: new Date('2026-06-03T11:00:00Z').toISOString() },
    // Smart TV: Split equally ($270 each)
    { id: 'split-17', expense_id: 'exp-7', user_id: 'user-alex', amount: 270.00, percentage: 33.33, created_at: new Date('2026-06-03T14:00:00Z').toISOString() },
    { id: 'split-18', expense_id: 'exp-7', user_id: 'user-sarah', amount: 270.00, percentage: 33.33, created_at: new Date('2026-06-03T14:00:00Z').toISOString() },
    { id: 'split-19', expense_id: 'exp-7', user_id: 'user-marcus', amount: 270.00, percentage: 33.33, created_at: new Date('2026-06-03T14:00:00Z').toISOString() }
  ];

  const settlements: MockSettlement[] = [
    // Marcus settled $30 in Roommates 402, reducing his debt from $300 ($30 tv split + $270 tv split) to $270
    { id: 'set-1', group_id: 'group-room', payer_id: 'user-marcus', payee_id: 'user-alex', amount: 30.00, created_at: new Date('2026-06-05T10:00:00Z').toISOString() }
  ];

  const activities: MockActivity[] = [
    { id: 'act-1', group_id: 'group-nyc', user_id: 'user-alex', type: 'group_created', metadata: { group_name: 'NYC Penthouse Squad' }, created_at: new Date('2026-06-01T12:00:00Z').toISOString() },
    { id: 'act-2', group_id: 'group-nyc', user_id: 'user-sarah', type: 'user_joined', metadata: { user_name: 'Sarah Jenkins' }, created_at: new Date('2026-06-01T12:10:00Z').toISOString() },
    { id: 'act-3', group_id: 'group-nyc', user_id: 'user-marcus', type: 'user_joined', metadata: { user_name: 'Marcus Vance' }, created_at: new Date('2026-06-01T12:15:00Z').toISOString() },
    { id: 'act-4', group_id: 'group-nyc', user_id: 'user-alex', type: 'expense_added', metadata: { expense_id: 'exp-1', expense_title: 'Whole Foods Groceries', amount: 252.00 }, created_at: new Date('2026-06-07T14:40:00Z').toISOString() },
    { id: 'act-5', group_id: 'group-design', user_id: 'user-sarah', type: 'expense_added', metadata: { expense_id: 'exp-3', expense_title: 'Blue Bottle Coffee Meetup', amount: 25.00 }, created_at: new Date('2026-06-06T15:30:00Z').toISOString() },
    { id: 'act-6', group_id: 'group-room', user_id: 'user-alex', type: 'expense_added', metadata: { expense_id: 'exp-5', expense_title: 'Streaming Subscriptions', amount: 45.00 }, created_at: new Date('2026-06-04T18:20:00Z').toISOString() },
    { id: 'act-7', group_id: 'group-room', user_id: 'user-alex', type: 'receipt_uploaded', metadata: { expense_id: 'exp-5', expense_title: 'Streaming Subscriptions', receipt_url: 'https://example.com/receipt.pdf' }, created_at: new Date('2026-06-04T18:21:00Z').toISOString() }
  ];

  return {
    users,
    groups,
    groupMembers,
    expenses,
    expenseSplits,
    settlements,
    activities,
    currentUser: users[0] // Alex Morgan by default
  };
};

export const getMockDB = (): DBState => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse mock db state, resetting', e);
    }
  }
  const initialState = getInitialState();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initialState));
  return initialState;
};

export const saveMockDB = (state: DBState): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};
