import { describe, it, expect } from 'vitest';
import { generateShareID } from '../lib/dbService';

describe('SplitGlass Core Helpers', () => {
  it('should generate a valid share ID with the correct prefix and length', () => {
    const shareId = generateShareID();
    expect(shareId).toMatch(/^SID-[A-Z0-9]{6}$/);
  });

  it('should generate unique share IDs', () => {
    const id1 = generateShareID();
    const id2 = generateShareID();
    expect(id1).not.toBe(id2);
  });
});
