import { describe, expect, it } from 'vitest';
import { connectionOf } from '../../src/lib/connection';

describe('connectionOf', () => {
  it.each([
    ['196.12.0.7', '196.12.0.7'],
    ['::ffff:196.12.0.7', '::ffff:196.12.0.7'],
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2::/64'],
    ['2001:0DB8:0001:0002::9', '2001:db8:1:2::/64'],
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['2001:db8:1::5:6:7:8', '2001:db8:1:0::/64'],
    ['::1', '0:0:0:0::/64'],
  ])('%s belongs to %s', (address, connection) => {
    expect(connectionOf(address)).toBe(connection);
  });

  it('keeps neighbours apart', () => {
    expect(connectionOf('2001:db8:1:2::1')).not.toBe(connectionOf('2001:db8:1:3::1'));
  });
});
